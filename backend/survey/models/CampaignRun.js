import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";

// One execution of a campaign (scheduled or manual) — the campaign history.
const CampaignRunSchema = new mongoose.Schema(
  {
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyCampaign", required: true },
    surveyType: { type: String, enum: SURVEY_TYPES, required: true },
    cycle: { type: Number, required: true },
    trigger: { type: String, enum: ["schedule", "manual", "retry"], required: true },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser", default: null },
    scheduledFor: { type: Date, default: null },
    status: {
      type: String,
      enum: ["preparing", "sending", "completed", "completed_with_errors", "no_recipients"],
      default: "preparing",
    },
    targeted: { type: Number, default: 0 },
    queued: { type: Number, default: 0 },
    skippedDuplicates: { type: Number, default: 0 },
    note: { type: String, default: "" },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "survey_campaign_runs" }
);

CampaignRunSchema.index({ campaign: 1, createdAt: -1 });
// A scheduled cycle can only be executed once, even with several workers or after a restart.
CampaignRunSchema.index(
  { campaign: 1, cycle: 1 },
  { unique: true, partialFilterExpression: { trigger: "schedule" } }
);

export default mongoose.models.SurveyCampaignRun || mongoose.model("SurveyCampaignRun", CampaignRunSchema);
