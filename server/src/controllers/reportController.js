import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import Report from "../models/Report.js";
import { env } from "../config/env.js";
import {
  hasValidMagicBytes,
  safeRemoveTempFile,
} from "../middleware/uploadMiddleware.js";
import { extractDocumentWithFastApi } from "../services/docServiceClient.js";
import { evaluateResultRow } from "../services/rangeEvaluator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLES_DIR = path.resolve(__dirname, "../../../sample-data/generated");

// Strict allowlist of server-hosted synthetic demo reports (zero path traversal risk)
const SYNTHETIC_SAMPLE_CATALOG = [
  {
    filename: "cbc_2025_10_15.pdf",
    title: "Synthetic CBC Report — Oct 2025",
    category: "cbc",
    mimeType: "application/pdf",
    formatLabel: "Digital PDF (PyMuPDF)",
    description: "6 CBC parameters including low Hemoglobin, low Hematocrit, and high WBC.",
  },
  {
    filename: "cbc_2026_01_20.pdf",
    title: "Synthetic CBC Report — Jan 2026",
    category: "cbc",
    mimeType: "application/pdf",
    formatLabel: "Digital PDF (PyMuPDF)",
    description: "Follow-up CBC showing improved values (all 6 rows NORMAL) for comparison.",
  },
  {
    filename: "glucose_2025_11_10.pdf",
    title: "Synthetic Blood Glucose — Nov 2025",
    category: "glucose",
    mimeType: "application/pdf",
    formatLabel: "Digital PDF (PyMuPDF)",
    description: "Fasting, Post Prandial, and HbA1c panel with elevated results.",
  },
  {
    filename: "glucose_2026_02_18.pdf",
    title: "Synthetic Blood Glucose — Feb 2026",
    category: "glucose",
    mimeType: "application/pdf",
    formatLabel: "Digital PDF (PyMuPDF)",
    description: "Follow-up glucose panel with HbA1c (< 5.7) boundary check.",
  },
  {
    filename: "cbc_scanned_sample.png",
    title: "Synthetic Scanned CBC (PNG Image)",
    category: "cbc",
    mimeType: "image/png",
    formatLabel: "Scanned Image (Tesseract OCR)",
    description: "Demonstrates real image preprocessing & Tesseract OCR extraction.",
  },
  {
    filename: "cbc_scanned_sample.pdf",
    title: "Synthetic Scanned CBC (Image PDF)",
    category: "cbc",
    mimeType: "application/pdf",
    formatLabel: "Image-Only PDF (OCR Fallback)",
    description: "PDF with no text layer — triggers automatic PyMuPDF → Tesseract OCR fallback.",
  },
];

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function parseOptionalDate(val) {
  if (!val) return null;
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function createReportFromExtraction({
  user,
  extracted,
  title,
  category,
  labName,
  reportDate,
  originalName,
  mimeType,
  sizeBytes,
}) {
  const results = (extracted.items || []).map((item) => {
    const evaluated = evaluateResultRow({
      rawTestName: item.rawTestName,
      valueRaw: item.valueRaw,
      unitRaw: item.unitRaw,
      referenceRangeRaw: item.referenceRangeRaw,
      confidence: typeof item.confidence === "number" ? item.confidence : null,
    });
    return {
      ...evaluated,
      manuallyCorrected: false,
      correctedAt: null,
      originalExtracted: null,
    };
  });

  const hasNeedsReview = results.some(
    (r) => r.evaluationStatus === "NEEDS_REVIEW" || r.needsManualCheck
  );

  return Report.create({
    userId: user._id,
    title,
    category,
    labName: String(labName || extracted.detectedLab || "").trim(),
    reportDate,
    uploadedAt: new Date(),
    isDemoData: Boolean(user.isDemo),
    sourceFile: {
      originalName,
      mimeType,
      sizeBytes,
      pageCount: extracted.pageCount || 1,
      extractionMethod: extracted.extractionMethod || "pymupdf",
    },
    extractionMeta: {
      overallConfidence: extracted.overallConfidence ?? null,
      warnings: extracted.warnings || [],
      // Privacy safeguard: omit raw text preview when STORE_RAW_TEXT_PREVIEW=false
      rawTextPreview: env.storeRawTextPreview ? extracted.rawTextPreview || "" : "",
      extractedAt: new Date(),
    },
    reviewStatus: hasNeedsReview ? "NEEDS_REVIEW" : "REVIEWED",
    results,
  });
}

/**
 * GET /api/reports/samples
 * Lists allowlisted synthetic sample files available for one-click real-pipeline analysis.
 */
export function listSyntheticSamples(_req, res) {
  const samples = SYNTHETIC_SAMPLE_CATALOG.map((s) => ({
    ...s,
    available: fs.existsSync(path.join(SAMPLES_DIR, s.filename)),
  }));
  return res.status(200).json({
    samples,
    allowPublicUploads: env.allowPublicUploads,
  });
}

/**
 * POST /api/reports/samples/:filename/analyze
 * Runs a server-side synthetic sample through the REAL FastAPI -> rangeEvaluator -> Atlas pipeline.
 */
export async function analyzeSyntheticSample(req, res, next) {
  try {
    const sample = SYNTHETIC_SAMPLE_CATALOG.find(
      (s) => s.filename === req.params.filename
    );
    if (!sample) {
      return res.status(404).json({ error: "Requested synthetic sample was not found." });
    }

    const filePath = path.join(SAMPLES_DIR, sample.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        error: "Sample file is missing on server. Run sample-data/generate_samples.py.",
      });
    }

    const stat = fs.statSync(filePath);
    const extracted = await extractDocumentWithFastApi({
      filePath,
      originalName: sample.filename,
      mimeType: sample.mimeType,
    });

    const report = await createReportFromExtraction({
      user: req.user,
      extracted,
      title: sample.title,
      category: sample.category,
      labName: extracted.detectedLab || "",
      reportDate: parseOptionalDate(extracted.detectedDate),
      originalName: sample.filename,
      mimeType: sample.mimeType,
      sizeBytes: stat.size,
    });

    return res.status(201).json({
      report,
      extractionWarnings: extracted.warnings || [],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/reports/dashboard-summary
 */
export async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user._id;

    const [reports, totalsAgg] = await Promise.all([
      Report.find({ userId })
        .sort({ reportDate: -1, createdAt: -1 })
        .limit(5)
        .select(
          "title category labName reportDate uploadedAt isDemoData reviewStatus summaryCounts lastCorrectedAt sourceFile.extractionMethod"
        ),
      Report.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            totalReports: { $sum: 1 },
            totalLow: { $sum: "$summaryCounts.low" },
            totalNormal: { $sum: "$summaryCounts.normal" },
            totalHigh: { $sum: "$summaryCounts.high" },
            totalNeedsReview: { $sum: "$summaryCounts.needsReview" },
          },
        },
      ]),
    ]);

    const totals = totalsAgg[0] || {
      totalReports: 0,
      totalLow: 0,
      totalNormal: 0,
      totalHigh: 0,
      totalNeedsReview: 0,
    };

    const recentActivity = reports.map((r) => ({
      reportId: r._id,
      title: r.title,
      action: r.lastCorrectedAt ? "corrected" : "uploaded",
      timestamp: r.lastCorrectedAt || r.uploadedAt,
      isDemoData: r.isDemoData,
    }));

    return res.status(200).json({ totals, recentReports: reports, recentActivity });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/reports/upload
 * Disabled when ALLOW_PUBLIC_UPLOADS=false (public demo Option 1 safeguard).
 */
