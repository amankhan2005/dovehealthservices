// Recovery for a lost authenticator: turns off two-factor sign-in for an Admin Panel account,
// clears any lockout and ends all of its sessions. (Lost password: survey:reset-admin-password.)
//
//   npm run survey:reset-admin-2fa -- --email someone@dovehealthservices.com
//   (from backend/; MONGO_URI from the environment — set on Render — or else backend/.env)
//
// Safety: shows the target database
// (hosts and name, never credentials), requires typing the database name, and changes
// nothing else. Recorded in the audit log.

import "./load-env.js"; // first: backend/.env, before anything reads process.env
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { AdminSession, AdminUser, AuditLog } from "../models/index.js";
import { normaliseEmail } from "../lib/envAdmin.js";
import { connectMongo } from "../../config/db.js";
import { arg, describeMongoTarget, promptLine } from "./admin-cli.js";

export class ResetError extends Error {}

export async function resetAdminTwoFactor(email) {
  const user = await AdminUser.findOne({ email: normaliseEmail(email) });
  if (!user) throw new ResetError(`No admin account for ${normaliseEmail(email)}. Nothing was changed.`);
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
  const email = normaliseEmail(arg("email"));
  if (!uri) throw new ResetError("MONGO_URI is not set (neither in the environment nor in backend/.env).");
  if (!email) throw new ResetError("Pass the account's email: npm run survey:reset-admin-2fa -- --email someone@example.com");
  if (!process.stdin.isTTY) throw new ResetError("Run this in an interactive terminal: it asks you to confirm the database.");
  const target = describeMongoTarget(uri);
  console.log(`Turn OFF two-factor sign-in for ${email}`);
  console.log(`  Database: hosts ${target.hosts}`);
  await connectMongo(uri, { serverSelectionTimeoutMS: 15_000 });
  const dbName = mongoose.connection.db.databaseName;
  console.log(`  Database: name "${dbName}"`);
  const typed = await promptLine(`Type the database name ("${dbName}") to continue: `);
  if (typed.trim() !== dbName) throw new ResetError("Database name didn't match. Cancelled — nothing was changed.");
  const result = await resetAdminTwoFactor(email);
  console.log(`Done: two-factor sign-in is off for ${result.email}; ${result.sessionsEnded} session(s) ended. Sign in and set it up again.`);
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
