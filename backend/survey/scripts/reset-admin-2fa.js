// Recovery for a lost authenticator: turns off two-factor sign-in for the Super Admin
// (the ADMIN_EMAIL profile), clears any lockout and ends all of its sessions. The password
// itself lives in ADMIN_PASS (change it in the server environment, not here).
//
//   MONGO_URI=… ADMIN_EMAIL=… npm run survey:reset-admin-2fa
//   (Render Shell: both are already set — just run the command)
//
// Safety: reads only environment variables (never backend/.env), shows the target database
// (hosts and name, never credentials), requires typing the database name, and changes
// nothing else. Recorded in the audit log.

import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { AdminSession, AdminUser, AuditLog } from "../models/index.js";
import { normaliseEmail } from "../lib/envAdmin.js";
import { describeMongoTarget, promptLine } from "./admin-cli.js";

export class ResetError extends Error {}

export async function resetAdminTwoFactor(email) {
  const user = await AdminUser.findOne({ email: normaliseEmail(email) });
  if (!user) throw new ResetError(`No admin profile for ${normaliseEmail(email)} yet (it is created at first sign-in). Nothing was changed.`);
  await AdminUser.updateOne(
    { _id: user._id },
    { $set: { totpEnabled: false, totpEnabledAt: null, totpSecretEnc: null, totpPendingEnc: null, totpLastStep: -1, recoveryCodeHashes: [], failedLoginCount: 0, lockedUntil: null } }
  );
  const ended = await AdminSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await AuditLog.create({ action: "user.2fa_reset_by_cli", targetType: "admin_user", targetId: String(user._id), actorEmail: user.email });
  return { email: user.email, sessionsEnded: ended.modifiedCount };
}

async function main() {
  const uri = process.env.MONGO_URI;
  const email = normaliseEmail(process.env.ADMIN_EMAIL);
  if (!uri) throw new ResetError("MONGO_URI is not set.");
  if (!email) throw new ResetError("ADMIN_EMAIL is not set.");
  if (!process.stdin.isTTY) throw new ResetError("Run this in an interactive terminal: it asks you to confirm the database.");
  const target = describeMongoTarget(uri);
  console.log(`Turn OFF two-factor sign-in for ${email}`);
  console.log(`  Database: hosts ${target.hosts}`);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15_000 });
  const dbName = mongoose.connection.db.databaseName;
  console.log(`  Database: name "${dbName}"`);
  const typed = await promptLine(`Type the database name ("${dbName}") to continue: `);
  if (typed.trim() !== dbName) throw new ResetError("Database name didn't match. Cancelled — nothing was changed.");
  const result = await resetAdminTwoFactor(email);
  console.log(`Done: two-factor sign-in is off for ${result.email}; ${result.sessionsEnded} session(s) ended. Sign in with ADMIN_EMAIL / ADMIN_PASS and set it up again.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main()
    .then(() => mongoose.disconnect())
    .catch(async (err) => {
      const msg = err instanceof ResetError ? err.message : String(err?.message || err).replace(/mongodb(\+srv)?:\/\/\S+/g, "<MONGO_URI>");
      console.error(`Error: ${msg}`);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