export async function uploadReport(req, res, next) {
  const file = req.file;

  if (!env.allowPublicUploads) {
    await safeRemoveTempFile(file?.path);
    return res.status(403).json({
      error:
        "Arbitrary file uploads are disabled on this public demo to prevent accidental upload of real patient records. Use one of the built-in synthetic sample reports instead.",
    });
  }

  if (!file) {
    return res.status(400).json({ error: "Please attach a PDF, PNG, or JPG/JPEG file." });
  }

  try {
    if (!hasValidMagicBytes(file.path)) {
      return res.status(400).json({
        error: "File contents do not match a valid PDF, PNG, or JPEG document.",
      });
    }

    const extracted = await extractDocumentWithFastApi({
      filePath: file.path,
      originalName: file.originalname,
      mimeType: file.mimetype,
    });

    const allowedCategories = new Set(["cbc", "glucose", "lipid", "other"]);
    const requestedCategory = String(req.body?.category || "other").toLowerCase();
    const category = allowedCategories.has(requestedCategory) ? requestedCategory : "other";

    const reportDate =
      parseOptionalDate(req.body?.reportDate) || parseOptionalDate(extracted.detectedDate);

    const defaultTitle =
      String(req.body?.title || "").trim() ||
      file.originalname.replace(/\.[^.]+$/, "").slice(0, 120) ||
      "Uploaded Lab Report";

    const report = await createReportFromExtraction({
      user: req.user,
      extracted,
      title: defaultTitle,
      category,
      labName: req.body?.labName || extracted.detectedLab || "",
      reportDate,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    });

    return res.status(201).json({
      report,
      extractionWarnings: extracted.warnings || [],
    });
  } catch (error) {
    next(error);
  } finally {
    await safeRemoveTempFile(file.path);
  }
}

