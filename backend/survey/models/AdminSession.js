import mongoose from "mongoose";

// Server-side record for every admin session (the session itself lives in an
// HttpOnly cookie), so sessions can be revoked (logout, password change, account
// disabled) and expire when idle.
const AdminSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser", required: true, index: true },
    tokenId: { type: String, required: true, unique: true },
    lastSeenAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    // Fingerprint of the account's password hash when the session began (adminAccounts.sessionTag).
    credentialTag: { type: String, default: null },
    // One-time step-up token for the next sensitive action (hash only) and its expiry.
    reauthTokenHash: { type: String, default: null },
    reauthUntil: { type: Date, default: null },
    ip: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 300 },
  },
  { timestamps: true, collection: "survey_admin_sessions" }
);

// MongoDB removes expired sessions automatically.
AdminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.SurveyAdminSession || mongoose.model("SurveyAdminSession", AdminSessionSchema);
