// Standalone scheduler worker. Use this when the web server runs with
// SURVEY_SCHEDULER_ENABLED=false (e.g. several web instances, or a host that
// sleeps idle web services). Running both is also safe: work is claimed with
// database locks and guarded by unique indexes.

import "dotenv/config";
import mongoose from "mongoose";
import { initSurvey, stopScheduler, surveyConfigured } from "../index.js";

if (!surveyConfigured) process.exit(1);
if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is not set.");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
await initSurvey({ scheduler: true, source: "worker" });

async function shutdown() {
  stopScheduler();
  await mongoose.disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
