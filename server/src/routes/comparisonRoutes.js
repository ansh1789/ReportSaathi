import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  compareReportsController,
  getAvailableMetricsController,
  getMetricTrendsController,
} from "../controllers/comparisonController.js";

const router = Router();

router.use(requireAuth);

router.get("/reports", compareReportsController);
router.get("/metrics", getAvailableMetricsController);
router.get("/trends/:canonicalKey", getMetricTrendsController);

export default router;
