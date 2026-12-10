import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";
import { DELIVERY_STATUSES } from "./Invitation.js";

// "Send survey link" from Survey management: the public survey URL emailed to one person.
// Optional — the survey never requires it. The address is encrypted; lists show the mask.
const LinkDeliverySchema = new mongoose.Schema(
  {
    surveyType: { type: String, enum: SURVEY_TYPES, required: true },
    name: { type: String, default: "", maxlength: 120 },
    emailEnc: { type: String, required: true, select: false },
    emailHash: { type: String, required: true },
    emailMasked: { type: String, required: true },
    // sent = handed to the email provider; not_sent = log transport (nothing left the server).
    status: { type: String, enum: ["sending", "sent", "not_sent", "failed"], default: "sending" },
    error: { type: String, default: "", maxlength: 500 },
    providerMessageId: { type: String, default: null },
    deliveryStatus: { type: String, enum: DELIVERY_STATUSES, default: "unknown" },
    deliveryUpdatedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser" },
  },
  { timestamps: true, collection: "survey_link_deliveries" }
);
LinkDeliverySchema.index({ surveyType: 1, createdAt: -1 });
LinkDeliverySchema.index({ surveyType: 1, emailHash: 1, createdAt: -1 });
LinkDeliverySchema.index({ providerMessageId: 1 }, { sparse: true });

export default mongoose.models.SurveyLinkDelivery || mongoose.model("SurveyLinkDelivery", LinkDeliverySchema);
