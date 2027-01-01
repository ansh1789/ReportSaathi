import axios from "axios";
import { env } from "../config/env.js";
import { getMongoHealth } from "../config/db.js";

/**
 * Checks FastAPI document-processing service health separately.
 */
async function getFastApiHealth() {
  try {
    const response = await axios.get(`${env.docServiceUrl}/health`, {
      timeout: env.docServiceTimeoutMs,
    });
    return {
      status: response.data?.status === "ok" ? "up" : "degraded",
      url: env.docServiceUrl,
      details: response.data,
    };
  } catch (error) {
    return {
      status: "down",
      url: env.docServiceUrl,
      error: error.code === "ECONNREFUSED"
        ? "FastAPI service is not reachable"
        : error.message,
    };
  }
}

/**
 * GET /api/health
 * Reports status of Express, MongoDB, and FastAPI separately.
 */
export async function getHealthStatus(_req, res) {
  const expressHealth = {
    status: "up",
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
  };

  const mongodbHealth = getMongoHealth();
  const fastapiHealth = await getFastApiHealth();

  const allUp =
    expressHealth.status === "up" &&
    mongodbHealth.status === "up" &&
    fastapiHealth.status === "up";

  res.status(200).json({
    service: "reportsaathi-server",
    overallStatus: allUp ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    demoModeEnabled: env.enableDemoMode,
    features: {
      allowPublicUploads: env.allowPublicUploads,
      syntheticSamplesEnabled: true,
      protectDemoReports: env.protectDemoReports,
    },
    services: {
      express: expressHealth,
      mongodb: mongodbHealth,
      fastapi: fastapiHealth,
    },
  });
}
