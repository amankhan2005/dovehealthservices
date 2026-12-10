// Creates (or resets) a Super Admin — the dashboard's only role.
//
//   npm run survey:create-admin -- --email admin@example.com --name "Full Name"
//
// The password is read from SURVEY_ADMIN_PASSWORD or prompted for (hidden).
// If neither is available, a temporary password is generated and must be
// changed at first sign-in.

import "dotenv/config";
import mongoose from "mongoose";
import readline from "node:readline";
import { validateConfig } from "../config.js";
import { AdminUser } from "../models/index.js";
import { hashPassword, passwordProblems } from "../routes/auth.js";
import { temporaryPassword } from "../routes/admin/users.js";
import { AuditLog } from "../models/index.js";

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

  let password = process.env.SURVEY_ADMIN_PASSWORD || (await promptHidden("Password (leave blank to generate a temporary one): "));
  let temporary = false;
  if (!password) {
    password = temporaryPassword();
    temporary = true;
  } else {
    const issues = passwordProblems(password, email);
    if (issues.length) throw new Error(issues.join(" "));
  }

  await mongoose.connect(process.env.MONGO_URI);
  const passwordHash = await hashPassword(password);
  const existing = await AdminUser.findOne({ email });
  const user = await AdminUser.findOneAndUpdate(
    { email },
    {
      $set: { name, role, active: true, passwordHash, mustChangePassword: temporary, passwordChangedAt: new Date() },
      $unset: { lockedUntil: 1 },
    },
    { upsert: true, new: true }
  );
  await AuditLog.create({ action: existing ? "user.reset_by_cli" : "user.created_by_cli", targetType: "admin_user", targetId: String(user._id), details: { role } });

  console.log(`${existing ? "Updated" : "Created"} Super Admin account for ${email}.`);
  if (temporary) console.log(`Temporary password (shown once, must be changed at first sign-in): ${password}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(`Error: ${err.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
