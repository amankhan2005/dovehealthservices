// MongoDB-backed Admin Panel accounts: the one-time Super Admin seed (npm run seed:super-admin;
// nothing from the environment, never the website tool's ADMIN_PASS, never an old record reused),
// removal of an old Super Admin record (npm run survey:remove-old-super-admin), sign-in
// against the database, sign-in throttling, the three roles (Super Admin, Admin, Manager),
// Super Admin provisioning of employees, temporary passwords and password changes.
import { COMPANY_DOMAIN } from "./use-employee-env.js";
import { ADMIN, SEED_PASSWORD, startTestServer, WEBSITE_TOOL } from "./helpers.js";
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import Appointment from "../../models/appointment.models.js";
import { AdminLoginThrottle, AdminPasswordReset, AdminSession, AdminUser, AuditLog, EmployeeAccount } from "../models/index.js";
import { adminEmailReadiness, config } from "../config.js";
import { emailIndex, encrypt } from "../lib/crypto.js";
import { maskEmail } from "../lib/mask.js";
import { generateTemporaryPassword, hashPassword, isPasswordHash, passwordPolicyErrors, verifyPassword } from "../lib/passwords.js";
import { permissionsFor } from "../lib/permissions.js";
import { checkSuperAdmin, olderSuperAdminRecords, RemovalError, removeSuperAdmin, SeedError, seedSuperAdmin, superAdminRecords } from "../services/adminAccounts.js";
import { recordLoginFailure, throttleKeys } from "../services/loginThrottle.js";
import { memoryOutbox, setTestSendHook } from "../services/mailer.js";
import { resetAdminPassword } from "../scripts/reset-admin-password.js";
import { waitForResetJobs } from "../services/passwordReset.js";

let t;
let superAdmin; // a session (autoReauth: identity changes ask for the password each time)
const login = (email, password) => t.api("POST", "/api/survey/auth/login", { body: { email, password } });
const quietLog = { log() {}, error() {} };

// Capture everything the server writes to the console during a block.
async function captureLogs(fn) {
  const lines = [];
  const orig = { log: console.log, warn: console.warn, error: console.error, info: console.info };
  for (const k of Object.keys(orig)) console[k] = (...args) => lines.push(args.map(String).join(" "));
  try {
    await fn();
  } finally {
    Object.assign(console, orig);
  }
  return lines.join("\n");
}

let employeeSeq = 0;
async function makeEmployee({ name = "Jordan Rivera", domain = COMPANY_DOMAIN, active = true } = {}) {
  employeeSeq += 1;
  const email = `staff${employeeSeq}@${domain}`;
  const doc = await EmployeeAccount.create({
    googleSub: `sub-${employeeSeq}-${Date.now()}`,
    name: `${name} ${employeeSeq}`,
    emailEnc: encrypt(email),
    emailHash: emailIndex(email),
    emailMasked: maskEmail(email),
    domain,
    active,
  });
  return { id: String(doc._id), email, name: doc.name };
}

// The temporary password from the most recent invitation email to `email` (test transport only).
function tempPasswordFor(email) {
  const msg = [...memoryOutbox].reverse().find((m) => m.to === email);
  assert.ok(msg, `an email was sent to ${email}`);
  return msg.text.match(/Temporary password: (\S+)/)[1];
}

const STRONG = "Brisk-Harbor-Lantern-42";

// Promote an employee and complete the first sign-in; returns { employee, account, session, password }.
async function provision(role, opts = {}) {
  const employee = await makeEmployee(opts);
  const res = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role } });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  const temp = tempPasswordFor(employee.email);
  const first = await t.signIn(employee.email, temp);
  assert.equal(first.status, 200);
  const changed = await t.api("POST", "/api/survey/auth/change-password", { token: first, body: { currentPassword: temp, newPassword: STRONG, confirmPassword: STRONG } });
  assert.equal(changed.status, 200, JSON.stringify(changed.data));
  const session = await t.signIn(employee.email, STRONG, { autoReauth: true });
  return { employee, account: res.data.account, session, password: STRONG };
}

before(async () => {
  t = await startTestServer();
  superAdmin = await t.signIn(ADMIN.email, ADMIN.password, { autoReauth: true });
  assert.equal(superAdmin.status, 200);
});
after(async () => t?.close());
beforeEach(() => setTestSendHook(null));

// ---------------------------------------------------------------- Super Admin seed / migration

const ENV_KEYS = ["ADMIN_EMAIL", "ADMIN_PASS", "ADMIN_USER", "SUPER_ADMIN_BOOTSTRAP_PASSWORD"];

