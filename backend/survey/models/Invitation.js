import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";

// held = waiting while the campaign is paused.
export const SEND_STATUSES = ["queued", "held", "sending", "sent", "failed", "cancelled"];
// not_sent = handled while SURVEY_EMAIL_TRANSPORT=log: nothing actually left the server.
export const DELIVERY_STATUSES = ["unknown", "not_sent", "delivered", "delayed", "bounced", "complained"];

const InvitationSchema = new mongoose.Schema(
  {
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyCampaign", required: true },
    run: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyCampaignRun", required: true },
    cycle: { type: Number, required: true },
    surveyType: { type: String, enum: SURVEY_TYPES, required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyRecipient", required: true },

    // Only the hash is used for lookups. The encrypted token is needed to
    // (re)build the email link if delivery is retried.
    tokenHash: { type: String, required: true, unique: true },
    tokenEnc: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true },

    status: { type: String, enum: SEND_STATUSES, default: "queued" },
    attempts: { type: Number, default: 0 },
    // Incremented by a manual retry; part of the provider idempotency key.
    sendGeneration: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    lockedUntil: { type: Date, default: null },
    lastError: { type: String, default: "", maxlength: 500 },
    providerMessageId: { type: String, default: null },
    sentAt: { type: Date, default: null },

    deliveryStatus: { type: String, enum: DELIVERY_STATUSES, default: "unknown" },
    deliveryUpdatedAt: { type: Date, default: null },

    openedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    response: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyResponse", default: null },
  },
  { timestamps: true, collection: "survey_invitations" }
);

// Duplicate prevention: one invitation per recipient per campaign cycle.
InvitationSchema.index({ campaign: 1, cycle: 1, recipient: 1 }, { unique: true });
InvitationSchema.index({ status: 1, nextAttemptAt: 1 });
InvitationSchema.index({ run: 1, status: 1 });
InvitationSchema.index({ providerMessageId: 1 }, { sparse: true });

export default mongoose.models.SurveyInvitation || mongoose.model("SurveyInvitation", InvitationSchema);
