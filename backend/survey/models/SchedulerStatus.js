import mongoose from "mongoose";

// One document per scheduler source ("in-process", "worker", "cron"): when it
// last ran and what it did. Lets admins see that the 15-day schedule is alive.
const SchedulerStatusSchema = new mongoose.Schema(
  {
    _id: { type: String },
    lastTickAt: { type: Date, default: null },
    lastSuccessAt: { type: Date, default: null },
    worker: { type: String, default: "" },
    runsStarted: { type: Number, default: 0 },
    sent: { type: Number, default: 0 },
    retried: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    ticks: { type: Number, default: 0 },
    lastError: { type: String, default: "" },
    lastErrorAt: { type: Date, default: null },
  },
  { collection: "survey_scheduler_status", versionKey: false }
);

export default mongoose.models.SurveySchedulerStatus || mongoose.model("SurveySchedulerStatus", SchedulerStatusSchema);