// Runs `fn` against a scratch copy of the admin accounts and environment, then puts both back
// and signs the shared Super Admin session in again.
async function withScratchAccounts(fn) {
  const snapshot = await AdminUser.collection.find({}).toArray();
  const env = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
  try {
    await AdminUser.deleteMany({});
    await fn();
  } finally {
    for (const [k, v] of Object.entries(env)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    await AdminUser.deleteMany({});
    if (snapshot.length) await AdminUser.collection.insertMany(snapshot);
    await AdminLoginThrottle.deleteMany({});
  }
  superAdmin = await t.signIn(ADMIN.email, ADMIN.password, { autoReauth: true });
  assert.equal(superAdmin.status, 200);
}

// A website tool password that passes the Admin Panel's policy (the test ADMIN_PASS doesn't).
const STRONG_SITE_PASS = "Website-Tool-Strong-4471";

const superAdminRecord = () => AdminUser.findOne({ role: "super_admin" }).select("+passwordHash +totpSecretEnc").lean();

const BCRYPT_HASH = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

// True when no document in any collection contains `text` (e.g. a plaintext password).
async function nowhereInDatabase(text) {
  const db = mongoose.connection.db;
  for (const { name } of await db.listCollections().toArray()) {
    if (JSON.stringify(await db.collection(name).find({}).toArray()).includes(text)) return false;
  }
  return true;
}

describe("Super Admin seed (npm run seed:super-admin), independent of the environment", () => {
  test("start-up creates nothing from the environment, even with ADMIN_EMAIL and SUPER_ADMIN_BOOTSTRAP_PASSWORD set, and names the seed command", async () => {
    await withScratchAccounts(async () => {
      process.env.ADMIN_EMAIL = ADMIN.email;
      process.env.SUPER_ADMIN_BOOTSTRAP_PASSWORD = "Env-Bootstrap-Value-3391";
      const { initSurvey } = await import("../index.js");
      let result;
      const logs = await captureLogs(async () => {
        await initSurvey({ scheduler: false });
        result = await checkSuperAdmin();
      });
      assert.equal(result.superAdmin, false);
      assert.equal(await AdminUser.countDocuments({}), 0, "no account created");
      assert.match(logs, /No Super Admin account exists yet.*npm run seed:super-admin/);
      assert.ok(!logs.includes("Env-Bootstrap-Value-3391") && !logs.includes(WEBSITE_TOOL.pass));
      for (const pw of ["Env-Bootstrap-Value-3391", WEBSITE_TOOL.pass]) assert.equal((await login(ADMIN.email, pw)).status, 401);
    });
  });

  test("the seed stores one Super Admin with a bcrypt hash only, as a temporary password; after the change it has full access", async () => {
    await withScratchAccounts(async () => {
      const typed = "Seed-Typed-Harbor-7713";
      const result = await seedSuperAdmin({ email: " Owner@Test.Invalid ", name: "Olivia  Owner", password: typed });
      assert.equal(result.action, "created");
      assert.equal(result.email, "owner@test.invalid");
      const u = await AdminUser.findOne({ email: "owner@test.invalid" }).select("+passwordHash").lean();
      assert.equal(await AdminUser.countDocuments({ role: "super_admin" }), 1);
      assert.equal(u.role, "super_admin");
      assert.equal(u.authVersion, 2);
      assert.equal(u.name, "Olivia Owner");
      assert.equal(u.status, "pending");
      assert.equal(u.mustChangePassword, true);
      assert.equal(u.tempPasswordSource, "seed-script");
      const hours = (new Date(u.tempPasswordExpiresAt) - Date.now()) / 3600_000;
      assert.ok(hours > 23.9 && hours <= 24, "valid for 24 hours");
      assert.match(u.passwordHash, BCRYPT_HASH);
      assert.ok(await verifyPassword(typed, u.passwordHash));
      assert.ok(await nowhereInDatabase(typed), "no plaintext password stored anywhere");
      assert.deepEqual(permissionsFor(u).sort(), permissionsFor({ role: "super_admin" }).sort());
      assert.ok(await AuditLog.exists({ action: "auth.super_admin_seeded", "details.mode": "created" }));

      // First sign-in: only the password change is open.
      const first = await t.signIn("owner@test.invalid", typed);
      assert.equal(first.status, 200);
      assert.equal(first.data.user.mustChangePassword, true);
      assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: first })).data.code, "PASSWORD_CHANGE_REQUIRED");
      const chosen = "Quartz-Meadow-Signal-64";
      const changed = await t.api("POST", "/api/survey/auth/change-password", { token: first, body: { currentPassword: typed, newPassword: chosen, confirmPassword: chosen } });
      assert.equal(changed.status, 200, JSON.stringify(changed.data));
      assert.equal(changed.data.user.status, "active");
      assert.equal((await login("owner@test.invalid", typed)).status, 401, "the seed password is dead");
      const s = await t.signIn("owner@test.invalid", chosen);
      const me = await t.api("GET", "/api/survey/auth/me", { token: s });
      assert.deepEqual([...me.data.permissions].sort(), permissionsFor({ role: "super_admin" }).sort(), "every Super Admin permission");
      for (const path of ["/admin/overview", "/admin/accounts", "/admin/audit", "/admin/appointments", "/admin/system"]) {
        assert.equal((await t.api("GET", `/api/survey${path}`, { token: s })).status, 200, path);
      }
    });
  });

  test("idempotent: once a Super Admin exists, no run (any email, even at the same moment) changes its password, 2FA or history", async () => {
    await withScratchAccounts(async () => {
      const runs = await Promise.all(["a1", "a2", "a3", "a4"].map((n, i) => seedSuperAdmin({ email: `${n}@test.invalid`, password: `Parallel-Seed-Try-${i}x7` })));
      assert.equal(await AdminUser.countDocuments({ role: "super_admin" }), 1);
      assert.equal(runs.filter((r) => r.action === "created").length, 1);
      assert.equal(runs.filter((r) => r.action === "exists").length, 3);
    });
    await withScratchAccounts(async () => {
      await seedSuperAdmin({ email: ADMIN.email, password: SEED_PASSWORD });
      await AdminUser.updateOne(
        { email: ADMIN.email },
        { $set: { passwordHash: await hashPassword("Chosen-Later-Pass-82"), mustChangePassword: false, tempPasswordExpiresAt: null, status: "active", activatedAt: new Date(), totpEnabled: true, totpSecretEnc: "v1:kept", recoveryCodeHashes: ["h1"], lastLoginAt: new Date("2026-11-30T09:00:00Z") } }
      );
      const fields = "+passwordHash +totpSecretEnc +recoveryCodeHashes +totpLastStep +failedLoginCount +lockedUntil";
      const before = await AdminUser.findOne({ email: ADMIN.email }).select(fields).lean();
      const audits = await AuditLog.countDocuments({});
      for (const email of [ADMIN.email, "someone-else@test.invalid"]) {
        const r = await seedSuperAdmin({ email, password: "Another-Seed-Try-4410" });
        assert.equal(r.action, "exists");
        assert.equal(r.email, ADMIN.email);
      }
      assert.deepEqual(await AdminUser.findOne({ email: ADMIN.email }).select(fields).lean(), before, "nothing changed");
      assert.equal(await AdminUser.countDocuments({}), 1);
      assert.equal(await AuditLog.countDocuments({}), audits);
    });
  });

  test("the previous version's Super Admin record is never reused: its email is refused, the new Super Admin is a fresh account, the old record is untouched", async () => {
    await withScratchAccounts(async () => {
      const created = new Date("2025-03-01T12:00:00Z");
      const legacy = await AdminUser.collection.insertOne({ name: "Super Admin", email: "old-owner@test.invalid", passwordHash: "!env-managed: ADMIN_PASS", role: "super_admin", active: true, totpEnabled: true, totpSecretEnc: "v1:old-secret", recoveryCodeHashes: ["old-rc"], totpLastStep: -1, lastLoginAt: created, createdAt: created, updatedAt: created });
      const before = await AdminUser.collection.findOne({ _id: legacy.insertedId });
      assert.deepEqual((await olderSuperAdminRecords()).map((r) => r.email), ["old-owner@test.invalid"]);
      await assert.rejects(seedSuperAdmin({ email: "Old-Owner@test.invalid", password: SEED_PASSWORD }), (err) => {
        assert.ok(err instanceof SeedError);
        assert.match(err.message, /previous version's Super Admin record, which is never reused.*survey:remove-old-super-admin.*Nothing was changed/);
        return true;
      });
      const result = await seedSuperAdmin({ email: ADMIN.email, name: "New Owner", password: SEED_PASSWORD });
      assert.equal(result.action, "created");
      assert.notEqual(result.id, String(legacy.insertedId), "a new record, not the old one");
      const fresh = await AdminUser.findById(result.id).select("+passwordHash +totpSecretEnc +recoveryCodeHashes").lean();
      assert.equal(fresh.name, "New Owner");
      assert.equal(fresh.totpEnabled, false, "two-factor sign-in starts off");
      assert.ok(!fresh.totpSecretEnc && !(fresh.recoveryCodeHashes || []).length, "no 2FA secret or recovery codes carried over");
      assert.equal(fresh.lastLoginAt ?? null, null, "no history carried over");
      assert.ok(+fresh.createdAt > +created);
      assert.match(fresh.passwordHash, BCRYPT_HASH);
      assert.deepEqual(await AdminUser.collection.findOne({ _id: legacy.insertedId }), before, "the old record is left exactly as it was");
      const first = await login(ADMIN.email, SEED_PASSWORD);
      assert.equal(first.status, 200);
      assert.ok(!first.data.twoFactorRequired, "the old second factor is not asked for");
      assert.equal((await login("old-owner@test.invalid", SEED_PASSWORD)).status, 401);
      assert.ok(await AuditLog.exists({ action: "auth.super_admin_seeded", "details.mode": "created", targetId: result.id }));
      assert.equal(await AuditLog.countDocuments({ "details.mode": "migrated" }), 0);
    });
  });

  test("refused input changes nothing: invalid email, an Admin or Manager's email, a weak password, or ADMIN_PASS", async () => {
    await withScratchAccounts(async () => {
      process.env.ADMIN_PASS = STRONG_SITE_PASS;
      await AdminUser.create({ name: "Mia Manager", email: "mia@test.invalid", role: "manager", status: "active", authVersion: 2, passwordHash: await hashPassword("Manager-Own-Pass-551") });
      for (const [input, pattern] of [
        [{ email: "not-an-email", password: SEED_PASSWORD }, /valid email/],
        [{ email: "mia@test.invalid", password: SEED_PASSWORD }, /already has a Manager account/],
        [{ email: ADMIN.email, password: "Short-1a" }, /at least 12/],
        [{ email: ADMIN.email, password: STRONG_SITE_PASS }, /ADMIN_PASS/],
      ]) {
        await assert.rejects(seedSuperAdmin(input), (err) => {
          assert.ok(err instanceof SeedError, err.message);
          assert.match(err.message, pattern);
          assert.match(err.message, /Nothing was changed/);
          assert.ok(!err.message.includes(input.password), "the password is never repeated");
          return true;
        });
      }
      assert.equal(await AdminUser.countDocuments({ role: "super_admin" }), 0);
      assert.equal((await AdminUser.findOne({ email: "mia@test.invalid" }).lean()).role, "manager");
    });
  });

  test("start-up switches off a Super Admin password that is the website tool's ADMIN_PASS and names the break-glass command", async () => {
    await withScratchAccounts(async () => {
      const now = new Date();
      await AdminUser.create({ name: "Super Admin", email: ADMIN.email, role: "super_admin", status: "active", authVersion: 2, bootstrapKey: "env-super-admin", passwordHash: await hashPassword(WEBSITE_TOOL.pass), activatedAt: now });
      const s = await t.signIn(ADMIN.email, WEBSITE_TOOL.pass);
      assert.equal(s.status, 200, "the state being fixed: ADMIN_PASS worked");
      let result;
      const logs = await captureLogs(async () => {
        result = await checkSuperAdmin();
      });
      assert.equal(result.problem, "website_tool_password");
      assert.match(logs, /was the website content tool's ADMIN_PASS, so it has been switched off.*survey:reset-admin-password/);
      assert.ok(!logs.includes(WEBSITE_TOOL.pass));
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401, "its sessions ended");
      assert.equal((await login(ADMIN.email, WEBSITE_TOOL.pass)).status, 401);
      assert.ok(await AuditLog.exists({ action: "auth.super_admin_password_disabled" }));
      assert.equal((await AdminUser.findOne({ email: ADMIN.email }).lean()).status, "active", "same account");
    });
  });

  test("after a rollback (no usable password) the seed changes nothing, start-up names the break-glass command, and the CLI restores access", async () => {
    await withScratchAccounts(async () => {
      await seedSuperAdmin({ email: ADMIN.email, password: SEED_PASSWORD });
      await AdminUser.updateOne({ email: ADMIN.email }, { $set: { passwordHash: "!env-managed: ADMIN_PASS", mustChangePassword: false, tempPasswordExpiresAt: null, status: "active", activatedAt: new Date() } });
      let result;
      const logs = await captureLogs(async () => {
        result = await checkSuperAdmin();
      });
      assert.equal(result.problem, "no_password");
      assert.match(logs, /no usable password.*survey:reset-admin-password/);
      assert.equal((await seedSuperAdmin({ email: ADMIN.email, password: SEED_PASSWORD })).action, "exists");
      assert.equal((await login(ADMIN.email, SEED_PASSWORD)).status, 401);
      const typed = "Recovery-Typed-Lantern-19";
      await resetAdminPassword(ADMIN.email, typed);
      const s = await t.signIn(ADMIN.email, typed);
      assert.equal(s.status, 200);
      assert.equal(s.data.user.mustChangePassword, true);
      assert.equal((await AdminUser.findOne({ email: ADMIN.email }).lean()).status, "active");
    });
  });

  test("the seed script runs only in an interactive terminal: no credential from arguments, pipes or the environment", async () => {
    const { spawnSync } = await import("node:child_process");
    const script = fileURLToPath(new URL("../scripts/seed-super-admin.js", import.meta.url));
    const piped = "Piped-Seed-Pass-1234";
    const run = (env) => spawnSync(process.execPath, [script, "--email", "x@test.invalid", "--password", piped], { env: { ...process.env, ...env }, input: `x@test.invalid\n${piped}\n${piped}\nyes\n`, encoding: "utf8" });
    const res = run({ MONGO_URI: t.mongoUri, SUPER_ADMIN_BOOTSTRAP_PASSWORD: piped });
    assert.equal(res.status, 1);
    assert.match(res.stderr, /interactive terminal/);
    assert.ok(!(res.stdout + res.stderr).includes(piped));
    assert.ok(!(res.stdout + res.stderr).includes(t.mongoUri));
    const noUri = run({ MONGO_URI: "" });
    assert.equal(noUri.status, 1);
    assert.match(noUri.stderr, /MONGO_URI is not set/);
    assert.equal(await AdminUser.countDocuments({ email: "x@test.invalid" }), 0);
  });
});

// ---------------------------------------------------------------- removing an old Super Admin

