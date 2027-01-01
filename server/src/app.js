import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import comparisonRoutes from "./routes/comparisonRoutes.js";

const app = express();

// Required behind Render / reverse proxies so express-rate-limit uses real client IP
app.set("trust proxy", 1);

app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "ReportSaathi API",
    stage: "Stage 4 — Authentication & Database",
    disclaimer:
      "ReportSaathi is an educational demonstration project. It does not provide medical diagnosis or treatment advice. Consult a qualified healthcare professional for interpretation of medical reports.",
    healthEndpoint: "/api/health",
  });
});

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/compare", comparisonRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: "Not Found",
    path: req.originalUrl,
  });
});

// Centralized error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("[Express Error]", err.message);
  if (err.code === 11000) {
    return res.status(409).json({ error: "Duplicate value violates a unique constraint." });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }
  res.status(err.statusCode || 500).json({
    error: err.message || "Internal Server Error",
  });
});

export default app;
