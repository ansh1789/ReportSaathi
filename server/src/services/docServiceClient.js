import fs from "node:fs";
import axios from "axios";
import FormData from "form-data";
import { env } from "../config/env.js";

/**
 * Sends a validated report file to the internal Python FastAPI extraction service.
 * React never calls FastAPI directly.
 */
export async function extractDocumentWithFastApi({ filePath, originalName, mimeType }) {
  if (!env.internalApiKey || env.internalApiKey.startsWith("replace-with-")) {
    const err = new Error("INTERNAL_API_KEY is not configured in server/.env.");
    err.statusCode = 503;
    throw err;
  }

  const form = new FormData();
  form.append("file", fs.createReadStream(filePath), {
    filename: originalName,
    contentType: mimeType,
  });

  try {
    const response = await axios.post(`${env.docServiceUrl}/internal/extract`, form, {
      headers: {
        ...form.getHeaders(),
        "X-Internal-Key": env.internalApiKey,
      },
      timeout: Math.max(15000, env.docServiceTimeoutMs),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });
    return response.data;
  } catch (error) {
    if (error.response) {
      const detail =
        error.response.data?.detail ||
        error.response.data?.error ||
        "Document extraction service rejected the file.";
      const err = new Error(detail);
      err.statusCode = error.response.status;
      throw err;
    }

    if (error.code === "ECONNREFUSED") {
      const err = new Error(
        "Document processing service (FastAPI) is not running. Start it on port 8000 and retry."
      );
      err.statusCode = 503;
      throw err;
    }

    if (error.code === "ECONNABORTED") {
      const err = new Error("Document extraction timed out. Try a smaller or clearer file.");
      err.statusCode = 504;
      throw err;
    }

    const err = new Error(`Document extraction failed: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}