describe("removing an old Super Admin record (npm run survey:remove-old-super-admin)", () => {
  const OLD = "old-owner@test.invalid";
  const ADMIN_COLLECTIONS = ["survey_admin_users", "survey_admin_sessions", "survey_admin_password_resets", "survey_admin_login_throttle", "survey_audit_logs"];
  const future = () => new Date(Date.now() + 3600_000);

  // Every collection except the five the removal may touch, as it is right now.
  async function otherCollections() {
    const db = mongoose.connection.db;
    const out = {};
    for (const { name } of await db.listCollections().toArray()) {
      if (!ADMIN_COLLECTIONS.includes(name)) out[name] = JSON.stringify(await db.collection(name).find({}).sort({ _id: 1 }).toArray());
    }
    return out;
  }

  async function insertOldSuperAdmin() {
    const at = new Date("2025-03-01T12:00:00Z");
    const r = await AdminUser.collection.insertOne({ name: "Super Admin", email: OLD, passwordHash: "!env-managed: ADMIN_PASS", role: "super_admin", active: true, totpEnabled: true, totpSecretEnc: "v1:old-secret", recoveryCodeHashes: ["old-rc"], totpLastStep: -1, lastLoginAt: at, createdAt: at, updatedAt: at });
    return r.insertedId;
  }

  test("lists every Super Admin record, read-only", async () => {
    await withScratchAccounts(async () => {
      const oldId = await insertOldSuperAdmin();
      await seedSuperAdmin({ email: ADMIN.email, password: SEED_PASSWORD });
      await AdminSession.create({ user: oldId, tokenId: "list-old-1", expiresAt: future() });
      const before = JSON.stringify(await AdminUser.collection.find({}).toArray());
      const records = await superAdminRecords();
      assert.deepEqual(records.map((r) => [r.email, r.kind, r.twoFactor, r.openSessions]), [[OLD, "previous", true, 1], [ADMIN.email, "current", false, 0]]);
      assert.equal(JSON.stringify(await AdminUser.collection.find({}).toArray()), before, "listing changes nothing");
      await AdminSession.deleteMany({ tokenId: "list-old-1" });
    });
  });

  test("deletes only the chosen record: its sessions end, its unused reset links and throttle entries go; audit history, other accounts and all other data are kept", async () => {
    await withScratchAccounts(async () => {
      const oldId = await insertOldSuperAdmin();
      const seeded = await seedSuperAdmin({ email: ADMIN.email, password: SEED_PASSWORD });
      const manager = await AdminUser.create({ name: "Mia Manager", email: "mia@test.invalid", role: "manager", status: "active", authVersion: 2, passwordHash: await hashPassword("Manager-Own-Pass-551") });
      const keepSession = await t.signIn(ADMIN.email, SEED_PASSWORD);
      assert.equal(keepSession.status, 200);
      // The old record's sessions, reset links (one unused, one used), throttle entries and history.
      await AdminSession.create([{ user: oldId, tokenId: "rm-old-1", expiresAt: future() }, { user: oldId, tokenId: "rm-old-2", expiresAt: future() }]);
      await AdminPasswordReset.create([{ user: oldId, tokenHash: "rm-old-unused", expiresAt: future() }, { user: oldId, tokenHash: "rm-old-used", expiresAt: future(), usedAt: new Date() }, { user: manager._id, tokenHash: "rm-keep-manager", expiresAt: future() }]);
      await recordLoginFailure({ email: OLD, ip: "203.0.113.9" });
      await recordLoginFailure({ email: "mia@test.invalid", ip: "203.0.113.9" });
      await AuditLog.create({ action: "auth.login", actor: oldId, actorEmail: OLD, targetType: "admin_user", targetId: String(oldId), at: new Date("2025-03-02T09:00:00Z") });
      // Business data in other collections, including one the app doesn't know about.
      const appt = await Appointment.collection.insertOne({ name: "Keep Me", email: "keep.me@example.org", phone: "4105550111", service: "Personal Counseling", date: "2026-12-20", createdAt: new Date(), updatedAt: new Date() });
      const employee = await makeEmployee();
      await mongoose.connection.db.collection("qa_unrelated").insertOne({ note: "must survive" });

      const others = await otherCollections();
      const auditBefore = await AuditLog.find({}).sort({ _id: 1 }).lean();
      const keptAccounts = JSON.stringify(await AdminUser.collection.find({ _id: { $ne: oldId } }).sort({ _id: 1 }).toArray());
      const keptSessions = JSON.stringify(await AdminSession.find({ user: { $ne: oldId } }).sort({ _id: 1 }).lean());
      const oldKeys = throttleKeys(OLD, "203.0.113.9");
      const miaKeys = throttleKeys("mia@test.invalid", "203.0.113.9");

      const result = await removeSuperAdmin({ email: "  OLD-Owner@test.invalid " });
      assert.deepEqual(result, { email: OLD, kind: "previous", twoFactorWasOn: true, sessionsEnded: 2, resetLinksRemoved: 1, throttleEntriesRemoved: 2 });

      assert.equal(await AdminUser.exists({ _id: oldId }), null, "the record (with its 2FA secret and recovery codes) is gone");
      assert.equal(JSON.stringify(await AdminUser.collection.find({}).sort({ _id: 1 }).toArray()), keptAccounts, "every other account unchanged");
      const oldSessions = await AdminSession.find({ user: oldId }).lean();
      assert.equal(oldSessions.length, 2, "sessions are kept as records…");
      assert.ok(oldSessions.every((x) => x.revokedAt), "…and ended");
      assert.equal(JSON.stringify(await AdminSession.find({ user: { $ne: oldId } }).sort({ _id: 1 }).lean()), keptSessions, "other sessions unchanged");
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: keepSession })).status, 200, "the new Super Admin stays signed in");
      assert.deepEqual((await AdminPasswordReset.find({}).lean()).map((x) => x.tokenHash).sort(), ["rm-keep-manager", "rm-old-used"], "only the unused link of the removed record is deleted");
      assert.equal(await AdminLoginThrottle.countDocuments({ key: { $in: [oldKeys.account, oldKeys.pair] } }), 0);
      assert.equal(await AdminLoginThrottle.countDocuments({ key: { $in: [miaKeys.account, miaKeys.pair, oldKeys.ip] } }), 3, "other throttle entries kept");
      const auditAfter = await AuditLog.find({}).sort({ _id: 1 }).lean();
      assert.deepEqual(auditAfter.slice(0, auditBefore.length), auditBefore, "audit history kept, unchanged");
      assert.equal(auditAfter.length, auditBefore.length + 1);
      const entry = auditAfter.at(-1);
      assert.equal(entry.action, "admin_user.super_admin_removed");
      assert.equal(entry.targetId, String(oldId));
      assert.equal(entry.actorEmail, "cli");
      assert.ok(!JSON.stringify(entry.details).includes(OLD), "the audit entry holds the masked email only");
      assert.deepEqual(await otherCollections(), others, "every other collection unchanged");
      assert.equal(seeded.action, "created");

      await assert.rejects(removeSuperAdmin({ email: OLD }), RemovalError, "a second run finds nothing to remove");
      await Appointment.collection.deleteOne({ _id: appt.insertedId });
      await EmployeeAccount.deleteOne({ _id: employee.id });
      await mongoose.connection.db.collection("qa_unrelated").drop();
      await AdminPasswordReset.deleteMany({ tokenHash: /^rm-/ });
      await AdminSession.deleteMany({ tokenId: /^rm-old-/ });
    });
  });

  test("a Super Admin made by the seed script can be removed too: signed out at once, its 2FA gone; then a fresh one is seeded", async () => {
    await withScratchAccounts(async () => {
      const first = await seedSuperAdmin({ email: ADMIN.email, password: SEED_PASSWORD });
      const session = await t.signIn(ADMIN.email, SEED_PASSWORD);
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 200);
      await AdminUser.updateOne({ _id: first.id }, { $set: { totpEnabled: true, totpSecretEnc: "v1:seeded-secret", recoveryCodeHashes: ["rc"] } });
      assert.equal((await seedSuperAdmin({ email: "new-owner@test.invalid", password: SEED_PASSWORD })).action, "exists", "the seed never replaces an existing Super Admin");

      const result = await removeSuperAdmin({ email: ADMIN.email, expectedId: first.id });
      assert.equal(result.kind, "current");
      assert.equal(result.twoFactorWasOn, true);
      assert.equal(result.sessionsEnded, 1);
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 401, "signed out at once");
      assert.equal((await login(ADMIN.email, SEED_PASSWORD)).status, 401);
      assert.deepEqual(await superAdminRecords(), []);
      assert.equal((await checkSuperAdmin({ log: quietLog })).superAdmin, false);

      const fresh = await seedSuperAdmin({ email: "new-owner@test.invalid", name: "New Owner", password: SEED_PASSWORD });
      assert.equal(fresh.action, "created");
      assert.notEqual(fresh.id, first.id);
      const u = await AdminUser.findById(fresh.id).select("+totpSecretEnc").lean();
      assert.equal(u.totpEnabled, false);
      assert.ok(!u.totpSecretEnc);
    });
  });

  test("refuses anything that isn't a Super Admin record, and a record that changed since it was listed: nothing changed", async () => {
    await withScratchAccounts(async () => {
      const oldId = await insertOldSuperAdmin();
      await AdminUser.create({ name: "Mia Manager", email: "mia@test.invalid", role: "manager", status: "active", authVersion: 2, passwordHash: await hashPassword("Manager-Own-Pass-551") });
      await AdminUser.collection.insertOne({ name: "Old HR", email: "old-hr@test.invalid", passwordHash: "x", role: "hr_admin", active: true });
      const before = JSON.stringify(await AdminUser.collection.find({}).sort({ _id: 1 }).toArray());
      const audits = await AuditLog.countDocuments({});
      for (const input of [{ email: "mia@test.invalid" }, { email: "old-hr@test.invalid" }, { email: "nobody@test.invalid" }, { email: "" }, {}, { email: OLD, expectedId: new mongoose.Types.ObjectId() }]) {
        await assert.rejects(removeSuperAdmin(input), (err) => err instanceof RemovalError && /Nothing was changed/.test(err.message));
      }
      assert.equal(JSON.stringify(await AdminUser.collection.find({}).sort({ _id: 1 }).toArray()), before);
      assert.equal(await AuditLog.countDocuments({}), audits);
      assert.ok(await AdminUser.exists({ _id: oldId }));
    });
  });

  test("the command runs only in an interactive terminal and prints no connection string", async () => {
    const { spawnSync } = await import("node:child_process");
    const script = fileURLToPath(new URL("../scripts/remove-old-super-admin.js", import.meta.url));
    const run = (env) => spawnSync(process.execPath, [script, "--email", ADMIN.email], { env: { ...process.env, ...env }, input: `x\n${ADMIN.email}\nyes\n`, encoding: "utf8" });
    const res = run({ MONGO_URI: t.mongoUri });
    assert.equal(res.status, 1);
    assert.match(res.stderr, /interactive terminal/);
    assert.ok(!(res.stdout + res.stderr).includes(t.mongoUri));
    const noUri = run({ MONGO_URI: "" });
    assert.equal(noUri.status, 1);
    assert.match(noUri.stderr, /MONGO_URI is not set/);
    assert.ok(await AdminUser.exists({ email: ADMIN.email }), "nothing was removed");
  });
});

// ---------------------------------------------------------------- sign-in