/**
 * GET /api/reports
 */
export async function listReports(req, res, next) {
  try {
    const filter = { userId: req.user._id };

    if (req.query.category && ["cbc", "glucose", "lipid", "other"].includes(req.query.category)) {
      filter.category = req.query.category;
    }
    if (
      req.query.reviewStatus &&
      ["NEEDS_REVIEW", "REVIEWED"].includes(req.query.reviewStatus)
    ) {
      filter.reviewStatus = req.query.reviewStatus;
    }
    if (req.query.search) {
      const escaped = String(req.query.search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { labName: { $regex: escaped, $options: "i" } },
      ];
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .sort({ reportDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-extractionMeta.rawTextPreview"),
      Report.countDocuments(filter),
    ]);

    return res.status(200).json({
      reports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/reports/:id
 */
export async function getReportById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid report ID format." });
    }

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: "Report not found." });
    }
    if (String(report.userId) !== String(req.user._id)) {
      return res.status(403).json({ error: "You do not have permission to access this report." });
    }

    return res.status(200).json({ report });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/reports/:id/results
 */
export async function updateReportResults(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid report ID format." });
    }

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: "Report not found." });
    }
    if (String(report.userId) !== String(req.user._id)) {
      return res.status(403).json({ error: "You do not have permission to edit this report." });
    }

    const now = new Date();
    let changed = false;

    if (typeof req.body?.title === "string" && req.body.title.trim()) {
      report.title = req.body.title.trim().slice(0, 160);
      changed = true;
    }
    if (typeof req.body?.labName === "string") {
      report.labName = req.body.labName.trim().slice(0, 160);
      changed = true;
    }
    if (["cbc", "glucose", "lipid", "other"].includes(req.body?.category)) {
      report.category = req.body.category;
      changed = true;
    }
    if (req.body?.reportDate !== undefined) {
      const parsedDate = parseOptionalDate(req.body.reportDate);
      if (req.body.reportDate && !parsedDate) {
        return res.status(400).json({ error: "Invalid reportDate format." });
      }
      report.reportDate = parsedDate;
      changed = true;
    }

    if (Array.isArray(req.body?.results)) {
      const existingById = new Map(report.results.map((r) => [String(r._id), r]));
      const nextResults = [];

      for (const incoming of req.body.results) {
        const rawTestName = String(incoming.rawTestName || "").trim();
        if (!rawTestName) {
          return res.status(400).json({ error: "Each result row must include rawTestName." });
        }
        const valueRaw = String(incoming.valueRaw ?? "").trim();
        const unitRaw = String(incoming.unitRaw ?? "").trim();
        const referenceRangeRaw = String(incoming.referenceRangeRaw ?? "").trim();

        const prev = incoming._id ? existingById.get(String(incoming._id)) : null;

        if (prev) {
          const rowChanged =
            prev.rawTestName !== rawTestName ||
            prev.valueRaw !== valueRaw ||
            prev.unitRaw !== unitRaw ||
            prev.referenceRangeRaw !== referenceRangeRaw;

          const snapshot =
            rowChanged && !prev.originalExtracted
              ? {
                  rawTestName: prev.rawTestName,
                  valueRaw: prev.valueRaw,
                  unitRaw: prev.unitRaw,
                  referenceRangeRaw: prev.referenceRangeRaw,
                }
              : prev.originalExtracted;

          const evaluated = evaluateResultRow({
            rawTestName,
            valueRaw,
            unitRaw,
            referenceRangeRaw,
            confidence: rowChanged ? 1.0 : prev.confidence,
          });

          nextResults.push({
            _id: prev._id,
            ...evaluated,
            manuallyCorrected: rowChanged ? true : prev.manuallyCorrected,
            correctedAt: rowChanged ? now : prev.correctedAt,
            originalExtracted: snapshot,
          });
          if (rowChanged) changed = true;
        } else {
          const evaluated = evaluateResultRow({
            rawTestName,
            valueRaw,
            unitRaw,
            referenceRangeRaw,
            confidence: 1.0,
          });
          nextResults.push({
            ...evaluated,
            manuallyCorrected: true,
            correctedAt: now,
            originalExtracted: null,
          });
          changed = true;
        }
      }

      if (nextResults.length !== report.results.length) changed = true;
      report.results = nextResults;
    }

    if (changed) {
      report.lastCorrectedAt = now;
      report.correctionCount = (report.correctionCount || 0) + 1;
      if (report.explanations?.en || report.explanations?.hi) {
        report.explanationsStale = true;
      }
      await report.save();
    }

    return res.status(200).json({ report, changed });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/reports/:id/confirm-review
 */
