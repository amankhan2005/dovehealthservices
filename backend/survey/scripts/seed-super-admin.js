// Creates the Admin Panel's first Super Admin, directly in MongoDB. Run it once, after the API
// on this version has started at least once against the database (so its indexes exist):
//
//   npm run seed:super-admin       (from backend/; MONGO_URI comes from the environment — set on
//                                   Render — or else from backend/.env, like the API itself)
//
// Interactive terminal only. The email, name and password are typed at the prompts — never
// taken from arguments, environment variables or files — so they don't end up in shell
// history, process lists or the service's settings. (MONGO_URI only says which database.)
//
//   1. Shows the target database (hosts and name, never credentials or the connection string)
//      and asks you to type the database name to continue.
//   2. Asks for the email and name, then a password twice, without echoing it.
//   3. Stores only the password's bcrypt hash, with the role super_admin (permissions come from
//      the role), as a TEMPORARY password: valid for 24 hours, and it must be changed at the
//      first sign-in.
//
// Always a NEW account: an older Super Admin record (the previous version's) is never reused or
// upgraded, and its email is refused — delete it with npm run survey:remove-old-super-admin.
// Idempotent: if a Super Admin already exists it changes nothing (not its password, two-factor
// set-up or history) and says so. Lost or expired password: npm run survey:reset-admin-password.
// The password can't be the website content tool's ADMIN_PASS. Prints no password, hash or
// connection string. Recorded in the audit log (auth.super_admin_seeded).

import "./load-env.js"; // first: backend/.env, before anything reads process.env
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { AdminUser } from "../models/index.js";
import { normaliseEmail } from "../lib/envAdmin.js";
import { maskEmail } from "../lib/mask.js";
import { adminLoginUrl, existingSuperAdmin, olderSuperAdminRecords, SeedError, seedProblem, seedSuperAdmin } from "../services/adminAccounts.js";
import { connectMongo } from "../../config/db.js";
import { describeMongoTarget, promptHidden, promptLine } from "./admin-cli.js";

const MAX_PASSWORD_TRIES = 3;

function alreadyExists(found) {
  return [
    `A Super Admin already exists (${maskEmail(found.email)}, ${found.status}). Nothing was changed.`,
    "This script only creates the first one. To set a new temporary password for it:",
    "  npm run survey:reset-admin-password -- --email <the Super Admin's email>",
  ].join("\n");
}

// The unique index that makes a second Super Admin impossible. Built by the API at its start;
// this script doesn't change the database's indexes itself.
async function requireIndexes() {
  const indexes = await AdminUser.collection.indexes().catch(() => []);
  const unique = (field) => indexes.some((i) => i.unique && Object.keys(i.key).join() === field);
  if (!unique("bootstrapKey") || !unique("email")) {
    throw new SeedError("The Admin Panel's database indexes aren't there yet. Deploy (start) the API on this version once, then run this again. Nothing was changed.");
  }
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new SeedError("MONGO_URI is not set (neither in the environment nor in backend/.env).");
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new SeedError("Run this in an interactive terminal (for example Render Shell). The email and password are typed at its prompts, never passed in arguments, pipes or environment variables.");
  }
  const target = describeMongoTarget(uri);
  console.log("Create the Admin Panel's Super Admin");
  console.log(`  Database: hosts ${target.hosts}`);
  await connectMongo(uri, { serverSelectionTimeoutMS: 15_000, autoIndex: false, autoCreate: false });
  const dbName = mongoose.connection.db.databaseName;
  console.log(`  Database: name "${dbName}"`);

  const found = await existingSuperAdmin();
  if (found) {
    console.log(alreadyExists(found));
    return;
  }
  await requireIndexes();
  const typed = await promptLine(`Type the database name ("${dbName}") to continue: `);
  if (typed.trim() !== dbName) throw new SeedError("Database name didn't match. Cancelled — nothing was changed.");

  const older = await olderSuperAdminRecords();
  if (older.length) {
    console.log(`Note: this database still holds the previous version's Super Admin record (${older.map((o) => maskEmail(o.email)).join(", ")}).`);
    console.log("      It is NOT reused and can't sign in; this creates a separate, new account with a different email.");
    console.log("      To delete it: npm run survey:remove-old-super-admin");
  }
  const email = normaliseEmail(await promptLine("Super Admin email: "));
  const emailProblem = await seedProblem({ email });
  if (emailProblem) throw new SeedError(`${emailProblem} Nothing was changed.`);
  const name = (await promptLine("Full name (press Enter for \"Super Admin\"): ")).trim();

  console.log("Password: 12+ characters, three of lowercase / uppercase / numbers / symbols, no common words,");
  console.log("your name or email, and not the website content tool's ADMIN_PASS. It is temporary: you");
  console.log("choose your own at the first sign-in.");
  let password = null;
  for (let attempt = 1; attempt <= MAX_PASSWORD_TRIES && password === null; attempt += 1) {
    const first = await promptHidden("Temporary password (hidden): ");
    const problem = await seedProblem({ email, name, password: first });
    if (problem) {
      console.log(`  ${problem}`);
      continue;
    }
    if ((await promptHidden("Type it again: ")) === first) password = first;
    else console.log("  The passwords didn't match.");
  }
  if (password === null) throw new SeedError("Too many attempts. Nothing was changed.");

  const confirm = await promptLine(`Create the Super Admin ${email} in "${dbName}"? Type yes to continue: `);
  if (confirm.trim().toLowerCase() !== "yes") throw new SeedError("Cancelled — nothing was changed.");

  const result = await seedSuperAdmin({ email, name, password });
  password = null;
  if (result.action === "exists") {
    console.log(alreadyExists(result));
    return;
  }
  console.log(`Done: ${result.email} is the Super Admin (new account, ${result.status}; two-factor sign-in is off until you set it up).`);
  console.log(`Sign in at ${adminLoginUrl()} before ${result.expiresAt.toISOString()} with the temporary password,`);
  console.log("then choose your own password. (Expired before use: npm run survey:reset-admin-password -- --email <email>.)");
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main()
    .then(() => mongoose.disconnect())
    .catch(async (err) => {
      // Unexpected errors: never the connection string or a password hash.
      const msg = err instanceof SeedError ? err.message : String(err?.message || err).replace(/mongodb(\+srv)?:\/\/\S+/g, "<MONGO_URI>").replace(/\$2[aby]?\$\d{2}\$[./A-Za-z0-9]{53}/g, "<hash>");
      console.error(`Error: ${msg}`);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
