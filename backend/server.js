// server.js — process entry point.

import dotenv from "dotenv";
dotenv.config();

const { default: mongoose } = await import("mongoose");
const { createApp } = await import("./app.js");
const { initSurvey, stopScheduler } = await import("./survey/index.js");

const app = createApp();

/* ================= SERVER ================= */

const PORT = process.env.PORT || 10000;
const MONGO_URI = process.env.MONGO_URI;

async function startServer() {
  try {
    if (!MONGO_URI) {
      console.log("⚠️ MongoDB disabled (No URI)");
    } else {
      if (MONGO_URI.startsWith("mongodb+srv://")) {
        // Never log the URI itself.
        console.warn("⚠️ MONGO_URI uses mongodb+srv:// — affected by GHSA-qmhq-mh7j-xr7c on MongoDB driver 6.x. Switch to the standard mongodb:// connection string (SECURITY.md §2).");
      }
      console.log("🔌 Connecting MongoDB...");
      await mongoose.connect(MONGO_URI);
      console.log("✅ MongoDB Connected");
      // Survey defaults + background scheduler (SURVEY_SCHEDULER_ENABLED=false to run it in a separate worker).
      await initSurvey();
    }

    app.listen(PORT, () => {
      console.log(`🚀 Server running on ${PORT}`);
    });

  } catch (err) {
    console.error("❌ Startup Error:", err);
    process.exit(1);
  }
}

startServer();

/* ================= SHUTDOWN ================= */

async function shutdown() {
  stopScheduler();
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("unhandledRejection", console.error);
process.on("uncaughtException", console.error);
