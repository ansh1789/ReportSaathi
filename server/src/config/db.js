import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env.js";

let lastConnectionError = null;

/**
 * Workaround for Node.js on Windows where c-ares occasionally defaults to
 * loopback (127.0.0.1) and fails mongodb+srv SRV lookups with ECONNREFUSED.
 * Only activates when DNS_SERVERS is set or Node reports loopback-only DNS.
 */
function configureSrvDnsIfNeeded() {
  if (!env.mongodbUri.startsWith("mongodb+srv://")) return;

  const customServers = (process.env.DNS_SERVERS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (customServers.length > 0) {
    dns.setServers(customServers);
    return;
  }

  const currentServers = dns.getServers();
  const loopbackOnly =
    currentServers.length > 0 &&
    currentServers.every((s) => s === "127.0.0.1" || s === "::1");

  if (loopbackOnly) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
}

/**
 * Checks whether MONGODB_URI looks configured (non-empty and not the placeholder string).
 */
export function isMongoConfigured() {
  if (!env.mongodbUri) return false;
  return !env.mongodbUri.includes("<username>") && !env.mongodbUri.includes("<password>");
}

/**
 * Attempts to connect to MongoDB Atlas using MONGODB_URI.
 * Returns a status object without crashing the process during Stage 2 scaffolding.
 */
export async function connectDB() {
  if (!isMongoConfigured()) {
    lastConnectionError = "MONGODB_URI is not configured in server/.env";
    return { connected: false, reason: lastConnectionError };
  }

  try {
    configureSrvDnsIfNeeded();
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    lastConnectionError = null;
    return { connected: true, database: mongoose.connection.name };
  } catch (error) {
    lastConnectionError = error.message;
    return { connected: false, reason: error.message };
  }
}

/**
 * Returns live MongoDB status for /api/health without exposing credentials.
 */
export function getMongoHealth() {
  if (!isMongoConfigured()) {
    return {
      status: "not_configured",
      readyState: mongoose.connection.readyState,
      message: "Set MONGODB_URI in server/.env to connect to MongoDB Atlas.",
    };
  }

  const stateMap = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  const state = stateMap[mongoose.connection.readyState] || "unknown";
  const isUp = mongoose.connection.readyState === 1;

  return {
    status: isUp ? "up" : "down",
    state,
    database: isUp ? mongoose.connection.name : null,
    ...(lastConnectionError && !isUp ? { error: lastConnectionError } : {}),
  };
}
