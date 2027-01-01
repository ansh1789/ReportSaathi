import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

async function startServer() {
  const dbResult = await connectDB();
  if (dbResult.connected) {
    console.log(`[MongoDB] Connected to database: ${dbResult.database}`);
  } else {
    console.warn(`[MongoDB] Not connected: ${dbResult.reason}`);
  }

  app.listen(env.port, () => {
    console.log(`[Express] ReportSaathi server running on http://localhost:${env.port}`);
    console.log(`[Express] Health check: http://localhost:${env.port}/api/health`);
  });
}

startServer();
