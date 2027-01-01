import mongoose from "mongoose";
import Report from "../models/Report.js";
import {
  buildMetricSeries,
  compareTwoReports,
  listAvailableMetrics,
} from "../services/comparator.js";

/**
 * GET /api/compare/reports?reportA=<id>&reportB=<id>
 */
export async function compareReportsController(req, res, next) {
  try {
    const { reportA, reportB } = req.query;
    if (!reportA || !reportB) {
      return res.status(400).json({
        error: "Both reportA and reportB query parameters are required.",
      });
    }
    if (!mongoose.Types.ObjectId.isValid(reportA) || !mongoose.Types.ObjectId.isValid(reportB)) {
      return res.status(400).json({ error: "Invalid report ID format." });
    }
    if (reportA === reportB) {
      return res.status(400).json({ error: "Please select two different reports to compare." });
    }

    const [docA, docB] = await Promise.all([
      Report.findById(reportA),
      Report.findById(reportB),
    ]);

    if (!docA || !docB) {
      return res.status(404).json({ error: "One or both selected reports were not found." });
    }

    if (
      String(docA.userId) !== String(req.user._id) ||
      String(docB.userId) !== String(req.user._id)
    ) {
      return res.status(403).json({
        error: "You do not have permission to compare one or both selected reports.",
      });
    }

    const comparison = compareTwoReports(docA, docB);
    return res.status(200).json(comparison);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/compare/metrics
 */
export async function getAvailableMetricsController(req, res, next) {
  try {
    const reports = await Report.find({ userId: req.user._id }).select("results");
    const metrics = listAvailableMetrics(reports);
    return res.status(200).json({ metrics });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/compare/trends/:canonicalKey?unit=<unit>
 */
export async function getMetricTrendsController(req, res, next) {
  try {
    const canonicalKey = String(req.params.canonicalKey || "").trim();
    const unit = String(req.query.unit || "").trim();

    if (!canonicalKey) {
      return res.status(400).json({ error: "canonicalKey parameter is required." });
    }

    const reports = await Report.find({
      userId: req.user._id,
      "results.canonicalKey": canonicalKey,
    }).select("title reportDate uploadedAt createdAt results");

    // If no explicit unit filter given, detect unique units to avoid mixing scales
    if (!unit) {
      const unitsFound = new Set();
      for (const r of reports) {
        for (const row of r.results || []) {
          if (row.canonicalKey === canonicalKey && row.valueNumeric !== null) {
            const u = (row.unitNormalized || row.unitRaw || "").trim();
            if (u) unitsFound.add(u);
          }
        }
      }
      if (unitsFound.size > 1) {
        return res.status(400).json({
          error: `Multiple incompatible units found for ${canonicalKey} (${Array.from(unitsFound).join(", ")}). Pass ?unit= to plot one unit at a time.`,
        });
      }
    }

    const points = buildMetricSeries(reports, canonicalKey, unit);
    const displayTestName =
      reports
        .flatMap((r) => r.results || [])
        .find((row) => row.canonicalKey === canonicalKey)?.displayTestName || canonicalKey;

    return res.status(200).json({
      canonicalKey,
      displayTestName,
      unit: unit || points[0]?.unit || "",
      points,
    });
  } catch (error) {
    next(error);
  }
}
