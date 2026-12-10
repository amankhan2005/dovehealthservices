import mongoose from "mongoose";

// Append-only record of security-relevant admin activity. Details never hold
// contact values — only identifiers and what changed.
const AuditLogSchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser", default: null },
    actorEmail: { type: String, default: "" },
    action: { type: String, required: true },
    targetType: { type: String, default: "" },
    targetId: { type: String, default: "" },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
  },
  { collection: "survey_audit_logs", versionKey: false }
);

AuditLogSchema.index({ at: -1 });
AuditLogSchema.index({ action: 1, at: -1 });
AuditLogSchema.index({ actor: 1, at: -1 });

export default mongoose.models.SurveyAuditLog || mongoose.model("SurveyAuditLog", AuditLogSchema);
