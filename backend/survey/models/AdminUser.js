import mongoose from "mongoose";

// Admin Panel accounts, authenticated against MongoDB (routes/auth.js).
//
// Roles (lib/permissions.js):
//   super_admin  complete control, including admin account management. Created once,
//                directly in MongoDB, with `npm run seed:super-admin` (scripts/seed-super-admin.js);
//                never from the environment, and never with the website tool's ADMIN_PASS.
//   admin        the whole business Admin Panel, no account management.
//   manager      appointments and enquiries only.
//
// Only accounts with authVersion 2 can sign in. Records from earlier versions (the previous
// version's password-free Super Admin profile, "hr_admin"/"viewer" roles, old seeded accounts)
// are kept as they are and refused. The previous version's Super Admin record is never reused —
// the seed script always creates a new account — and can be deleted with
// npm run survey:remove-old-super-admin. Other old records can be re-provisioned by a Super Admin.
export const ROLES = ["super_admin", "admin", "manager"];
export const ASSIGNABLE_ROLES = ["admin", "manager"];
export const LEGACY_ROLES = ["hr_admin", "viewer"];
// active: can sign in · pending: invited, first password change not done yet · disabled: refused
export const ACCOUNT_STATUSES = ["active", "pending", "disabled"];
export const AUTH_VERSION = 2;

const AdminUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
    // bcrypt hash only (lib/passwords.js), never a password. "!" + reason when there is no usable
    // password (e.g. an invitation that could not be sent): such a value never verifies.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: [...ROLES, ...LEGACY_ROLES], default: "manager", required: true },
    status: { type: String, enum: ACCOUNT_STATUSES, default: "pending" },
    authVersion: { type: Number, default: null },
    // Set only on the Super Admin: unique, so the seed script can never create a second one,
    // even when run twice at the same moment.
    bootstrapKey: { type: String, default: undefined },
    // The employee (verified company Google account) this account belongs to.
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyEmployeeAccount", default: undefined },
    // Legacy mirror of status, kept in step so an older deployment (rollback) reads it correctly.
    active: { type: Boolean, default: true },
    // Legacy per-user grant from an earlier design. Unused.
    contactAccess: { type: Boolean, default: false },
    // Temporary password (new account or reset): must be replaced at the next sign-in and
    // stops working at tempPasswordExpiresAt if unused.
    mustChangePassword: { type: Boolean, default: false },
    tempPasswordExpiresAt: { type: Date, default: null },
    // Super Admin only: where the current temporary password came from ("seed-script" or the
    // break-glass "cli"). Never the password itself.
    tempPasswordSource: { type: String, default: "" },
    invitation: {
      status: { type: String, enum: ["none", "sending", "sent", "failed"], default: "none" },
      kind: { type: String, enum: ["invite", "reset", ""], default: "" },
      attempts: { type: Number, default: 0 },
      lastAttemptAt: { type: Date, default: null },
      sentAt: { type: Date, default: null },
      lastError: { type: String, default: "", maxlength: 300 },
    },
    activatedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser", default: null },
    roleChangedAt: { type: Date, default: null },
    roleChangedBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser", default: null },
    disabledAt: { type: Date, default: null },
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

AdminUserSchema.index({ bootstrapKey: 1 }, { unique: true, sparse: true });
AdminUserSchema.index({ employee: 1 }, { unique: true, sparse: true });
AdminUserSchema.index({ authVersion: 1, role: 1, status: 1 });

// Never includes the password hash, lockout counters or two-factor secrets.
AdminUserSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: this.role,
    status: this.status,
    active: this.status !== "disabled",
    mustChangePassword: this.mustChangePassword,
    tempPasswordExpiresAt: this.mustChangePassword ? this.tempPasswordExpiresAt : null,
    twoFactorEnabled: !!this.totpEnabled,
    lastLoginAt: this.lastLoginAt,
    passwordChangedAt: this.passwordChangedAt,
    createdAt: this.createdAt,
  };
};

export default mongoose.models.SurveyAdminUser || mongoose.model("SurveyAdminUser", AdminUserSchema);