describe("sign-in against MongoDB", () => {
  test("wrong email and wrong password get the same generic answer and no cookie", async () => {
    for (const [email, password] of [[ADMIN.email, "Wrong-password-123"], ["nobody@test.invalid", ADMIN.password]]) {
      const res = await login(email, password);
      assert.equal(res.status, 401);
      assert.deepEqual(res.data, { ok: false, message: "Email or password is incorrect." });
      assert.equal(res.headers.get("set-cookie"), null);
    }
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { failedLoginCount: 0 } });
  });

  test("records from earlier versions (no authVersion) can't sign in, whatever their stored hash", async () => {
    const { hashPassword } = await import("../lib/passwords.js");
    await AdminUser.collection.insertOne({ name: "Legacy", email: "legacy@test.invalid", passwordHash: await hashPassword("Legacy-Pass-2025!"), role: "admin", status: "active", active: true });
    assert.equal((await login("legacy@test.invalid", "Legacy-Pass-2025!")).status, 401);
  });

  test("passwords never appear in API responses, logs, the audit log or session records", async () => {
    let bodies = "";
    const logs = await captureLogs(async () => {
      const s = await t.signIn(ADMIN.email, ADMIN.password);
      bodies += JSON.stringify(s.data);
      bodies += JSON.stringify((await t.api("GET", "/api/survey/auth/me", { token: s })).data);
      bodies += JSON.stringify((await t.api("GET", "/api/survey/admin/accounts", { token: s })).data);
      bodies += JSON.stringify((await login(ADMIN.email, "Wrong-password-456")).data);
    });
    assert.ok(!bodies.includes(ADMIN.password) && !logs.includes(ADMIN.password));
    assert.ok(!bodies.includes("passwordHash") && !bodies.includes("$2"), "no hash in responses");
    const audit = JSON.stringify(await AuditLog.find({}).lean());
    assert.ok(!audit.includes(ADMIN.password) && !audit.includes("Wrong-password-456"));
    assert.ok(!JSON.stringify(await AdminSession.find({}).lean()).includes(ADMIN.password));
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { failedLoginCount: 0 } });
  });
});

// ---------------------------------------------------------------- roles

describe("role permissions", () => {
  test("Super Admin ⊃ Admin ⊃ Manager; Manager has appointments only", () => {
    const sa = permissionsFor({ role: "super_admin" });
    const ad = permissionsFor({ role: "admin" });
    const mg = permissionsFor({ role: "manager" });
    for (const p of ["admin_users:manage", "audit:read"]) {
      assert.ok(sa.includes(p));
      assert.ok(!ad.includes(p), `admin must not have ${p}`);
    }
    for (const p of ["appointments:spam", "appointments:trash", "appointments:email", "analytics:read", "contacts:reveal", "employee_portal:manage"]) assert.ok(ad.includes(p), p);
    assert.deepEqual(mg.sort(), ["appointments:manage", "appointments:read"]);
    assert.deepEqual(permissionsFor({ role: "constructor" }), []);
    assert.deepEqual(permissionsFor({ role: "viewer" }), []);
  });
});

// ---------------------------------------------------------------- provisioning

describe("Super Admin: promote employees to Admin / Manager", () => {
  test("promoting an employee emails a temporary password; the API never returns it", async () => {
    memoryOutbox.length = 0;
    const employee = await makeEmployee({ name: "Avery Chen" });
    const res = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "manager" } });
    assert.equal(res.status, 201);
    assert.equal(res.data.account.email, employee.email);
    assert.equal(res.data.account.role, "manager");
    assert.equal(res.data.account.status, "pending");
    assert.equal(res.data.invitation.sent, true);
    const temp = tempPasswordFor(employee.email);
    assert.ok(!JSON.stringify(res.data).includes(temp), "temporary password not in the response");
    const mail = memoryOutbox.find((m) => m.to === employee.email);
    assert.match(mail.text, new RegExp(`Login email: ${employee.email.replace(".", "\\.")}`));
    assert.match(mail.text, /https:\/\/site\.test\/admin\/login/);
    assert.match(mail.text, /expires/);
    const stored = await AdminUser.findOne({ email: employee.email }).select("+passwordHash").lean();
    assert.ok(isPasswordHash(stored.passwordHash) && !stored.passwordHash.includes(temp));
    assert.equal(stored.mustChangePassword, true);
    assert.ok(stored.tempPasswordExpiresAt > new Date(Date.now() + 23 * 3600_000) && stored.tempPasswordExpiresAt <= new Date(Date.now() + 24 * 3600_000 + 5000));
    assert.equal(String(stored.employee), employee.id);
    assert.ok(!JSON.stringify(await AuditLog.find({}).lean()).includes(temp));
  });

  test("no duplicate account for the same employee or email; Super Admin email is protected", async () => {
    const employee = await makeEmployee();
    assert.equal((await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "admin" } })).status, 201);
    const again = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "manager" } });
    assert.equal(again.status, 409);
    assert.equal(await AdminUser.countDocuments({ email: employee.email }), 1);
  });

  test("a newly seeded Super Admin, as the dashboard calls it: the first POST asks for the password (403 REAUTH_REQUIRED, nothing created), the retry with the step-up token creates the account", async () => {
    const session = await t.signIn(ADMIN.email, ADMIN.password); // no autoReauth: every step explicit
    assert.equal(session.status, 200);
    const me = await t.api("GET", "/api/survey/auth/me", { token: session });
    assert.equal(me.data.user.role, "super_admin");
    assert.equal(me.data.permissions.length, 21);
    assert.ok(me.data.permissions.includes("admin_users:manage"));
    const stored = await AdminUser.findOne({ email: ADMIN.email }).lean();
    assert.equal(stored.authVersion, 2);
    assert.equal(stored.bootstrapKey, "env-super-admin", "the seeded Super Admin");

    const employee = await makeEmployee();
    const first = await t.api("POST", "/api/survey/admin/accounts", { token: session, body: { employeeId: employee.id, role: "manager" } });
    assert.equal(first.status, 403);
    assert.equal(first.data.code, "REAUTH_REQUIRED", "the password prompt, not a permission refusal");
    assert.equal(await AdminUser.countDocuments({ email: employee.email }), 0, "nothing created before the password is confirmed");
    const wrong = await t.api("POST", "/api/survey/auth/reauth", { token: session, body: { password: "Not-The-Password-123" } });
    assert.equal(wrong.status, 400);
    const step = await t.api("POST", "/api/survey/auth/reauth", { token: session, body: { password: ADMIN.password } });
    assert.equal(step.status, 200);
    const retry = await t.api("POST", "/api/survey/admin/accounts", { token: session, body: { employeeId: employee.id, role: "manager" }, headers: { "X-Reauth-Token": step.data.reauthToken } });
    assert.equal(retry.status, 201, JSON.stringify(retry.data));
    assert.equal(retry.data.account.role, "manager");
    const reused = await t.api("PATCH", `/api/survey/admin/accounts/${retry.data.account.id}/role`, { token: session, body: { role: "admin" }, headers: { "X-Reauth-Token": step.data.reauthToken } });
    assert.equal(reused.data.code, "REAUTH_REQUIRED", "the step-up token is single-use");
  });

  test("the previous version's Super Admin record is never repurposed as an Admin or Manager", async () => {
    const employee = await makeEmployee();
    const at = new Date("2025-03-01T12:00:00Z");
    const legacy = await AdminUser.collection.insertOne({ name: "Super Admin", email: employee.email, passwordHash: "!env-managed: ADMIN_PASS", role: "super_admin", active: true, totpEnabled: true, totpSecretEnc: "v1:x", createdAt: at, updatedAt: at });
    const before = await AdminUser.collection.findOne({ _id: legacy.insertedId });
    const res = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "admin" } });
    assert.equal(res.status, 409);
    assert.match(JSON.stringify(res.data), /never reused/);
    assert.deepEqual(await AdminUser.collection.findOne({ _id: legacy.insertedId }), before);
    assert.equal(memoryOutbox.filter((m) => m.to === employee.email).length, 0, "no invitation sent");
    await AdminUser.deleteOne({ _id: legacy.insertedId });
  });

  test("only verified company employees qualify: other domains and switched-off employees are refused", async () => {
    const outsider = await makeEmployee({ domain: "gmail.com" });
    assert.equal((await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: outsider.id, role: "admin" } })).status, 409);
    const off = await makeEmployee({ active: false });
    assert.equal((await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: off.id, role: "admin" } })).status, 409);
    assert.equal((await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: new mongoose.Types.ObjectId().toString(), role: "admin" } })).status, 404);
    assert.equal((await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: off.id, role: "super_admin" } })).status, 400, "Super Admin can't be assigned");
    assert.equal(await AdminUser.countDocuments({ email: { $in: [outsider.email, off.email] } }), 0);
  });

  test("account changes need the Super Admin's password for that action", async () => {
    const employee = await makeEmployee();
    const noStepUp = await t.signIn(ADMIN.email, ADMIN.password);
    const res = await t.api("POST", "/api/survey/admin/accounts", { token: noStepUp, body: { employeeId: employee.id, role: "admin" } });
    assert.equal(res.status, 403);
    assert.equal(res.data.code, "REAUTH_REQUIRED");
  });

  test("a failed invitation leaves the account unusable, and can be retried", async () => {
    const employee = await makeEmployee();
    setTestSendHook(() => {
      throw new Error("provider down");
    });
    const res = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "manager" } });
    assert.equal(res.status, 201);
    assert.equal(res.data.invitation.sent, false);
    assert.equal(res.data.account.invitation.status, "failed");
    const stored = await AdminUser.findOne({ email: employee.email }).select("+passwordHash").lean();
    assert.ok(!isPasswordHash(stored.passwordHash), "no usable password");
    setTestSendHook(null);
    const retry = await t.api("POST", `/api/survey/admin/accounts/${res.data.account.id}/temporary-password`, { token: superAdmin });
    assert.equal(retry.status, 200);
    assert.equal(retry.data.invitation.sent, true);
    assert.equal((await t.signIn(employee.email, tempPasswordFor(employee.email))).status, 200);
  });

  test("log-only email transport: the invitation fails safely instead of losing the password", async () => {
    const employee = await makeEmployee();
    const saved = config.adminAccounts.emailTransport;
    config.adminAccounts.emailTransport = "log";
    try {
      const res = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "manager" } });
      assert.equal(res.data.invitation.sent, false);
      assert.match(res.data.invitation.error, /log mode/);
    } finally {
      config.adminAccounts.emailTransport = saved;
    }
  });

  test("the employee list is searchable by name and company email and shows roles", async () => {
    const e = await makeEmployee({ name: "Quinn Searchable" });
    const byName = await t.api("GET", "/api/survey/admin/accounts/employees?q=quinn%20search", { token: superAdmin });
    assert.equal(byName.status, 200);
    assert.ok(byName.data.items.some((i) => i.id === e.id && i.email === e.email && i.account === null));
    const byEmail = await t.api("GET", `/api/survey/admin/accounts/employees?q=${encodeURIComponent(e.email.split("@")[0])}`, { token: superAdmin });
    assert.ok(byEmail.data.items.some((i) => i.id === e.id));
  });
});

// ---------------------------------------------------------------- first login

