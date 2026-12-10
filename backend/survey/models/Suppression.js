import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";

// Addresses that must not be emailed: unsubscribed (per survey, or "all"), bounced or
// complained ("all"). Keyed by the email blind index — no address is stored here.
const SuppressionSchema = new mongoose.Schema(
  {
    emailHash: { type: String, required: true },
    audience: { type: String, enum: [...SURVEY_TYPES, "all"], required: true },
    reason: { type: String, enum: ["unsubscribed", "bounced", "complained"], required: true },
    source: { type: String, default: "" },
    at: { type: Date, default: Date.now },
  },
  { collection: "survey_suppressions" }
);
SuppressionSchema.index({ emailHash: 1, audience: 1 }, { unique: true });

export default mongoose.models.SurveySuppression || mongoose.model("SurveySuppression", SuppressionSchema);
