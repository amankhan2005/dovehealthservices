import mongoose from "mongoose";

// Server-side record of each employee portal session (the session itself is an HttpOnly
// cookie on the employee domain), so sessions can be revoked and expire when idle.
const EmployeeSessionSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyEmployeeAccount", required: true, index: true },
    tokenId: { type: String, required: true, unique: true },
    lastSeenAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    ip: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 300 },
  },
  { timestamps: true, collection: "survey_employee_sessions" }
);

EmployeeSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.SurveyEmployeeSession || mongoose.model("SurveyEmployeeSession", EmployeeSessionSchema);