describe("first sign-in with a temporary password", () => {
  test("the session can only change the password; everything else is refused until then", async () => {
    const employee = await makeEmployee();
    await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "admin" } });
    const temp = tempPasswordFor(employee.email);
    const s = await t.signIn(employee.email, temp);
    assert.equal(s.status, 200);
    assert.equal(s.data.user.mustChangePassword, true);
    assert.equal(s.data.passwordChangeRequired, true);
    for (const path of ["/api/survey/admin/appointments", "/api/survey/admin/overview"]) {
      const r = await t.api("GET", path, { token: s });
      assert.equal(r.status, 403, path);
      assert.equal(r.data.code, "PASSWORD_CHANGE_REQUIRED");
    }
    assert.equal((await t.api("POST", "/api/survey/auth/reauth", { token: s, body: { password: temp } })).data.code, "PASSWORD_CHANGE_REQUIRED");
    assert.equal((await t.api("POST", "/api/survey/auth/2fa/setup", { token: s, body: { password: temp } })).data.code, "PASSWORD_CHANGE_REQUIRED");

    const weak = await t.api("POST", "/api/survey/auth/change-password", { token: s, body: { currentPassword: temp, newPassword: "password1234", confirmPassword: "password1234" } });
    assert.equal(weak.status, 400);
    assert.ok(weak.data.errors.newPassword);
    const mismatch = await t.api("POST", "/api/survey/auth/change-password", { token: s, body: { currentPassword: temp, newPassword: STRONG, confirmPassword: `${STRONG}x` } });
    assert.equal(mismatch.status, 400);
    assert.ok(mismatch.data.errors.confirmPassword);

    const ok = await t.api("POST", "/api/survey/auth/change-password", { token: s, body: { currentPassword: temp, newPassword: STRONG, confirmPassword: STRONG } });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.user.status, "active");
    assert.equal(ok.data.user.mustChangePassword, false);
    assert.ok(ok.headers.get("set-cookie"), "a new session cookie");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401, "the temporary-password session ended");
    assert.equal((await login(employee.email, temp)).status, 401, "the temporary password no longer works");
    const fresh = await t.signIn(employee.email, STRONG);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: fresh })).status, 200);
  });

  test("a temporary password expires after 24 hours; a new one can be sent", async () => {
    const employee = await makeEmployee();
    const created = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "manager" } });
    const temp = tempPasswordFor(employee.email);
    await AdminUser.updateOne({ email: employee.email }, { $set: { tempPasswordExpiresAt: new Date(Date.now() - 1000) } });
    const res = await login(employee.email, temp);
    assert.equal(res.status, 401);
    assert.equal(res.data.code, "TEMP_PASSWORD_EXPIRED");
    const list = await t.api("GET", "/api/survey/admin/accounts", { token: superAdmin });
    assert.equal(list.data.items.find((a) => a.id === created.data.account.id).tempPasswordExpired, true);
    const resend = await t.api("POST", `/api/survey/admin/accounts/${created.data.account.id}/temporary-password`, { token: superAdmin });
    assert.equal(resend.data.invitation.sent, true);
    const fresh = tempPasswordFor(employee.email);
    assert.notEqual(fresh, temp);
    assert.equal((await login(employee.email, temp)).status, 401);
    assert.equal((await login(employee.email, fresh)).status, 200);
  });

  test("a session that is not changed in time ends when the temporary password expires", async () => {
    const employee = await makeEmployee();
    await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "manager" } });
    const s = await t.signIn(employee.email, tempPasswordFor(employee.email));
    await AdminUser.updateOne({ email: employee.email }, { $set: { tempPasswordExpiresAt: new Date(Date.now() - 1000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401);
  });
});

// ---------------------------------------------------------------- change password

describe("change your own password", () => {
  test("needs the current password, rejects reuse, and ends other sessions", async () => {
    const { employee, session } = await provision("admin");
    const other = await t.signIn(employee.email, STRONG);
    const wrong = await t.api("POST", "/api/survey/auth/change-password", { token: session, body: { currentPassword: "Not-the-password-1", newPassword: "Quiet-Meadow-Falcon-77", confirmPassword: "Quiet-Meadow-Falcon-77" } });
    assert.equal(wrong.status, 400);
    assert.ok(wrong.data.errors.currentPassword);
    const reuse = await t.api("POST", "/api/survey/auth/change-password", { token: session, body: { currentPassword: STRONG, newPassword: STRONG, confirmPassword: STRONG } });
    assert.equal(reuse.status, 400);
    assert.match(reuse.data.errors.newPassword, /current password/);
    const ok = await t.api("POST", "/api/survey/auth/change-password", { token: session, body: { currentPassword: STRONG, newPassword: "Quiet-Meadow-Falcon-77", confirmPassword: "Quiet-Meadow-Falcon-77" } });
    assert.equal(ok.status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: other })).status, 401, "other sessions ended");
    assert.equal((await login(employee.email, STRONG)).status, 401);
    assert.equal((await login(employee.email, "Quiet-Meadow-Falcon-77")).status, 200);
    assert.ok(await AuditLog.exists({ action: "auth.password_changed", actorEmail: employee.email }));
  });

  test("the Super Admin can change their own password; the old one then stops working", async () => {
    const original = (await AdminUser.findOne({ email: ADMIN.email }).select("+passwordHash").lean()).passwordHash;
    const s = await t.signIn(ADMIN.email, ADMIN.password);
    const next = "Steady-Compass-Orchard-91";
    const res = await t.api("POST", "/api/survey/auth/change-password", { token: s, body: { currentPassword: ADMIN.password, newPassword: next, confirmPassword: next } });
    assert.equal(res.status, 200);
    assert.equal((await login(ADMIN.email, ADMIN.password)).status, 401);
    assert.equal((await seedSuperAdmin({ email: ADMIN.email, password: SEED_PASSWORD })).action, "exists", "re-running the seed doesn't restore anything");
    assert.equal((await checkSuperAdmin({ log: quietLog })).problem, null);
    assert.equal((await login(ADMIN.email, next)).status, 200);
    // Back to the original for the other tests.
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { passwordHash: original } });
    superAdmin = await t.signIn(ADMIN.email, ADMIN.password, { autoReauth: true });
  });

  test("password policy", () => {
    assert.ok(passwordPolicyErrors("short1A!"));
    assert.ok(passwordPolicyErrors("alllowercaseletters"));
    assert.ok(passwordPolicyErrors("MyPassword-2026x"), "common word");
    assert.ok(passwordPolicyErrors("jordan.rivera-Pass9", { email: "jordan.rivera@x.test" }), "contains the email");
    assert.ok(passwordPolicyErrors("Aaaaaa-1234567"), "repeated characters");
    assert.equal(passwordPolicyErrors(STRONG), null);
    for (let i = 0; i < 50; i += 1) assert.equal(passwordPolicyErrors(generateTemporaryPassword()), null);
  });
});

// ---------------------------------------------------------------- role management

describe("role changes, disabling and protection of Super Admin accounts", () => {
  test("Admin ⇄ Manager takes effect at once and ends the account's sessions", async () => {
    const { account, session, employee } = await provision("admin");
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: session })).status, 200);
    const res = await t.api("PATCH", `/api/survey/admin/accounts/${account.id}/role`, { token: superAdmin, body: { role: "manager" } });
    assert.equal(res.status, 200);
    assert.equal(res.data.account.role, "manager");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 401);
    const s = await t.signIn(employee.email, STRONG);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: s })).status, 403);
    assert.ok(await AuditLog.exists({ action: "admin_user.role_changed", targetId: account.id, "details.from": "admin", "details.to": "manager" }));
  });

  test("disabled accounts are signed out and can't sign in; reactivation restores access", async () => {
    const { account, session, employee } = await provision("manager");
    assert.equal((await t.api("POST", `/api/survey/admin/accounts/${account.id}/disable`, { token: superAdmin })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 401);
    const res = await login(employee.email, STRONG);
    assert.equal(res.status, 403);
    assert.equal(res.data.code, "ACCOUNT_DISABLED");
    assert.equal((await t.api("POST", `/api/survey/admin/accounts/${account.id}/enable`, { token: superAdmin })).data.account.status, "active");
    assert.equal((await login(employee.email, STRONG)).status, 200);
  });

  test("switching the employee off in the employee portal also ends their admin access", async () => {
    const { session, employee } = await provision("manager");
    await EmployeeAccount.updateOne({ _id: employee.id }, { $set: { active: false } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 401);
    assert.equal((await login(employee.email, STRONG)).data.code, "ACCOUNT_DISABLED");
    await EmployeeAccount.updateOne({ _id: employee.id }, { $set: { active: true } });
  });

  test("switching the employee off revokes their admin sessions: restoring them doesn't revive an old session", async () => {
    const { session, employee } = await provision("manager");
    const path = `/api/survey/admin/employee-portal/employees/${employee.id}`;
    assert.equal((await t.api("PATCH", path, { token: superAdmin, body: { active: false } })).status, 200);
    assert.equal((await t.api("PATCH", path, { token: superAdmin, body: { active: true } })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 401);
    assert.equal((await login(employee.email, STRONG)).status, 200);
  });

  test("Super Admin accounts (and your own) can't be changed: the last Super Admin is never removed", async () => {
    const me = await AdminUser.findOne({ email: ADMIN.email }).lean();
    for (const [method, path, body] of [
      ["POST", `/accounts/${me._id}/disable`],
      ["PATCH", `/accounts/${me._id}/role`, { role: "manager" }],
      ["POST", `/accounts/${me._id}/temporary-password`],
    ]) {
      const res = await t.api(method, `/api/survey/admin${path}`, { token: superAdmin, body });
      assert.equal(res.status, 403, path);
    }
    const u = await AdminUser.findById(me._id).lean();
    assert.equal(u.status, "active");
    assert.equal(u.role, "super_admin");
  });

  test("a Super Admin can reset an Admin's password (new temporary password by email)", async () => {
    const { account, session, employee } = await provision("admin");
    const res = await t.api("POST", `/api/survey/admin/accounts/${account.id}/temporary-password`, { token: superAdmin });
    assert.equal(res.data.invitation.sent, true);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 401, "sessions end");
    assert.equal((await login(employee.email, STRONG)).status, 401, "old password no longer works");
    const s = await t.signIn(employee.email, tempPasswordFor(employee.email));
    assert.equal(s.data.user.mustChangePassword, true);
    assert.ok(await AuditLog.exists({ action: "admin_user.password_reset", targetId: account.id }));
  });
});

// ---------------------------------------------------------------- what Admins and Managers can reach

