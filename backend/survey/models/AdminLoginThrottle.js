// Failed Admin Panel sign-ins, counted per key (services/loginThrottle.js): one IP address, one
// account email, or one IP + email pair. Keys are HMACs, so neither emails nor IP addresses are
// stored. Shared by every API instance and kept across restarts; removed after a quiet day.
import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    // For pair keys: the account's key, so a password reset can clear every pair for it.
    account: { type: String, default: "", index: true },
    failures: { type: Number, default: 0 },
    windowStartedAt: { type: Date, default: null },
    lockedUntil: { type: Date, default: null },
    // How many times this key has been locked: each lock lasts twice as long as the last.
    locks: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { collection: "survey_admin_login_throttle", versionKey: false }
);
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.AdminLoginThrottle || mongoose.model("AdminLoginThrottle", schema);
