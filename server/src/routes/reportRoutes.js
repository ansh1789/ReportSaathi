import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { handleReportUpload } from "../middleware/uploadMiddleware.js";
import { aiLimiter } from "../middleware/rateLimiters.js";
import {
  analyzeSyntheticSample,
  confirmReportReview,
  deleteReport,
  getDashboardSummary,
  getReportById,
  listReports,
  listSyntheticSamples,
  resetDemoData,
  updateReportResults,
  uploadReport,
} from "../controllers/reportController.js";
import { explainReport } from "../controllers/explanationController.js";

const router = Router();

router.use(requireAuth);

router.get("/dashboard-summary", getDashboardSummary);
router.post("/demo/reset", resetDemoData);
router.get("/samples", listSyntheticSamples);
router.post("/samples/:filename/analyze", analyzeSyntheticSample);
router.post("/upload", handleReportUpload, uploadReport);
router.get("/", listReports);
router.get("/:id", getReportById);
router.patch("/:id/results", updateReportResults);
router.post("/:id/confirm-review", confirmReportReview);
router.post("/:id/explain", aiLimiter, explainReport);
router.delete("/:id", deleteReport);

export default router;
