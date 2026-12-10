// One scheduler pass, then exit — for cron. Runs independently of the web
// server (it only needs MONGO_URI and the SURVEY_* variables).
//
//   npm run survey:tick
//
// Safe to run on overlapping schedules, alongside the in-process scheduler, or
// from several machines: campaigns and invitations are claimed with atomic
// database locks and protected by unique indexes, so nothing is sent twice.
// Exit code 0 = success, 1 = failure (cron/Render will flag it).
// Each run is recorded in survey_scheduler_status (source "cron").

import "dotenv/config";
import mongoose from "mongoose";
import { initSurvey, surveyConfigured } from "../index.js";
import { runSchedulerTick } from "../services/scheduler.js";

const TIMEOUT_MS = Number(process.env.SURVEY_TICK_TIMEOUT_MS) || 10 * 60_000;
const watchdog = setTimeout(() => {
  console.error(`[survey-tick] timed out after ${TIMEOUT_MS} ms`);
  process.exit(1);
}, TIMEOUT_MS);
watchdog.unref();

async function main() {
  if (!surveyConfigured) return 1;
  if (!process.env.MONGO_URI) {
    console.error("[survey-tick] MONGO_URI is not set.");
    return 1;
  }
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 30_000 });
  await initSurvey({ scheduler: false });
  const result = await runSchedulerTick({ source: "cron" });
  console.log(
    result
      ? `[survey-tick] ok campaigns=${result.campaigns.length} sent=${result.delivery.sent} retried=${result.delivery.retried} failed=${result.delivery.failed}`
      : "[survey-tick] failed (see error above)"
  );
  return result ? 0 : 1;
}

let code = 1;
try {
  code = await main();
} catch (err) {
  // Never print the connection string or other secrets.
  console.error(`[survey-tick] error: ${err.name}: ${String(err.message).replace(/mongodb(\+srv)?:\/\/[^\s]+/g, "mongodb://[redacted]")}`);
} finally {
  await mongoose.disconnect().catch(() => {});
}
process.exit(code);
