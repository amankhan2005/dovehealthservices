import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";

// Recipient lists are maintained separately for each audience.
const RecipientSchema = new mongoose.Schema(
  {
    audience: { type: String, enum: SURVEY_TYPES, required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    emailEnc: { type: String, required: true, select: false },
    emailHash: { type: String, required: true },
    emailMasked: { type: String, required: true },
    phoneEnc: { type: String, default: "", select: false },
    phoneMasked: { type: String, default: "" },
    tags: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    // Set when the address unsubscribed, bounced or complained (see services/suppression.js):
    // automatic and individual emails are never sent to it again.
    suppressedAt: { type: Date, default: null },
    suppressionReason: { type: String, default: "" },
    lastInvitedAt: { type: Date, default: null },
    lastCompletedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser" },
  },
  { timestamps: true, collection: "survey_recipients" }
);

RecipientSchema.index({ audience: 1, emailHash: 1 }, { unique: true });
RecipientSchema.index({ audience: 1, active: 1, tags: 1 });

export default mongoose.models.SurveyRecipient || mongoose.model("SurveyRecipient", RecipientSchema);
