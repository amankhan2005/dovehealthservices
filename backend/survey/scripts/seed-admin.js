// Seeds the first production Super Admin — once. Built on the same code as
// survey:create-admin (password policy, bcrypt hashing, audit log, target display).
//
//   MONGO_URI=… npm run survey:seed-admin
//   (optional) -- --email someone@example.com --name "Full Name"
//
// Safety:
// - Reads ONLY the MONGO_URI environment variable. It does not load backend/.env, so it
//   can't silently pick up a local or development database.
// - Shows the target database (hosts and name, never credentials) and requires you to type
//   the database name to confirm. Interactive terminals only.
// - Never overwrites: if the email already exists it stops and changes nothing. (To reset an
//   existing account deliberately, use survey:create-admin -- --reset.)
// - The password is typed twice at a hidden prompt and is never printed or stored in clear;
//   the account must choose a new password at first sign-in.

import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { AdminUser, AuditLog } from "../models/index.js";
import { hashPassword, passwordProblems } from "../routes/auth.js";
import { arg, describeMongoTarget, promptHidden, promptLine } from "./admin-cli.js";

export const DEFAULT_ADMIN = { email: "admin@dovehealthcare.com", name: "Dove Health Admin" };

export class SeedError extends Error {}

// Creates the account if (and only if) the email is free. Returns a summary without secrets.
export async function seedSuperAdmin({ email, name, password }) {
  const normalisedEmail = String(email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalisedEmail)) throw new SeedError("Invalid email.");
  if (String(name || "").trim().length < 2) throw new SeedError("Invalid name.");
  const issues = passwordProblems(password, normalisedEmail);
  if (issues.length) throw new SeedError(`Password not accepted: ${issues.join(" ")}`);

  if (await AdminUser.exists({ email: normalisedEmail })) {
    throw new SeedError(`An account for ${normalisedEmail} already exists. Nothing was changed.`);
  }
  let user;
  try {
    user = await AdminUser.create({
      email: normalisedEmail,
      name: String(name).trim(),
      role: "super_admin",
      active: true,
      mustChangePassword: true,
      passwordHash: await hashPassword(password),
      passwordChangedAt: new Date(),
    });
  } catch (err) {
    if (err?.code === 11000) throw new SeedError(`An account for ${normalisedEmail} already exists. Nothing was changed.`);
    throw err;
  }
  await AuditLog.create({ action: "user.created_by_cli", targetType: "admin_user", targetId: String(user._id), details: { role: "super_admin", via: "seed-admin" } });

  // Report success only after reading the stored account back.
  const saved = await AdminUser.findById(user._id).lean();
  if (!saved || saved.role !== "super_admin" || !saved.active || !saved.mustChangePassword) {
    throw new SeedError("The account could not be verified after saving.");
  }
  return { email: saved.email, name: saved.name, role: saved.role, active: saved.active, mustChangePassword: saved.mustChangePassword };
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new SeedError("MONGO_URI is not set. Pass the production connection string for this one command (see backend/survey/README.md).");
  if (!process.stdin.isTTY) throw new SeedError("Run this in an interactive terminal: it asks you to confirm the database and type the password.");

  const email = String(arg("email") || DEFAULT_ADMIN.email).trim().toLowerCase();
  const name = String(arg("name") || DEFAULT_ADMIN.name).trim();
  const target = describeMongoTarget(uri);

  console.log("Super Admin seed");
  console.log(`  Account:   ${email} (${name}), role super_admin, must change password at first sign-in`);
  console.log(`  Database:  hosts ${target.hosts}`);
  if (target.srv) console.log("  Note:      mongodb+srv:// string — see SECURITY.md §2 (standard mongodb:// string recommended).");

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15_000 });
  const dbName = mongoose.connection.db.databaseName;
  console.log(`  Database:  name "${dbName}"`);

  if (await AdminUser.exists({ email })) {
    throw new SeedError(`An account for ${email} already exists in "${dbName}". Nothing was changed.`);
  }
  const admins = await AdminUser.countDocuments({});
  console.log(`  Existing admin accounts in this database: ${admins}`);

  const typed = await promptLine(`\nThis writes to the PRODUCTION database. Type the database name ("${dbName}") to continue: `);
  if (typed.trim() !== dbName) throw new SeedError("Database name didn't match. Cancelled — nothing was changed.");

  const password = await promptHidden("Temporary password (hidden, 12+ characters, letters and numbers): ");
  const problems = passwordProblems(password, email);
  if (problems.length) throw new SeedError(`Password not accepted: ${problems.join(" ")} Nothing was changed.`);
  const again = await promptHidden("Type it again: ");
  if (again !== password) throw new SeedError("The passwords didn't match. Nothing was changed.");

  const result = await seedSuperAdmin({ email, name, password });
  console.log(`\nCreated and verified in "${dbName}": ${result.email} — role ${result.role}, active, must choose a new password at first sign-in.`);
  console.log("Sign in at https://dovehealthservices.com/admin (after the portal is deployed).");
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main()
    .then(() => mongoose.disconnect())
    .catch(async (err) => {
      // Never echo the connection string: driver errors can include it.
      const msg = err instanceof SeedError ? err.message : String(err?.message || err).replace(/mongodb(\+srv)?:\/\/\S+/g, "<MONGO_URI>");
      console.error(`Error: ${msg}`);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
