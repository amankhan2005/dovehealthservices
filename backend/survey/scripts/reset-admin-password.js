// Break-glass recovery for an Admin Panel account whose password is lost (above all the
// Super Admin, who has nobody above them to send a new temporary password).
//
//   npm run survey:reset-admin-password -- --email super.admin@dovehealthservices.com
//   (from backend/; MONGO_URI from the environment — set on Render — or else backend/.env)
//
// Interactive terminal only. Shows the target database (hosts and name, never credentials) and
// asks you to type the database name, then asks for a temporary password twice without echoing
// it. The account gets that password as a TEMPORARY one: it works for 24 hours and must be
// changed at the next sign-in. Clears any lockout and ends all of the account's sessions.
// Keeps the account's two-factor set-up and history. (The first Super Admin is created with
// npm run seed:super-admin.) A Super Admin password can't be the website content tool's ADMIN_PASS.
// Nothing is printed or logged except the outcome. Recorded in the audit log.

import "./load-env.js"; // first: backend/.env, before anything reads process.env
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { config } from "../config.js";
import { AdminSession, AdminUser, AuditLog } from "../models/index.js";
import { AUTH_VERSION } from "../models/AdminUser.js";
import { normaliseEmail } from "../lib/envAdmin.js";
import { hashPassword } from "../lib/passwords.js";
import { armSuperAdmin, CLI_SOURCE, newPasswordProblems, revokeSessions } from "../services/adminAccounts.js";
import { clearLoginThrottle } from "../services/loginThrottle.js";
import { connectMongo } from "../../config/db.js";
import { arg, describeMongoTarget, promptHidden, promptLine } from "./admin-cli.js";

export class ResetError extends Error {}

export async function resetAdminPassword(email, password) {
  const user = await AdminUser.findOne({ email: normaliseEmail(email), authVersion: AUTH_VERSION }).select("+passwordHash");
  if (!user) throw new ResetError(`No Admin Panel account for ${normaliseEmail(email)}. Nothing was changed. (No Super Admin yet? Create it with npm run seed:super-admin.)`);
  // Policy, and for a Super Admin: never the website content tool's ADMIN_PASS.
  const problem = newPasswordProblems(password, user);
  if (problem) throw new ResetError(problem.newPassword);
  const expiresAt = new Date(Date.now() + config.adminAccounts.tempPasswordHours * 3600_000);
  let ended;
  if (user.role === "super_admin") {
    const before = await AdminSession.countDocuments({ user: user._id, revokedAt: null });
    await armSuperAdmin(user, password, { source: CLI_SOURCE });
    ended = { modifiedCount: before };
  } else {
    await AdminUser.updateOne(
      { _id: user._id },
      { $set: { passwordHash: await hashPassword(password), mustChangePassword: true, tempPasswordExpiresAt: expiresAt, failedLoginCount: 0, lockedUntil: null } }
    );
    ended = await revokeSessions(user._id);
    await clearLoginThrottle(user.email);
  }
  await AuditLog.create({ action: "admin_user.password_reset_by_cli", targetType: "admin_user", targetId: String(user._id), actorEmail: "cli", details: { email: user.email, role: user.role } });
  const fresh = await AdminUser.findById(user._id).lean();
  return { email: user.email, role: user.role, status: fresh.status, expiresAt: fresh.tempPasswordExpiresAt || expiresAt, sessionsEnded: ended.modifiedCount };
}

async function main() {
  const uri = process.env.MONGO_URI;
  const email = normaliseEmail(arg("email"));
  if (!uri) throw new ResetError("MONGO_URI is not set (neither in the environment nor in backend/.env).");
  if (!email) throw new ResetError("Pass the account's email: npm run survey:reset-admin-password -- --email someone@example.com");
  if (!process.stdin.isTTY) throw new ResetError("Run this in an interactive terminal: it asks you to confirm the database and type the password.");
  const target = describeMongoTarget(uri);
  console.log(`Set a temporary password for ${email}`);
  console.log(`  Database: hosts ${target.hosts}`);
  await connectMongo(uri, { serverSelectionTimeoutMS: 15_000 });
  const dbName = mongoose.connection.db.databaseName;
  console.log(`  Database: name "${dbName}"`);
  const typed = await promptLine(`Type the database name ("${dbName}") to continue: `);
  if (typed.trim() !== dbName) throw new ResetError("Database name didn't match. Cancelled — nothing was changed.");
  const password = await promptHidden("Temporary password (12+ characters, hidden): ");
  const again = await promptHidden("Type it again: ");
  if (password !== again) throw new ResetError("The passwords didn't match. Nothing was changed.");
  const result = await resetAdminPassword(email, password);
  console.log(`Done: ${result.email} (${result.role}, ${result.status}) can sign in with the temporary password until ${result.expiresAt.toISOString()} and must then choose a new one. ${result.sessionsEnded} session(s) ended.`);
  if (result.status === "disabled") console.log("Note: this account is disabled; a Super Admin must reactivate it before it can sign in.");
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
