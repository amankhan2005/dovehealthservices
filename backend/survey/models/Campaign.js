import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";

export const CAMPAIGN_STATUSES = ["draft", "active", "paused", "archived"];

const CampaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    surveyType: { type: String, enum: SURVEY_TYPES, required: true },
    audience: {
      mode: { type: String, enum: ["all", "tags", "selected"], default: "all" },
      tags: { type: [String], default: [] },
      recipientIds: { type: [mongoose.Schema.Types.ObjectId], ref: "SurveyRecipient", default: [] },
    },
    subject: { type: String, default: "", maxlength: 160 },
    message: { type: String, default: "", maxlength: 1500 },

    recurring: { type: Boolean, default: true },
    intervalDays: { type: Number, default: 15, min: 1, max: 365 },
    status: { type: String, enum: CAMPAIGN_STATUSES, default: "draft" },
    nextRunAt: { type: Date, default: null },
    lastRunAt: { type: Date, default: null },
    // A cycle is one round of invitations. Each recipient gets at most one invitation per cycle.
    currentCycle: { type: Number, default: 0 },
    cycleStartedAt: { type: Date, default: null },

    // Lease lock held by a scheduler worker while it processes the campaign.
    lockedUntil: { type: Date, default: null },
    lockedBy: { type: String, default: null },

    pausedAt: { type: Date, default: null },
    // Set on the one automatic-email campaign per survey managed from Survey management.
    managedFor: { type: String, enum: SURVEY_TYPES, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser" },
  },
  { timestamps: true, collection: "survey_campaigns" }
);

CampaignSchema.index({ status: 1, recurring: 1, nextRunAt: 1 });
CampaignSchema.index({ managedFor: 1 }, { unique: true, partialFilterExpression: { managedFor: { $type: "string" } } });

export default mongoose.models.SurveyCampaign || mongoose.model("SurveyCampaign", CampaignSchema);
