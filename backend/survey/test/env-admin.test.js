// Super Admin credentials come only from ADMIN_EMAIL / ADMIN_PASS (no seeded account).
import { ADMIN, startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { AdminSession, AdminUser, AuditLog } from "../models/index.js";
import { ENV_MANAGED_PASSWORD } from "../lib/envAdmin.js";

let t;
const login = (email, password, headers = {}) => t.api("POST", "/api/survey/auth/login", { body: { email, password }, headers });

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

before(async () => {
  t = await startTestServer();
});
after(async () => t?.close());

describe("Super Admin sign-in with ADMIN_EMAIL / ADMIN_PASS", () => {
  test("no admin account exists in the database before the first sign-in", async () => {
    assert.equal(await AdminUser.countDocuments({}), 0);
  });

  test("the configured email and password sign in; a password-free profile is created", async () => {
    const s = await t.signInAdmin();
    assert.equal(s.status, 200);
    assert.ok(s.value, "session cookie set");
    assert.equal(s.data.user.email, ADMIN.email);
    assert.equal(s.data.user.role, "super_admin");
    assert.equal(s.data.user.mustChangePassword, false);
    const profile = await AdminUser.findOne({ email: ADMIN.email }).select("+passwordHash").lean();
    assert.equal(profile.passwordHash, ENV_MANAGED_PASSWORD, "no password or hash of it is stored");
    assert.equal(await AdminUser.countDocuments({}), 1);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: s })).status, 200);
  });

  test("the email is normalised (case and surrounding spaces)", async () => {
    const res = await login(`  ${ADMIN.email.toUpperCase()}  `, ADMIN.password);
    assert.equal(res.status, 200);
  });

  test("a wrong password or a wrong email gets the same generic error and no session", async () => {
    for (const [email, password] of [[ADMIN.email, "wrong-password-123"], ["someone@test.invalid", ADMIN.password], ["someone@test.invalid", "wrong-password-123"]]) {
      const res = await login(email, password);
      assert.equal(res.status, 401);
      assert.deepEqual(res.data, { ok: false, message: "Email or password is incorrect." });
      assert.equal(res.headers.get("set-cookie"), null);
    }
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { failedLoginCount: 0 } });
  });

  test("an old database account with the same email can't sign in with its stored password", async () => {
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { passwordHash: await bcrypt.hash("Old-seeded-pass-2025", 4) } });
    assert.equal((await login(ADMIN.email, "Old-seeded-pass-2025")).status, 401);
    assert.equal((await login(ADMIN.email, ADMIN.password)).status, 200);
    const profile = await AdminUser.findOne({ email: ADMIN.email }).select("+passwordHash").lean();
    assert.equal(profile.passwordHash, ENV_MANAGED_PASSWORD, "the old hash is replaced at sign-in");
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { failedLoginCount: 0 } });
  });

  test("sign-in is rate limited", async () => {
    const res = await login(ADMIN.email, ADMIN.password);
    assert.ok(res.headers.get("ratelimit-policy") || res.headers.get("ratelimit"), "rate-limit headers on /auth/login");
  });

  test("missing or too-short variables fail safely, with a server-side message that names no values", async () => {
    const saved = { email: process.env.ADMIN_EMAIL, pass: process.env.ADMIN_PASS };
    const s = await t.signInAdmin();
    try {
      for (const [envEmail, envPass, expected] of [
        [undefined, saved.pass, "ADMIN_EMAIL is not set"],
        [saved.email, undefined, "ADMIN_PASS is not set"],
        [saved.email, "short-pw", "ADMIN_PASS must be at least 12 characters"],
        ["not-an-email", saved.pass, "ADMIN_EMAIL is not a valid email address"],
      ]) {
        if (envEmail === undefined) delete process.env.ADMIN_EMAIL; else process.env.ADMIN_EMAIL = envEmail;
        if (envPass === undefined) delete process.env.ADMIN_PASS; else process.env.ADMIN_PASS = envPass;
        let res;
        const logs = await captureLogs(async () => {
          res = await login(saved.email, saved.pass);
        });
        assert.equal(res.status, 503, expected);
        assert.equal(res.data.code, "ADMIN_NOT_CONFIGURED");
        assert.equal(res.headers.get("set-cookie"), null);
        assert.match(logs, new RegExp(expected));
        for (const secret of [saved.pass, "short-pw"]) assert.ok(!logs.includes(secret), "no password in logs");
        const body = JSON.stringify(res.data);
        assert.ok(!/ADMIN_EMAIL|ADMIN_PASS/.test(body) && !body.includes(saved.pass) && !body.includes(saved.email), "no variable names or values in the response");
        // Existing sessions stop working too.
        assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401);
      }
    } finally {
      process.env.ADMIN_EMAIL = saved.email;
      process.env.ADMIN_PASS = saved.pass;
    }
    assert.equal((await login(ADMIN.email, ADMIN.password)).status, 200);
  });

  test("the credentials never appear in responses, logs or the audit log", async () => {
    let bodies = "";
    const logs = await captureLogs(async () => {
      const s = await t.signInAdmin();
      bodies += JSON.stringify(s.data);
      bodies += JSON.stringify((await t.api("GET", "/api/survey/auth/me", { token: s })).data);
      bodies += JSON.stringify((await login(ADMIN.email, "wrong-password-123")).data);
      bodies += JSON.stringify((await t.api("POST", "/api/survey/auth/reauth", { token: s, body: { password: "wrong-password-456" } })).data);
      bodies += JSON.stringify((await t.api("GET", "/api/survey/admin/system", { token: s })).data);
    });
    assert.ok(!bodies.includes(ADMIN.password) && !logs.includes(ADMIN.password), "password exposed");
    const audit = JSON.stringify(await AuditLog.find({}).lean());
    assert.ok(!audit.includes(ADMIN.password) && !audit.includes("wrong-password-123"));
    const sessions = JSON.stringify(await AdminSession.find({}).lean());
    assert.ok(!sessions.includes(ADMIN.password));
    await AdminUser.updateOne({ email: ADMIN.email }, { $set: { failedLoginCount: 0 } });
  });

  test("account management and password-change endpoints are gone", async () => {
    const s = await t.signInAdmin();
    assert.equal((await t.api("POST", "/api/survey/auth/change-password", { token: s, body: { currentPassword: ADMIN.password, newPassword: "x" } })).status, 404);
    assert.equal((await t.api("GET", "/api/survey/admin/users", { token: s })).status, 404);
    assert.equal((await t.api("POST", "/api/survey/admin/users", { token: s, body: { name: "X", email: "x@y.z" } })).status, 404);
  });
});