export async function confirmReportReview(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid report ID format." });
    }

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: "Report not found." });
    }
    if (String(report.userId) !== String(req.user._id)) {
      return res.status(403).json({ error: "You do not have permission to update this report." });
    }

    report.reviewStatus = "REVIEWED";
    await report.save();

    return res.status(200).json({ report });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/reports/demo/reset
 * Resets ONLY the fictional demo user's reports back to the 4 canonical synthetic digital PDFs,
 * re-ingested through the REAL FastAPI -> rangeEvaluator -> MongoDB Atlas pipeline.
 */
export async function resetDemoData(req, res, next) {
  try {
    if (!env.enableDemoMode || !req.user.isDemo) {
      return res.status(403).json({
        error: "Reset Demo Data is available only for the fictional demo account.",
      });
    }

    const canonicalDemoSamples = SYNTHETIC_SAMPLE_CATALOG.filter(
      (s) => s.mimeType === "application/pdf" && s.filename !== "cbc_scanned_sample.pdf"
    );

    await Report.deleteMany({ userId: req.user._id });

    const created = [];
    for (const sample of canonicalDemoSamples) {
      const filePath = path.join(SAMPLES_DIR, sample.filename);
      if (!fs.existsSync(filePath)) continue;

      const stat = fs.statSync(filePath);
      const extracted = await extractDocumentWithFastApi({
        filePath,
        originalName: sample.filename,
        mimeType: sample.mimeType,
      });

      const report = await createReportFromExtraction({
        user: req.user,
        extracted,
        title: sample.title,
        category: sample.category,
        labName: extracted.detectedLab || "",
        reportDate: parseOptionalDate(extracted.detectedDate),
        originalName: sample.filename,
        mimeType: sample.mimeType,
        sizeBytes: stat.size,
      });
      created.push(report._id);
    }

    return res.status(200).json({
      message: "Demo workspace reset successfully.",
      seededCount: created.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/reports/:id
 */
export async function deleteReport(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid report ID format." });
    }

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: "Report not found." });
    }
    if (String(report.userId) !== String(req.user._id)) {
      return res.status(403).json({ error: "You do not have permission to delete this report." });
    }
    if (env.protectDemoReports && report.isDemoData) {
      return res.status(403).json({
        error: "Seeded synthetic demo reports are protected from deletion on the public demo.",
      });
    }

    await report.deleteOne();
    return res.status(200).json({ message: "Report deleted successfully.", deletedId: id });
  } catch (error) {
    next(error);
  }
}
