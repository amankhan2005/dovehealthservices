// One-off check/cleanup for the move to a single Super Admin role.
//
//   npm run survey:migrate-roles            # dry run: report only, changes nothing
//   npm run survey:migrate-roles -- --apply # deactivate accounts with a retired role
//
// The code already refuses accounts with a retired role ("hr_admin", "viewer"),
// so this step is optional tidying. It never deletes anything, never changes a
// super_admin account, and refuses to run if no active super admin exists (so the
// dashboard cannot be locked out). Emails are printed masked.

import "dotenv/config";
import mongoose from "mongoose";
import { AdminSession, AdminUser, AuditLog, LEGACY_ROLES } from "../models/index.js";
import { maskEmail } from "../lib/mask.js";

async function main() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set.");
  const apply = process.argv.includes("--apply");
  await mongoose.connect(process.env.MONGO_URI);

  const supers = await AdminUser.countDocuments({ role: "super_admin", active: true });
  const legacy = await AdminUser.find({ role: { $in: LEGACY_ROLES } }).lean();
  const unknown = await AdminUser.countDocuments({ role: { $nin: ["super_admin", ...LEGACY_ROLES] } });

  console.log(`Active super admins: ${supers}`);
  console.log(`Accounts with a retired role: ${legacy.length}${legacy.length ? "" : " (nothing to do)"}`);
  for (const u of legacy) console.log(`  - ${maskEmail(u.email)}  role=${u.role}  active=${u.active}`);
  if (unknown) console.log(`Accounts with an unrecognised role (left untouched, no access): ${unknown}`);

  if (supers === 0) {
    throw new Error("No active super admin exists. Create one first: npm run survey:create-admin -- --email ... --name ...");
  }
  if (!apply) {
    console.log("Dry run — nothing changed. Re-run with --apply to deactivate the accounts listed above.");
  } else {
    const ids = legacy.filter((u) => u.active).map((u) => u._id);
    if (ids.length) {
      await AdminUser.updateMany({ _id: { $in: ids } }, { $set: { active: false } });
      await AdminSession.updateMany({ user: { $in: ids }, revokedAt: null }, { $set: { revokedAt: new Date() } });
      await AuditLog.insertMany(ids.map((id) => ({ action: "user.role_retired", targetType: "admin_user", targetId: String(id), details: { by: "migrate-roles" } })));
    }
    console.log(`Deactivated ${ids.length} account(s). A super admin can re-activate one later in Admin accounts, which grants Super Admin access.`);
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(`Error: ${err.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