describe("backend enforcement for Admin and Manager", () => {
  let admin;
  let manager;
  let active;
  let spam;
  let trashed;

  before(async () => {
    admin = (await provision("admin")).session;
    manager = (await provision("manager")).session;
    const base = { name: "Casey Client", email: "casey@example.com", phone: "4105550101", service: "OMHC", date: "2027-01-10", time: "10:00 AM", message: "Hello" };
    active = await Appointment.create({ ...base, status: "new" });
    spam = await Appointment.create({ ...base, name: "Spammy", spam: { status: "spam", source: "auto", score: 9, reasons: [] } });
    trashed = await Appointment.create({ ...base, name: "Trashed", deletedAt: new Date(), purgeAt: new Date(Date.now() + 86_400_000) });
  });

  test("Admin: the business panel, but no account management or audit log", async () => {
    for (const path of ["/overview", "/appointments", "/appointments?view=spam", "/appointments?view=trash", "/system", "/employee-portal/overview"]) {
      assert.equal((await t.api("GET", `/api/survey/admin${path}`, { token: admin })).status, 200, path);
    }
    for (const [method, path] of [["GET", "/accounts"], ["GET", "/accounts/employees"], ["GET", "/audit"], ["POST", "/accounts"], ["PATCH", `/accounts/${new mongoose.Types.ObjectId()}/role`], ["POST", `/accounts/${new mongoose.Types.ObjectId()}/disable`], ["POST", `/accounts/${new mongoose.Types.ObjectId()}/temporary-password`]]) {
      assert.equal((await t.api(method, `/api/survey/admin${path}`, { token: admin, body: method === "GET" ? undefined : { role: "admin" } })).status, 403, `${method} ${path}`);
    }
    assert.equal((await t.api("POST", `/api/survey/admin/appointments/${active._id}/spam`, { token: admin, body: {} })).status, 200);
    assert.equal((await t.api("POST", `/api/survey/admin/appointments/${active._id}/not-spam`, { token: admin })).status, 200);
  });

  test("Manager: appointments (with customer details) and status changes only", async () => {
    const me = await t.api("GET", "/api/survey/auth/me", { token: manager });
    assert.deepEqual(me.data.permissions.sort(), ["appointments:manage", "appointments:read"]);
    const list = await t.api("GET", "/api/survey/admin/appointments", { token: manager });
    assert.equal(list.status, 200);
    assert.equal(list.data.counts.spam, undefined);
    assert.equal(list.data.counts.trash, undefined);
    const detail = await t.api("GET", `/api/survey/admin/appointments/${active._id}`, { token: manager });
    assert.equal(detail.status, 200);
    assert.equal(detail.data.appointment.email, "casey@example.com", "full customer details for handling");
    assert.ok(detail.data.appointment.preferredDate && detail.data.appointment.submittedAt && detail.data.appointment.confirmationEmail);
    assert.equal((await t.api("PATCH", `/api/survey/admin/appointments/${active._id}/status`, { token: manager, body: { status: "contacted" } })).status, 200);
  });

  test("Manager: every other endpoint is refused, whatever URL is called", async () => {
    const id = active._id;
    const refused = [
      ["GET", "/appointments?view=spam"], ["GET", "/appointments?view=trash"],
      ["POST", `/appointments/${id}/spam`], ["POST", `/appointments/${spam._id}/not-spam`],
      ["DELETE", `/appointments/${id}`], ["POST", `/appointments/${trashed._id}/restore`], ["DELETE", `/appointments/${trashed._id}/permanent`],
      ["POST", `/appointments/${id}/confirmation-email`],
      ["GET", "/overview"], ["GET", "/system"], ["GET", "/audit"], ["GET", "/management"], ["GET", "/responses?type=client"],
      ["GET", "/recipients?audience=client"], ["GET", "/campaigns"], ["GET", "/questions?type=client"],
      ["GET", "/employee-portal/overview"], ["GET", "/employee-portal/employees"],
      ["GET", "/accounts"], ["GET", "/accounts/employees"], ["POST", "/accounts"],
    ];
    for (const [method, path] of refused) {
      const res = await t.api(method, `/api/survey/admin${path}`, { token: manager, body: method === "GET" ? undefined : {} });
      assert.equal(res.status, 403, `${method} ${path} returned ${res.status}`);
    }
    // Spam and Trash items don't exist for a Manager, even by id.
    for (const doc of [spam, trashed]) {
      assert.equal((await t.api("GET", `/api/survey/admin/appointments/${doc._id}`, { token: manager })).status, 404);
      assert.equal((await t.api("PATCH", `/api/survey/admin/appointments/${doc._id}/status`, { token: manager, body: { status: "contacted" } })).status, 404);
    }
    assert.ok(await Appointment.exists({ _id: trashed._id }), "nothing was deleted");
  });

  test("an Admin can't disable an admin account indirectly by switching the employee off", async () => {
    const target = await AdminUser.findOne({ role: "manager", authVersion: 2, status: "active", employee: { $exists: true } }).lean();
    const res = await t.api("PATCH", `/api/survey/admin/employee-portal/employees/${target.employee}`, { token: admin, body: { active: false } });
    assert.equal(res.status, 403);
    assert.equal((await EmployeeAccount.findById(target.employee).lean()).active, true);
    // An employee without an admin account can still be switched off by an Admin.
    const plain = await makeEmployee();
    assert.equal((await t.api("PATCH", `/api/survey/admin/employee-portal/employees/${plain.id}`, { token: admin, body: { active: false } })).status, 200);
  });

  test("an Admin can't change another admin's password or role through any account endpoint", async () => {
    const target = await AdminUser.findOne({ role: "manager", authVersion: 2 }).lean();
    const before = await AdminUser.findById(target._id).select("+passwordHash").lean();
    assert.equal((await t.api("POST", `/api/survey/admin/accounts/${target._id}/temporary-password`, { token: admin })).status, 403);
    assert.equal((await t.api("PATCH", `/api/survey/admin/accounts/${target._id}/role`, { token: admin, body: { role: "admin" } })).status, 403);
    const after = await AdminUser.findById(target._id).select("+passwordHash").lean();
    assert.equal(after.passwordHash, before.passwordHash);
    assert.equal(after.role, before.role);
  });
});

// ---------------------------------------------------------------- website tool vs Admin Panel

describe("website content tool and Admin Panel credentials are independent", () => {
  const SITE = () => ({ "x-admin-user": WEBSITE_TOOL.user, "x-admin-pass": WEBSITE_TOOL.pass });

  test("the website tool still works with its own ADMIN_USER / ADMIN_PASS", async () => {
    assert.equal((await t.api("GET", "/api/contact", { headers: SITE() })).status, 200);
    assert.equal((await t.api("GET", "/api/dashboard/summary", { headers: SITE() })).status, 200);
    assert.equal((await t.api("GET", "/api/contact", { headers: { "x-admin-user": WEBSITE_TOOL.user, "x-admin-pass": "wrong" } })).status, 403);
  });

  test("website tool credentials open no Admin Panel API, in headers, body, Basic auth or at sign-in", async () => {
    const basic = `Basic ${Buffer.from(`${WEBSITE_TOOL.user}:${WEBSITE_TOOL.pass}`).toString("base64")}`;
    for (const [method, path, body] of [
      ["GET", "/api/survey/auth/me"],
      ["GET", "/api/survey/admin/overview"],
      ["GET", "/api/survey/admin/appointments"],
      ["GET", "/api/survey/admin/accounts"],
      ["POST", "/api/survey/admin/accounts", { username: WEBSITE_TOOL.user, password: WEBSITE_TOOL.pass, employeeId: "0".repeat(24), role: "admin" }],
    ]) {
      const res = await t.api(method, path, { body, headers: { ...SITE(), Authorization: basic } });
      assert.equal(res.status, 401, `${method} ${path}`);
      assert.equal(res.headers.get("set-cookie"), null);
    }
    for (const email of [ADMIN.email, WEBSITE_TOOL.user]) {
      const res = await login(email, WEBSITE_TOOL.pass);
      assert.ok([400, 401].includes(res.status), email);
      assert.equal(res.headers.get("set-cookie"), null);
    }
  });

  test("Admin Panel credentials don't open the website tool either", async () => {
    assert.equal((await t.api("GET", "/api/contact", { headers: { "x-admin-user": ADMIN.email, "x-admin-pass": ADMIN.password } })).status, 403);
    assert.equal((await t.api("GET", "/api/contact", { token: superAdmin })).status, 401);
  });

  test("a Super Admin can't make their password ADMIN_PASS by password change or reset link; others get no hint about it", async () => {
    const saved = process.env.ADMIN_PASS;
    process.env.ADMIN_PASS = STRONG_SITE_PASS;
    try {
      const s = await t.signIn(ADMIN.email, ADMIN.password);
      const res = await t.api("POST", "/api/survey/auth/change-password", { token: s, body: { currentPassword: ADMIN.password, newPassword: STRONG_SITE_PASS, confirmPassword: STRONG_SITE_PASS } });
      assert.equal(res.status, 400);
      assert.match(res.data.errors.newPassword, /ADMIN_PASS/);
      // A Manager choosing the same string isn't told it's the website tool's password.
      const { employee, session } = await provision("manager");
      const mg = await t.api("POST", "/api/survey/auth/change-password", { token: session, body: { currentPassword: STRONG, newPassword: STRONG_SITE_PASS, confirmPassword: STRONG_SITE_PASS } });
      assert.equal(mg.status, 200);
      assert.equal((await login(employee.email, STRONG_SITE_PASS)).status, 200);
    } finally {
      process.env.ADMIN_PASS = saved;
    }
    superAdmin = await t.signIn(ADMIN.email, ADMIN.password, { autoReauth: true });
  });
});

// ---------------------------------------------------------------- sign-in throttling

