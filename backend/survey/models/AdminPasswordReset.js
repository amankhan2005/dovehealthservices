import mongoose from "mongoose";

// "Forgot password" links for Admin Panel accounts (routes/auth.js). Only the SHA-256 hash of
// the token is stored; the token itself exists only in the email. Single use (usedAt), valid for
// 15 minutes; MongoDB removes expired records automatically.
const AdminPasswordResetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    ip: { type: String, maxlength: 64 },
  },
  { timestamps: true, collection: "survey_admin_password_resets" }
);

AdminPasswordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.SurveyAdminPasswordReset || mongoose.model("SurveyAdminPasswordReset", AdminPasswordResetSchema);
