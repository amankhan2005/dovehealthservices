// Permanently deletes ONE old Super Admin record, so the Admin Panel can start again with a fresh
// Super Admin (created afterwards, separately, with npm run seed:super-admin).
//
//   npm run survey:remove-old-super-admin      (from backend/; MONGO_URI from the environment —
//                                              set on Render — or else backend/.env)
//
// Interactive terminal only. Nothing is changed until you have:
//   1. read the list of Super Admin records (read-only: masked email, version, 2FA, sessions);
//   2. typed the database name it shows;
//   3. typed the FULL email of the record to delete;
//   4. typed yes.
//
// For that one record (services/adminAccounts.js, removeSuperAdmin):
//   - its sessions end (marked revoked; anyone signed in as it is signed out at once);
//   - its unused password-reset links and its sign-in throttle entries are deleted;
//   - the account record is deleted, with its password hash, encrypted two-factor secret and
//     recovery codes: its authenticator-app entry never works again.
// Kept as they are: the audit history, every other admin account, and every other collection
// (appointments, enquiries, surveys, employees …). No collection is dropped. One audit entry is
// added (admin_user.super_admin_removed). Prints no password, hash or connection string.

import "./load-env.js"; // first: backend/.env, before anything reads process.env
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { connectMongo } from "../../config/db.js";
import { normaliseEmail } from "../lib/envAdmin.js";
import { maskEmail } from "../lib/mask.js";
import { RemovalError, removeSuperAdmin, superAdminRecords } from "../services/adminAccounts.js";
import { describeMongoTarget, promptLine } from "./admin-cli.js";

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "never");

function describe(r, i) {
  const version = r.kind === "previous" ? "previous version (env-based), can't sign in" : `created by the seed script, ${r.status}`;
  return [
    `  ${i + 1}. ${maskEmail(r.email)} — ${version}`,
    `     created ${day(r.createdAt)} · last sign-in ${day(r.lastLoginAt)} · two-factor ${r.twoFactor ? "ON" : "off"} · open sessions ${r.openSessions} · unused reset links ${r.unusedResetLinks}`,
  ].join("\n");
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new RemovalError("MONGO_URI is not set (neither in the environment nor in backend/.env).");
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new RemovalError("Run this in an interactive terminal (for example Render Shell): it asks you to confirm the database and the email.");
  }
  const target = describeMongoTarget(uri);
  console.log("Delete an old Super Admin record");
  console.log(`  Database: hosts ${target.hosts}`);
  await connectMongo(uri, { serverSelectionTimeoutMS: 15_000, autoIndex: false, autoCreate: false });
  const dbName = mongoose.connection.db.databaseName;
  console.log(`  Database: name "${dbName}"`);

  const records = await superAdminRecords();
  if (!records.length) {
    console.log("No Super Admin records in this database. Nothing to remove.");
    console.log("Create the new Super Admin with: npm run seed:super-admin");
    return;
  }
  console.log(`Super Admin records (${records.length}):`);
  records.forEach((r, i) => console.log(describe(r, i)));
  console.log("(The previous version's record uses the address that was ADMIN_EMAIL when it was created.)");

  const typed = await promptLine(`Type the database name ("${dbName}") to continue: `);
  if (typed.trim() !== dbName) throw new RemovalError("Database name didn't match. Cancelled — nothing was changed.");

  const email = normaliseEmail(await promptLine("Type the FULL email of the Super Admin record to delete: "));
  const chosen = records.find((r) => r.email === email);
  if (!chosen) throw new RemovalError("That isn't the email of a Super Admin record listed above. Cancelled — nothing was changed.");

  console.log(`This permanently deletes ${chosen.email} (${chosen.kind === "previous" ? "previous version's record" : "Super Admin created by the seed script"}):`);
  console.log(`  - ends its ${chosen.openSessions} open session(s): anyone signed in as it is signed out;`);
  console.log(`  - deletes its ${chosen.unusedResetLinks} unused password-reset link(s) and its sign-in throttle entries;`);
  console.log(`  - deletes the account record, with its password hash${chosen.twoFactor ? ", two-factor secret and recovery codes (remove its entry from your authenticator app)" : ""}.`);
  console.log("  Audit history, other admin accounts and all business data are kept. This can't be undone.");
  const others = records.filter((r) => r.id !== chosen.id && r.kind === "current");
  if (chosen.kind === "current" && !others.length) {
    console.log("  Afterwards nobody can sign in as Super Admin until you run: npm run seed:super-admin");
  }
  const confirm = await promptLine(`Delete ${chosen.email} from "${dbName}"? Type yes to continue: `);
  if (confirm.trim().toLowerCase() !== "yes") throw new RemovalError("Cancelled — nothing was changed.");

  const result = await removeSuperAdmin({ email: chosen.email, expectedId: chosen.id });
  console.log(`Deleted: ${result.email}. Sessions ended: ${result.sessionsEnded}. Reset links removed: ${result.resetLinksRemoved}. Throttle entries removed: ${result.throttleEntriesRemoved}.`);
  console.log("Recorded in the audit log (admin_user.super_admin_removed).");
  console.log("Next: create the new Super Admin with: npm run seed:super-admin");
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main()
    .then(() => mongoose.disconnect())
    .catch(async (err) => {
      // Unexpected errors: never the connection string or a password hash.
      const msg = err instanceof RemovalError ? err.message : String(err?.message || err).replace(/mongodb(\+srv)?:\/\/\S+/g, "<MONGO_URI>").replace(/\$2[aby]?\$\d{2}\$[./A-Za-z0-9]{53}/g, "<hash>");
      console.error(`Error: ${msg}`);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