describe("sign-in throttling: per IP + account, per account, per IP", () => {
  const OFFICE = "203.0.113.50";
  const from = (ip) => ({ "X-Forwarded-For": ip });
  const loginFrom = (ip, email, password) => t.api("POST", "/api/survey/auth/login", { headers: from(ip), body: { email, password } });
  const PW = "Cobalt-Window-Garden-35";
  const saved = { ip: config.loginThrottle.ipLimit };

  // Active Manager accounts created directly (sign-in is what's under test here).
  async function colleagues(n, tag) {
    const { hashPassword } = await import("../lib/passwords.js");
    const passwordHash = await hashPassword(PW);
    const docs = Array.from({ length: n }, (_, i) => ({ name: `Colleague ${tag}${i}`, email: `colleague-${tag}${i}@${COMPANY_DOMAIN}`, role: "manager", status: "active", active: true, authVersion: 2, passwordHash, activatedAt: new Date() }));
    await AdminUser.insertMany(docs);
    return docs.map((d) => d.email);
  }

  before(() => {
    config.loginThrottle.ipLimit = 50; // the production default (tests otherwise raise it)
  });
  after(async () => {
    config.loginThrottle.ipLimit = saved.ip;
    await AdminLoginThrottle.deleteMany({});
  });
  beforeEach(() => AdminLoginThrottle.deleteMany({}));

  test("many colleagues behind one office IP, each mistyping their password, can all still sign in", async () => {
    const emails = await colleagues(15, "office");
    for (const email of emails) {
      for (let i = 0; i < 2; i += 1) assert.equal((await loginFrom(OFFICE, email, "Not-My-Password-1")).status, 401);
      const ok = await loginFrom(OFFICE, email, PW);
      assert.equal(ok.status, 200, `${email}: ${JSON.stringify(ok.data)}`);
    }
    // 30 failed sign-ins from one IP in a few seconds: the old per-IP limit (10) would have blocked everyone.
  });

  test("one colleague's repeated typos block only that colleague, and only on that network", async () => {
    const [unlucky, other] = await colleagues(2, "typo");
    for (let i = 0; i < 5; i += 1) await loginFrom(OFFICE, unlucky, "Not-My-Password-1");
    assert.equal((await loginFrom(OFFICE, unlucky, PW)).status, 429);
    assert.equal((await loginFrom(OFFICE, other, PW)).status, 200, "colleague on the same IP unaffected");
    assert.equal((await loginFrom("198.51.100.9", unlucky, PW)).status, 200, "same person from another network");
  });

  test("an attacker hammering one account from one IP is blocked with growing lock times; the real user is unaffected and keeps their sessions", async () => {
    const [victim] = await colleagues(1, "victim");
    const session = await t.signIn(victim, PW);
    const ATTACKER = "198.51.100.200";
    const lockMinutes = async () => {
      const keyDocs = await AdminLoginThrottle.find({ lockedUntil: { $gt: new Date() }, key: /^p:/ }).lean();
      assert.equal(keyDocs.length, 1);
      return Math.round((keyDocs[0].lockedUntil - Date.now()) / 60_000);
    };
    const expireLocks = () => AdminLoginThrottle.updateMany({}, { $set: { lockedUntil: new Date(Date.now() - 1000) } });
    const minutes = [];
    for (let round = 0; round < 3; round += 1) {
      for (let i = 0; i < 5; i += 1) assert.equal((await loginFrom(ATTACKER, victim, `Guess-${round}-${i}-Password!`)).status, 401);
      const blocked = await loginFrom(ATTACKER, victim, PW);
      assert.equal(blocked.status, 429, "blocked even with the right password");
      assert.deepEqual(blocked.data, { ok: false, code: "SIGN_IN_THROTTLED", message: blocked.data.message });
      minutes.push(await lockMinutes());
      await expireLocks();
    }
    assert.deepEqual(minutes, [1, 2, 4], "each lock lasts twice as long");
    // The real user: still signed in, and can sign in from their own network.
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session })).status, 200);
    assert.equal((await loginFrom(OFFICE, victim, PW)).status, 200);
  });

  test("an account guessed from many IPs is locked everywhere; a password reset lifts it", async () => {
    const [target] = await colleagues(1, "spread");
    for (let i = 0; i < 20; i += 1) assert.equal((await loginFrom(`192.0.2.${i + 1}`, target, "Wrong-Guess-Password-1")).status, 401);
    const fromHome = await loginFrom("198.51.100.77", target, PW);
    assert.equal(fromHome.status, 429, "account-wide lock");
    assert.ok(Number(fromHome.headers.get("retry-after")) >= 4 * 60);
    assert.ok(await AuditLog.exists({ action: "auth.login_throttle_started", "details.scopes": "account" }));
    // Forgot password → reset link → the lock is gone.
    await t.api("POST", "/api/survey/auth/forgot-password", { body: { email: target } });
    await waitForResetJobs();
    const mail = [...memoryOutbox].reverse().find((m) => m.to === target && /Reset your/.test(m.subject));
    const token = mail.text.match(/#token=([A-Za-z0-9_-]+)/)[1];
    const next = "Velvet-Harbor-Prism-48";
    assert.equal((await t.api("POST", "/api/survey/auth/reset-password", { body: { token, newPassword: next, confirmPassword: next } })).status, 200);
    assert.equal((await loginFrom("198.51.100.77", target, next)).status, 200);
  });

  test("a Super Admin's new temporary password also lifts an account lock", async () => {
    const { employee, account } = await provision("manager");
    for (let i = 0; i < 20; i += 1) await loginFrom(`192.0.2.${100 + i}`, employee.email, "Wrong-Guess-Password-1");
    assert.equal((await loginFrom(OFFICE, employee.email, STRONG)).status, 429);
    assert.equal((await t.api("POST", `/api/survey/admin/accounts/${account.id}/temporary-password`, { token: superAdmin })).status, 200);
    assert.equal((await loginFrom(OFFICE, employee.email, tempPasswordFor(employee.email))).status, 200);
  });

  test("unknown emails are throttled exactly like real ones: same statuses, same bodies", async () => {
    const [real] = await colleagues(1, "real");
    const run = async (email, ip) => {
      const out = [];
      for (let i = 0; i < 6; i += 1) {
        const res = await loginFrom(ip, email, "Wrong-Guess-Password-1");
        out.push([res.status, JSON.stringify(res.data)]);
      }
      return out;
    };
    assert.deepEqual(await run("nobody-at-all@dove-staff.test", "198.51.100.31"), await run(real, "198.51.100.32"));
  });

  test("password spraying from one IP is stopped by the per-IP limit; other networks are unaffected", async () => {
    const emails = await colleagues(1, "spray");
    const SPRAYER = "198.51.100.150";
    for (let i = 0; i < 50; i += 1) await loginFrom(SPRAYER, `user${i}@dove-staff.test`, "Summer2026!Password");
    assert.equal((await loginFrom(SPRAYER, emails[0], PW)).status, 429);
    assert.equal((await loginFrom("198.51.100.151", emails[0], PW)).status, 200);
  });

  test("throttle records hold no email or IP address", async () => {
    await loginFrom(OFFICE, "someone.private@dove-staff.test", "Wrong-Guess-Password-1");
    const raw = JSON.stringify(await AdminLoginThrottle.find({}).lean());
    assert.ok(!raw.includes("someone.private") && !raw.includes(OFFICE));
  });
});

// ---------------------------------------------------------------- email delivery readiness

describe("Admin Panel email readiness", () => {
  const saved = {};
  before(() => Object.assign(saved, { transport: config.adminAccounts.emailTransport, from: config.adminAccounts.emailFrom, key: config.resendApiKey, envFrom: process.env.EMAIL_FROM }));
  after(() => {
    config.adminAccounts.emailTransport = saved.transport;
    config.adminAccounts.emailFrom = saved.from;
    config.resendApiKey = saved.key;
    if (saved.envFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = saved.envFrom;
  });

  test("reports log mode, a missing Resend key and Resend's test sender, naming settings only", () => {
    config.adminAccounts.emailTransport = "log";
    assert.match(adminEmailReadiness().problems.join(" "), /log mode/);
    config.adminAccounts.emailTransport = "resend";
    config.resendApiKey = "";
    delete process.env.EMAIL_FROM;
    config.adminAccounts.emailFrom = "onboarding@resend.dev";
    const r = adminEmailReadiness();
    assert.equal(r.ready, false);
    assert.match(r.problems.join(" "), /RESEND_API_KEY is not set/);
    assert.match(r.problems.join(" "), /EMAIL_FROM is not set/);
    config.resendApiKey = "re_test_value_not_real";
    process.env.EMAIL_FROM = "Dove Health <admin@dovehealthservices.com>";
    config.adminAccounts.emailFrom = process.env.EMAIL_FROM;
    assert.deepEqual(adminEmailReadiness(), { transport: "resend", ready: true, problems: [] });
    assert.ok(!JSON.stringify(adminEmailReadiness()).includes("re_test_value_not_real"));
  });

  test("the Super Admin sees it in Admin & Managers", async () => {
    config.adminAccounts.emailTransport = "log";
    const res = await t.api("GET", "/api/survey/admin/accounts", { token: superAdmin });
    assert.equal(res.data.emailDelivery.ready, false);
    config.adminAccounts.emailTransport = saved.transport;
    assert.equal((await t.api("GET", "/api/survey/admin/accounts", { token: superAdmin })).data.emailDelivery.ready, true);
  });

  test("a malformed RESEND_API_KEY (quotes, spaces, line break, not re_…) is reported without its value", () => {
    config.adminAccounts.emailTransport = "resend";
    process.env.EMAIL_FROM = "Dove Health <admin@dovehealthservices.com>";
    config.adminAccounts.emailFrom = process.env.EMAIL_FROM;
    for (const key of ['"re_secretvalue123"', " re_secretvalue123", "re_secretvalue123\n", "secretvalue123"]) {
      config.resendApiKey = key;
      const r = adminEmailReadiness();
      assert.equal(r.ready, false, JSON.stringify(key));
      assert.match(r.problems.join(" "), /doesn't look like a Resend API key/);
      assert.ok(!JSON.stringify(r).includes("secretvalue123"));
    }
    config.resendApiKey = "re_secretvalue123";
    assert.equal(adminEmailReadiness().ready, true);
    config.resendApiKey = saved.key;
    config.adminAccounts.emailTransport = saved.transport;
  });

  test("Resend rejecting the API key: the invitation fails safely with a clear message, the Super Admin is told, and resending works once the key is replaced", async () => {
    const realFetch = globalThis.fetch;
    const sent = [];
    let keyValid = false;
    // Resend's real answer for an unknown key; everything else goes to the real network stack (the test server).
    globalThis.fetch = async (url, init) => {
      if (!String(url).startsWith("https://api.resend.com")) return realFetch(url, init);
      if (!keyValid) return new Response(JSON.stringify({ statusCode: 400, name: "validation_error", message: "API key is invalid" }), { status: 400, headers: { "content-type": "application/json" } });
      sent.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ id: `email_${sent.length}` }), { status: 200, headers: { "content-type": "application/json" } });
    };
    const FAKE_KEY = "re_fake_key_for_tests_0001";
    try {
      config.adminAccounts.emailTransport = "resend";
      config.resendApiKey = FAKE_KEY;
      process.env.EMAIL_FROM = "Dove Health <admin@dovehealthservices.com>";
      config.adminAccounts.emailFrom = process.env.EMAIL_FROM;
      const employee = await makeEmployee();
      const res = await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: employee.id, role: "admin" } });
      assert.equal(res.status, 201, "the account is created; only its email failed");
      assert.equal(res.data.invitation.sent, false);
      assert.match(res.data.invitation.error, /Resend rejected the API key \(RESEND_API_KEY is invalid, revoked or has no sending access\).*validation_error: API key is invalid/);
      assert.ok(!JSON.stringify(res.data).includes(FAKE_KEY));
      const stored = await AdminUser.findOne({ email: employee.email }).select("+passwordHash").lean();
      assert.equal(stored.invitation.status, "failed");
      assert.equal(isPasswordHash(stored.passwordHash), false, "no usable password until the email goes out");
      assert.ok(await AuditLog.exists({ action: "admin_user.invitation_failed", targetId: String(stored._id) }));

      const list = await t.api("GET", "/api/survey/admin/accounts", { token: superAdmin });
      assert.equal(list.data.emailDelivery.ready, false);
      assert.match(list.data.emailDelivery.problems.join(" "), /Resend rejected RESEND_API_KEY.*replace RESEND_API_KEY/);
      assert.ok(!JSON.stringify(list.data).includes(FAKE_KEY));

      keyValid = true; // the key was replaced
      const again = await t.api("POST", `/api/survey/admin/accounts/${stored._id}/temporary-password`, { token: superAdmin });
      assert.equal(again.status, 200, JSON.stringify(again.data));
      assert.equal(again.data.invitation.sent, true);
      assert.equal(sent.length, 1);
      assert.deepEqual(sent[0].to, [employee.email]);
      assert.equal(sent[0].from, process.env.EMAIL_FROM);
      const temp = sent[0].text.match(/Temporary password: (\S+)/)[1];
      const first = await login(employee.email, temp);
      assert.equal(first.status, 200);
      assert.equal(first.data.user.mustChangePassword, true);
      assert.equal((await t.api("GET", "/api/survey/admin/accounts", { token: superAdmin })).data.emailDelivery.ready, true, "the warning clears once an email goes through");
    } finally {
      globalThis.fetch = realFetch;
      config.adminAccounts.emailTransport = saved.transport;
      config.adminAccounts.emailFrom = saved.from;
      config.resendApiKey = saved.key;
    }
  });

  test("a failed reset email leaves the password working and is recorded for the Super Admin", async () => {
    const { employee } = await provision("manager");
    setTestSendHook(() => {
      throw new Error("simulated provider outage");
    });
    await t.api("POST", "/api/survey/auth/forgot-password", { body: { email: employee.email } });
    await waitForResetJobs();
    setTestSendHook(null);
    assert.equal(await AdminPasswordReset.countDocuments({ usedAt: null, expiresAt: { $gt: new Date() } }), 0, "no live link left behind");
    assert.equal((await login(employee.email, STRONG)).status, 200);
    const audit = await t.api("GET", "/api/survey/admin/audit?action=auth.password_reset_requested", { token: superAdmin });
    assert.ok(JSON.stringify(audit.data).includes("email_failed"));
  });
});

