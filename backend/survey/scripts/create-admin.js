// Creates (or resets) a Super Admin — the dashboard's only role.
//
//   npm run survey:create-admin -- --email admin@example.com --name "Full Name"
//
// The password is read from SURVEY_ADMIN_PASSWORD or prompted for (hidden).
// If neither is available, a temporary password is generated and must be
// changed at first sign-in.
//
// Before writing, it prints the target database (hosts and database name only,
// never credentials) and asks you to type "yes". Non-interactive runs must pass --yes.
//
//   --must-change  the typed password is temporary: a new one must be chosen at first sign-in
//                  (a generated password is always temporary)
//   --reset        required to reset an account that already exists (password, lockout and
//                  two-factor sign-in); without it the script stops and changes nothing

import "dotenv/config";
import mongoose from "mongoose";
import readline from "node:readline";
import { validateConfig } from "../config.js";
import { AdminUser } from "../models/index.js";
import { hashPassword, passwordProblems } from "../routes/auth.js";
import { temporaryPassword } from "../routes/admin/users.js";
import { AdminSession, AuditLog } from "../models/index.js";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function promptHidden(question) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) return resolve("");
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

// "user:pass@host1:27017,host2:27017/dbname?opts" → { hosts, db } — credentials are dropped.
export function describeMongoTarget(uri) {
  const rest = String(uri).replace(/^mongodb(\+srv)?:\/\//, "");
  const noCreds = rest.includes("@") ? rest.slice(rest.lastIndexOf("@") + 1) : rest;
  const [hostPart, pathPart = ""] = noCreds.split("/");
  return { hosts: hostPart.split("?")[0], db: pathPart.split("?")[0] || "(default: test)" };
}

function promptLine(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const problems = validateConfig();
  if (problems.length) throw new Error(problems.join("\n"));
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set.");

  const email = String(arg("email") || "").trim().toLowerCase();
  const name = String(arg("name") || "").trim();
  const role = "super_admin";
  if (arg("role") && arg("role") !== role) throw new Error("There is only one admin role (super_admin); --role is no longer supported.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Pass a valid --email.");
  if (name.length < 2) throw new Error('Pass --name "Full Name".');

  const target = describeMongoTarget(process.env.MONGO_URI);
  console.log(`Target database: ${target.db} on ${target.hosts} (NODE_ENV=${process.env.NODE_ENV || "unset"})`);
  await mongoose.connect(process.env.MONGO_URI);
  const existing = await AdminUser.findOne({ email });
  if (existing && !process.argv.includes("--reset")) {
    throw new Error(`An account for ${email} already exists (role: ${existing.role}, ${existing.active ? "active" : "inactive"}). Nothing was changed. To reset its password, re-run with --reset.`);
  }
  console.log(existing ? `This will RESET the existing account ${email}.` : `This will CREATE a new Super Admin account for ${email}.`);
  if (!process.argv.includes("--yes")) {
    if (!process.stdin.isTTY) throw new Error("Not an interactive terminal: check the target above, then re-run with --yes.");
    const answer = await promptLine('Type "yes" to continue: ');
    if (answer.trim().toLowerCase() !== "yes") throw new Error("Cancelled. Nothing was changed.");
  }

  let password = process.env.SURVEY_ADMIN_PASSWORD || (await promptHidden("Password (leave blank to generate a temporary one): "));
  let temporary = false;
  if (!password) {
    password = temporaryPassword();
    temporary = true;
  } else {
    const issues = passwordProblems(password, email);
    if (issues.length) throw new Error(issues.join(" "));
  }

  const mustChange = temporary || process.argv.includes("--must-change");
  const passwordHash = await hashPassword(password);
  const user = await AdminUser.findOneAndUpdate(
    { email },
    {
      // Break-glass reset: also turns two-factor sign-in off (lost phone) — set it up again after signing in.
      $set: {
        name, role, active: true, passwordHash, mustChangePassword: mustChange, passwordChangedAt: new Date(),
        failedLoginCount: 0, totpEnabled: false, totpEnabledAt: null, totpSecretEnc: null, totpPendingEnc: null, totpLastStep: -1, recoveryCodeHashes: [],
      },
      $unset: { lockedUntil: 1 },
    },
    { upsert: true, new: true }
  );
  if (existing) await AdminSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await AuditLog.create({ action: existing ? "user.reset_by_cli" : "user.created_by_cli", targetType: "admin_user", targetId: String(user._id), details: { role, twoFactorReset: !!existing?.totpEnabled } });

  // Read back what was stored, so success is only reported once verified.
  const saved = await AdminUser.findOne({ email }).lean();
  if (!saved || saved.role !== "super_admin" || !saved.active) throw new Error("The account could not be verified after saving.");
  console.log(`${existing ? "Reset" : "Created"} and verified: ${email} — role ${saved.role}, active, ${saved.mustChangePassword ? "must choose a new password at first sign-in" : "password set"}.`);
  if (temporary) console.log(`Temporary password (shown once, must be changed at first sign-in): ${password}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(`Error: ${err.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
