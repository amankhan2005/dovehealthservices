import mongoose from "mongoose";

// One admin role: Super Admin, signed in with the ADMIN_EMAIL / ADMIN_PASS environment
// variables (lib/envAdmin.js). This collection holds only the password-free profile for that
// email (sessions, lockout, two-factor sign-in, audit). Accounts from earlier versions (other
// emails, "hr_admin"/"viewer" roles) are kept — nothing is deleted — but can't sign in.
export const ROLES = ["super_admin"];
export const LEGACY_ROLES = ["hr_admin", "viewer"];

const AdminUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
    // Always the ENV_MANAGED_PASSWORD marker for the environment admin — never a password or
    // a hash of one. (Older records may still hold an unused bcrypt hash.)
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: [...ROLES, ...LEGACY_ROLES], default: "super_admin", required: true },
    // Legacy per-user grant from the multi-role design. No longer used: every
    // Super Admin can reveal contact details (always audited).
    contactAccess: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    failedLoginCount: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    // Two-factor sign-in (TOTP authenticator app). The secret is AES-256-GCM encrypted
    // with SURVEY_DATA_ENCRYPTION_KEY; recovery codes are stored as hashes only.
    totpEnabled: { type: Boolean, default: false },
    totpEnabledAt: { type: Date, default: null },
    totpSecretEnc: { type: String, default: null, select: false },
    totpPendingEnc: { type: String, default: null, select: false },
    totpLastStep: { type: Number, default: -1, select: false },
    recoveryCodeHashes: { type: [String], default: [], select: false },
  },
  { timestamps: true, collection: "survey_admin_users" }
);

AdminUserSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: this.role,
    active: this.active,
    mustChangePassword: this.mustChangePassword,
    twoFactorEnabled: !!this.totpEnabled,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

export default mongoose.models.SurveyAdminUser || mongoose.model("SurveyAdminUser", AdminUserSchema);