describe("break-glass CLI", () => {
  test("survey:reset-admin-password sets a temporary password that must be changed", async () => {
    const original = (await AdminUser.findOne({ email: ADMIN.email }).select("+passwordHash").lean()).passwordHash;
    const pw = "Recovery-Lighthouse-58";
    const result = await resetAdminPassword(ADMIN.email, pw);
    assert.equal(result.role, "super_admin");
    const s = await t.signIn(ADMIN.email, pw);
    assert.equal(s.status, 200);
    assert.equal(s.data.user.mustChangePassword, true);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: s })).data.code, "PASSWORD_CHANGE_REQUIRED");
    const changed = await t.api("POST", "/api/survey/auth/change-password", { token: s, body: { currentPassword: pw, newPassword: STRONG, confirmPassword: STRONG } });
    assert.equal(changed.status, 200);
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { passwordHash: original } });
    assert.equal((await login(ADMIN.email, ADMIN.password)).status, 200);
    assert.ok(await AuditLog.exists({ action: "admin_user.password_reset_by_cli" }));
  });
});

// ---------------------------------------------------------------- forgot password

describe("forgot password (self-service reset link)", () => {
  // The CLI test above replaced the Super Admin's password hash, which ended that session.
  before(async () => {
    superAdmin = await t.signIn(ADMIN.email, ADMIN.password, { autoReauth: true });
  });
  const forgot = async (email) => {
    const res = await t.api("POST", "/api/survey/auth/forgot-password", { body: { email } });
    await waitForResetJobs();
    return res;
  };
  const resetMails = (email) => memoryOutbox.filter((m) => m.to === email && /Reset your Dove Health/.test(m.subject));
  const tokenFrom = (mail) => mail.text.match(/#token=([A-Za-z0-9_-]+)/)[1];
  const NEW_PW = "Silver-Canyon-Willow-63";

  test("registered and unknown emails get the identical public response; only the account gets an email", async () => {
    const { employee } = await provision("manager");
    memoryOutbox.length = 0;
    const known = await forgot(employee.email);
    const unknown = await forgot("nobody-here@dove-staff.test");
    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.deepEqual(known.data, unknown.data);
    assert.equal(resetMails(employee.email).length, 1);
    assert.equal(memoryOutbox.filter((m) => m.to === "nobody-here@dove-staff.test").length, 0);
    const mail = resetMails(employee.email)[0];
    assert.match(mail.text, /https:\/\/site\.test\/admin\/reset-password#token=/);
    assert.match(mail.text, /15 minutes/);
  });

  test("the token is stored only as a hash, is single-use, and resetting ends every session", async () => {
    const { employee, session } = await provision("admin");
    const other = await t.signIn(employee.email, STRONG);
    memoryOutbox.length = 0;
    await forgot(employee.email);
    const token = tokenFrom(resetMails(employee.email)[0]);
    const stored = JSON.stringify(await AdminPasswordReset.find({}).lean());
    assert.ok(!stored.includes(token), "plain token not stored");
    assert.ok(!JSON.stringify(await AuditLog.find({}).lean()).includes(token), "token not in audit log");
    const doc = await AdminPasswordReset.findOne({ usedAt: null }).sort({ createdAt: -1 }).lean();
    assert.ok(doc.expiresAt <= new Date(Date.now() + 15 * 60_000 + 1000) && doc.expiresAt > new Date(Date.now() + 14 * 60_000));

    assert.equal((await t.api("POST", "/api/survey/auth/reset-password/check", { body: { token } })).status, 200);
    const weak = await t.api("POST", "/api/survey/auth/reset-password", { body: { token, newPassword: "short", confirmPassword: "short" } });
    assert.equal(weak.status, 400);
    assert.ok(weak.data.errors.newPassword, "policy enforced; link still usable");
    const ok = await t.api("POST", "/api/survey/auth/reset-password", { body: { token, newPassword: NEW_PW, confirmPassword: NEW_PW } });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("set-cookie"), null, "no automatic sign-in");
    for (const s of [session, other]) assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401, "sessions ended");
    assert.equal((await login(employee.email, STRONG)).status, 401, "old password no longer works");
    assert.equal((await login(employee.email, NEW_PW)).status, 200);
    const again = await t.api("POST", "/api/survey/auth/reset-password", { body: { token, newPassword: "Another-Fresh-Pass-81", confirmPassword: "Another-Fresh-Pass-81" } });
    assert.equal(again.status, 400);
    assert.equal(again.data.code, "RESET_LINK_INVALID", "single use");
    assert.ok(await AuditLog.exists({ action: "auth.password_reset_completed", actorEmail: employee.email }));
  });

  test("links expire after 15 minutes, and a newer link replaces an older one", async () => {
    const { employee } = await provision("manager");
    memoryOutbox.length = 0;
    await forgot(employee.email);
    const first = tokenFrom(resetMails(employee.email)[0]);
    await forgot(employee.email);
    const second = tokenFrom(resetMails(employee.email)[1]);
    assert.equal((await t.api("POST", "/api/survey/auth/reset-password/check", { body: { token: first } })).data.code, "RESET_LINK_INVALID", "older link replaced");
    const user = await AdminUser.findOne({ email: employee.email }).lean();
    await AdminPasswordReset.updateMany({ user: user._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const res = await t.api("POST", "/api/survey/auth/reset-password", { body: { token: second, newPassword: NEW_PW, confirmPassword: NEW_PW } });
    assert.equal(res.status, 400);
    assert.equal(res.data.code, "RESET_LINK_INVALID");
    assert.equal((await login(employee.email, STRONG)).status, 200, "password unchanged");
  });

  test("disabled and never-activated accounts get no link; requests are throttled per account", async () => {
    const { employee, account } = await provision("manager");
    await t.api("POST", `/api/survey/admin/accounts/${account.id}/disable`, { token: superAdmin });
    const invited = await makeEmployee();
    await t.api("POST", "/api/survey/admin/accounts", { token: superAdmin, body: { employeeId: invited.id, role: "manager" } });
    memoryOutbox.length = 0;
    await forgot(employee.email);
    await forgot(invited.email);
    assert.equal(resetMails(employee.email).length + resetMails(invited.email).length, 0);

    const { employee: e2 } = await provision("manager");
    memoryOutbox.length = 0;
    for (let i = 0; i < 5; i += 1) await forgot(e2.email);
    assert.equal(resetMails(e2.email).length, 3, "at most 3 links an hour");
  });

  test("log-only email: nothing is sent and the link is never printed", async () => {
    const { employee } = await provision("manager");
    const saved = config.adminAccounts.emailTransport;
    config.adminAccounts.emailTransport = "log";
    memoryOutbox.length = 0;
    try {
      const logs = await captureLogs(() => forgot(employee.email));
      assert.ok(!/token=|reset-password#/.test(logs));
      assert.equal(resetMails(employee.email).length, 0);
      assert.equal(await AdminPasswordReset.countDocuments({ usedAt: null, user: (await AdminUser.findOne({ email: employee.email }))._id }), 0);
    } finally {
      config.adminAccounts.emailTransport = saved;
    }
  });

  test("malformed and forged tokens are refused", async () => {
    for (const token of ["x".repeat(43), "short"]) {
      const res = await t.api("POST", "/api/survey/auth/reset-password", { body: { token, newPassword: NEW_PW, confirmPassword: NEW_PW } });
      assert.equal(res.status, 400);
      // The reset page shows "This link can't be used" only for this code, so a truncated link gets it too.
      const check = await t.api("POST", "/api/survey/auth/reset-password/check", { body: { token } });
      assert.equal(check.status, 400);
      assert.equal(check.data.code, "RESET_LINK_INVALID");
    }
  });
});
