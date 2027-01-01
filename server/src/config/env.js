import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  mongodbUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  docServiceUrl: (process.env.DOC_SERVICE_URL || "http://localhost:8000").replace(/\/+$/, ""),
  docServiceTimeoutMs: Number(process.env.DOC_SERVICE_TIMEOUT_MS) || 15000,
  internalApiKey: process.env.INTERNAL_API_KEY || "",
  maxUploadSizeMb: Math.max(1, Number(process.env.MAX_UPLOAD_SIZE_MB) || 10),
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 30000,
  enableDemoMode: String(process.env.ENABLE_DEMO_MODE).toLowerCase() === "true",
  // Public-safety defaults: disable arbitrary uploads & raw text storage in production
  allowPublicUploads:
    process.env.ALLOW_PUBLIC_UPLOADS !== undefined
      ? String(process.env.ALLOW_PUBLIC_UPLOADS).toLowerCase() === "true"
      : (process.env.NODE_ENV || "development") !== "production",
  storeRawTextPreview:
    process.env.STORE_RAW_TEXT_PREVIEW !== undefined
      ? String(process.env.STORE_RAW_TEXT_PREVIEW).toLowerCase() === "true"
      : (process.env.NODE_ENV || "development") !== "production",
  protectDemoReports:
    process.env.PROTECT_DEMO_REPORTS !== undefined
      ? String(process.env.PROTECT_DEMO_REPORTS).toLowerCase() === "true"
      : (process.env.NODE_ENV || "development") === "production",
  demoUserEmail: (process.env.DEMO_USER_EMAIL || "demo@reportsaathi.local").toLowerCase().trim(),
  demoUserPassword: process.env.DEMO_USER_PASSWORD || "",
};

export function isGeminiConfigured() {
  return (
    typeof env.geminiApiKey === "string" &&
    env.geminiApiKey.trim().length > 10 &&
    !env.geminiApiKey.includes("replace-with-")
  );
}

export function isJwtConfigured() {
  return (
    typeof env.jwtSecret === "string" &&
    env.jwtSecret.trim().length >= 16 &&
    !env.jwtSecret.includes("replace-with-")
  );
}
