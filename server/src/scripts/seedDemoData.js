import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Report from "../models/Report.js";
import { extractDocumentWithFastApi } from "../services/docServiceClient.js";
import { evaluateResultRow } from "../services/rangeEvaluator.js";

const BCRYPT_ROUNDS = 10;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GENERATED_DIR = path.resolve(__dirname, "../../../sample-data/generated");

const SYNTHETIC_SAMPLES = [
  {
    filename: "cbc_2025_10_15.pdf",
    title: "Synthetic CBC Report — Oct 2025",
    category: "cbc",
  },
  {
    filename: "cbc_2026_01_20.pdf",
    title: "Synthetic CBC Report — Jan 2026",
    category: "cbc",
  },
  {
    filename: "glucose_2025_11_10.pdf",
    title: "Synthetic Blood Glucose Panel — Nov 2025",
    category: "glucose",
  },
  {
    filename: "glucose_2026_02_18.pdf",
    title: "Synthetic Blood Glucose Panel — Feb 2026",
    category: "glucose",
  },
];

/**
 * Seeds the fictional demo user AND runs the 4 synthetic digital PDFs through
 * the REAL FastAPI extraction + normalizer + rangeEvaluator + MongoDB pipeline.
 * Idempotent: skips reports that already exist for the demo user.
 */
async function seedDemo() {
  if (!env.demoUserPassword || env.demoUserPassword.includes("replace-with-")) {
    console.error(
      "[Seed] Set a real DEMO_USER_PASSWORD in server/.env before running seed:demo."
    );
    process.exit(1);
  }

  const db = await connectDB();
  if (!db.connected) {
    console.error(`[Seed] Could not connect to MongoDB Atlas: ${db.reason}`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(env.demoUserPassword, BCRYPT_ROUNDS);
  const demoUser = await User.findOneAndUpdate(
    { email: env.demoUserEmail },
    {
      $set: {
        name: "Ansh Goel (Synthetic Demo)",
        passwordHash,
        isDemo: true,
        preferredLanguage: "en",
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  console.log(`[Seed] Fictional demo user ready: ${demoUser.email} (id: ${demoUser._id})`);

  for (const sample of SYNTHETIC_SAMPLES) {
    const filePath = path.join(GENERATED_DIR, sample.filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`[Seed] Missing sample file ${sample.filename}; run sample-data/generate_samples.py first.`);
      continue;
    }

    const exists = await Report.findOne({
      userId: demoUser._id,
      "sourceFile.originalName": sample.filename,
    });
    if (exists) {
      console.log(`[Seed] Skipped existing report: ${sample.filename} (${exists._id})`);
      continue;
    }

    const stat = fs.statSync(filePath);
    const extracted = await extractDocumentWithFastApi({
      filePath,
      originalName: sample.filename,
      mimeType: "application/pdf",
    });

    const results = (extracted.items || []).map((item) => ({
      ...evaluateResultRow({
        rawTestName: item.rawTestName,
        valueRaw: item.valueRaw,
        unitRaw: item.unitRaw,
        referenceRangeRaw: item.referenceRangeRaw,
        confidence: typeof item.confidence === "number" ? item.confidence : null,
      }),
      manuallyCorrected: false,
      correctedAt: null,
      originalExtracted: null,
    }));

    const hasNeedsReview = results.some(
      (r) => r.evaluationStatus === "NEEDS_REVIEW" || r.needsManualCheck
    );

    const report = await Report.create({
      userId: demoUser._id,
      title: sample.title,
      category: sample.category,
      labName: extracted.detectedLab || "",
      reportDate: extracted.detectedDate ? new Date(extracted.detectedDate) : null,
      uploadedAt: new Date(),
      isDemoData: true,
      sourceFile: {
        originalName: sample.filename,
        mimeType: "application/pdf",
        sizeBytes: stat.size,
        pageCount: extracted.pageCount || 1,
        extractionMethod: extracted.extractionMethod || "pymupdf",
      },
      extractionMeta: {
        overallConfidence: extracted.overallConfidence ?? null,
        warnings: extracted.warnings || [],
        rawTextPreview: extracted.rawTextPreview || "",
        extractedAt: new Date(),
      },
      reviewStatus: hasNeedsReview ? "NEEDS_REVIEW" : "REVIEWED",
      results,
    });

    console.log(
      `[Seed] Seeded via real pipeline: ${sample.filename} -> ${report.results.length} rows (${JSON.stringify(report.summaryCounts)})`
    );
  }

  await mongoose.disconnect();
}

seedDemo().catch(async (err) => {
  console.error("[Seed] Failed:", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
