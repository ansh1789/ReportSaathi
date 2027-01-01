import mongoose from "mongoose";
import Report from "../models/Report.js";
import { generateReportExplanation } from "../services/geminiService.js";

function isExplanationFresh(explanation, lastCorrectedAt) {
  if (!explanation || !explanation.generatedAt) return false;
  if (!lastCorrectedAt) return true;
  return new Date(explanation.generatedAt).getTime() >= new Date(lastCorrectedAt).getTime();
}

/**
 * POST /api/reports/:id/explain
 * Body: { language: "en" | "hi", forceRegenerate?: boolean }
 */
export async function explainReport(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid report ID format." });
    }

    const language = req.body?.language === "hi" ? "hi" : "en";
    const forceRegenerate = Boolean(req.body?.forceRegenerate);

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: "Report not found." });
    }
    if (String(report.userId) !== String(req.user._id)) {
      return res.status(403).json({
        error: "You do not have permission to generate explanations for this report.",
      });
    }

    if (!report.results || report.results.length === 0) {
      return res.status(400).json({
        error: "This report has no extracted test results to explain. Add or correct rows first.",
      });
    }

    const cached = report.explanations?.[language];
    const cacheIsFresh = isExplanationFresh(cached, report.lastCorrectedAt);

    if (!forceRegenerate && cached && cacheIsFresh) {
      return res.status(200).json({
        explanation: cached,
        cached: true,
        explanationsStale: report.explanationsStale,
      });
    }

    const explanation = await generateReportExplanation({ report, language });

    if (!report.explanations) {
      report.explanations = { en: null, hi: null };
    }
    report.explanations[language] = explanation;

    // Clear stale flag only if no other cached language remains older than lastCorrectedAt
    const otherLang = language === "en" ? "hi" : "en";
    const otherCached = report.explanations[otherLang];
    const otherStale = otherCached && !isExplanationFresh(otherCached, report.lastCorrectedAt);
    report.explanationsStale = Boolean(otherStale);

    await report.save();

    return res.status(200).json({
      explanation,
      cached: false,
      explanationsStale: report.explanationsStale,
    });
  } catch (error) {
    next(error);
  }
}
