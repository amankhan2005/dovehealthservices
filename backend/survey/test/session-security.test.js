// Super Admin session security: HttpOnly cookie sessions, CSRF and origin checks,
// logout / expiry / revocation, password re-authentication and two-factor sign-in.
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { AdminSession, AdminUser, AuditLog } from "../models/index.js";
import { config, SESSION_COOKIE } from "../config.js";
import { totpCode } from "../lib/totp.js";

let t;
const PASSWORD = "Session-passphrase-2026";
const ORIGIN = "https://site.test"; // origin of SURVEY_PUBLIC_URL in the test config

before(async () => {
  t = await startTestServer();
  for (const email of ["a@sess.test", "b@sess.test", "c@sess.test", "d@sess.test", "e@sess.test", "f@sess.test"]) {
    await AdminUser.create({ name: email[0].toUpperCase() + " Admin", email, role: "super_admin", passwordHash: await bcrypt.hash(PASSWORD, 4) });
  }
});
after(async () => t?.close());

const reauth = (s, password = PASSWORD) => t.api("POST", "/api/survey/auth/reauth", { token: s, body: { password } });
const sessionDoc = (s) => AdminSession.findOne({}).sort({ createdAt: -1 }).where("tokenId").equals(JSON.parse(Buffer.from(s.value.split(".")[1], "base64url")).jti);

describe("session cookie (token theft prevention)", () => {
  test("sign-in sets an HttpOnly, Secure, SameSite=Strict, host-only __Host- cookie", async () => {
    const s = await t.signIn("a@sess.test", PASSWORD);
    assert.equal(s.status, 200);
    assert.equal(SESSION_COOKIE, "__Host-dove_admin_session");
    const attrs = s.setCookie.split(";").map((x) => x.trim().toLowerCase());
    assert.ok(attrs[0].startsWith(`${SESSION_COOKIE.toLowerCase()}=`));
    for (const a of ["httponly", "secure", "samesite=strict", "path=/"]) assert.ok(attrs.includes(a), `missing ${a}`);
    assert.ok(!attrs.some((a) => a.startsWith("domain=")), "cookie must be host-only");
    const maxAge = Number(attrs.find((a) => a.startsWith("max-age=")).split("=")[1]);
    assert.ok(maxAge > 7.9 * 3600 && maxAge <= 8 * 3600, `max-age ${maxAge}`);
  });

  test("the session token is never in a response body — only the CSRF token is", async () => {
    const s = await t.signIn("a@sess.test", PASSWORD);
    assert.ok(s.value.length > 100);
    assert.equal(s.data.token, undefined);
    assert.ok(!JSON.stringify(s.data).includes(s.value));
    assert.ok(s.data.csrfToken);
    const me = await t.api("GET", "/api/survey/auth/me", { token: s });
    assert.equal(me.status, 200);
    assert.ok(!JSON.stringify(me.data).includes(s.value));
    assert.equal(me.data.csrfToken, s.data.csrfToken);
  });

  test("bearer tokens are no longer accepted; tampered or missing cookies are refused", async () => {
    const s = await t.signIn("a@sess.test", PASSWORD);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { headers: { Authorization: `Bearer ${s.value}` } })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { headers: { Authorization: `Bearer ${s.value}` } })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: `${s.value.slice(0, -2)}xx` })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview")).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: s })).status, 200);
  });

  test("a stolen CSRF token alone is useless without the HttpOnly cookie", async () => {
    const s = await t.signIn("a@sess.test", PASSWORD);
    const res = await t.api("POST", "/api/survey/admin/recipients", {
      headers: { "X-CSRF-Token": s.csrf },
      body: { audience: "client", name: "No Cookie", email: "nocookie@example.org", tags: [] },
    });
    assert.equal(res.status, 401);
  });
});

describe("CSRF and origin checks", () => {
  let s;
  before(async () => {
    s = await t.signIn("b@sess.test", PASSWORD);
  });
  const body = (n) => ({ audience: "client", name: `Csrf Person ${"ABCDEFG"[n]}`, email: `csrf${n}@example.org`, tags: [] });

  test("state-changing requests need the session's own CSRF token", async () => {
    const other = await t.signIn("c@sess.test", PASSWORD);
    const missing = await t.api("POST", "/api/survey/admin/recipients", { token: s, headers: { "X-CSRF-Token": "" }, body: body(0) });
    assert.equal(missing.status, 403);
    assert.equal(missing.data.code, "CSRF_REJECTED");
    assert.equal((await t.api("POST", "/api/survey/admin/recipients", { token: s, headers: { "X-CSRF-Token": "x".repeat(43) }, body: body(0) })).status, 403);
    assert.equal((await t.api("POST", "/api/survey/admin/recipients", { token: s, headers: { "X-CSRF-Token": other.csrf }, body: body(0) })).status, 403);
    assert.equal((await t.api("POST", "/api/survey/auth/logout", { token: s, headers: { "X-CSRF-Token": "" } })).status, 403);
    assert.equal((await t.api("POST", "/api/survey/admin/recipients", { token: s, body: body(0) })).status, 201);
    assert.equal((await t.api("GET", "/api/survey/admin/recipients?audience=client", { token: s })).status, 200);
  });

  test("requests from other origins are refused even with a valid cookie and token", async () => {
    for (const headers of [{ Origin: "https://evil.example" }, { Origin: "https://evil.dovehealthservices.com" }, { "Sec-Fetch-Site": "cross-site" }]) {
      const res = await t.api("POST", "/api/survey/admin/recipients", { token: s, headers, body: body(1) });
      assert.equal(res.status, 403, JSON.stringify(headers));
      assert.equal(res.data.code, "ORIGIN_REJECTED");
    }
    assert.equal((await t.api("POST", "/api/survey/admin/recipients", { token: s, headers: { Origin: ORIGIN, "Sec-Fetch-Site": "same-site" }, body: body(2) })).status, 201);
    const login = await t.api("POST", "/api/survey/auth/login", { headers: { Origin: "https://evil.example" }, body: { email: "b@sess.test", password: PASSWORD } });
    assert.equal(login.status, 403, "login from another origin");
  });

  test("CORS allows credentials and the CSRF header only for the main domain", async () => {
    const preflight = (origin) =>
      fetch(`${t.base}/api/survey/admin/recipients`, {
        method: "OPTIONS",
        headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type,x-csrf-token" },
      });
    const ok = await preflight(ORIGIN);
    assert.equal(ok.headers.get("access-control-allow-origin"), ORIGIN);
    assert.equal(ok.headers.get("access-control-allow-credentials"), "true");
    assert.match(ok.headers.get("access-control-allow-headers") || "", /x-csrf-token/i);
    const bad = await preflight("https://evil.example");
    assert.equal(bad.headers.get("access-control-allow-origin"), null);
  });
});

describe("logout, expiry and revocation", () => {
  test("logout ends the session and clears the cookie", async () => {
    const s = await t.signIn("c@sess.test", PASSWORD);
    const res = await fetch(`${t.base}/api/survey/auth/logout`, { method: "POST", headers: { Cookie: s.cookie, "X-CSRF-Token": s.csrf } });
    assert.equal(res.status, 200);
    const cleared = res.headers.get("set-cookie") || "";
    assert.match(cleared, new RegExp(`^${SESSION_COOKIE}=;`));
    assert.match(cleared, /Max-Age=0/);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401, "old cookie must not work after logout");
  });

  test("sessions end after 30 minutes idle (default) and at the absolute limit", async () => {
    const s = await t.signIn("c@sess.test", PASSWORD);
    assert.equal(config.sessionIdleMinutes, 30);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).data.sessionIdleMinutes, 30);
    const doc = await sessionDoc(s);
    await AdminSession.updateOne({ _id: doc._id }, { $set: { lastSeenAt: new Date(Date.now() - 29 * 60_000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 200);
    await AdminSession.updateOne({ _id: doc._id }, { $set: { lastSeenAt: new Date(Date.now() - 31 * 60_000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401);

    const s2 = await t.signIn("c@sess.test", PASSWORD);
    await AdminSession.updateOne({ _id: (await sessionDoc(s2))._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s2 })).status, 401);
  });

  test("revoked sessions are refused; a password change signs out other sessions", async () => {
    const s1 = await t.signIn("d@sess.test", PASSWORD);
    const s2 = await t.signIn("d@sess.test", PASSWORD);
    await AdminSession.updateOne({ _id: (await sessionDoc(s1))._id }, { $set: { revokedAt: new Date() } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s1 })).status, 401);
    const s3 = await t.signIn("d@sess.test", PASSWORD);
    const changed = await t.api("POST", "/api/survey/auth/change-password", { token: s2, body: { currentPassword: PASSWORD, newPassword: "Another-passphrase-2027" } });
    assert.equal(changed.status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s2 })).status, 200, "the session that changed it stays");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s3 })).status, 401);
    await AdminUser.updateOne({ email: "d@sess.test" }, { $set: { passwordHash: await bcrypt.hash(PASSWORD, 4) } });
  });

  test("deactivating an account ends its sessions", async () => {
    const admin = await t.signIn("a@sess.test", PASSWORD);
    const step = (await reauth(admin)).data.reauthToken;
    const victim = await t.signIn("e@sess.test", PASSWORD);
    const id = (await AdminUser.findOne({ email: "e@sess.test" }))._id;
    assert.equal((await t.api("PUT", `/api/survey/admin/users/${id}`, { token: admin, headers: { "X-Reauth-Token": step }, body: { name: "E Admin", active: false } })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: victim })).status, 401);
    await AdminUser.updateOne({ _id: id }, { $set: { active: true } });
  });
});

describe("password re-authentication for sensitive actions", () => {
  let s;
  let responseId;
  before(async () => {
    s = await t.signIn("b@sess.test", PASSWORD);
    const { questions } = (await t.api("GET", "/api/survey/public/surveys/client")).data;
    const answers = Object.fromEntries(questions.filter((q) => q.type === "rating").map((q) => [q.id, 4]));
    for (const q of questions.filter((q) => q.type === "single_choice")) answers[q.id] = q.options[0].value;
    const r = await t.api("POST", "/api/survey/public/surveys/client/responses", { body: { name: "Riley Reauth", email: "riley.reauth@example.org", consent: true, answers } });
    responseId = r.data.id;
  });

  test("revealing contacts, full-contact exports and admin-account changes need the password again", async () => {
    const reveal = await t.api("POST", `/api/survey/admin/responses/${responseId}/reveal-contact`, { token: s, body: { reason: "Follow up" } });
    assert.equal(reveal.status, 403);
    assert.equal(reveal.data.code, "REAUTH_REQUIRED");
    assert.equal((await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client&includeContacts=true", { token: s })).data.code, "REAUTH_REQUIRED");
    assert.equal((await t.api("POST", "/api/survey/admin/users", { token: s, body: { name: "Sneaky Admin", email: "sneaky@sess.test" } })).data.code, "REAUTH_REQUIRED");
    assert.ok(!(await AdminUser.exists({ email: "sneaky@sess.test" })));
    // Masked exports and ordinary reads don't.
    assert.equal((await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client", { token: s })).status, 200);
    assert.equal((await t.api("GET", `/api/survey/admin/responses/${responseId}`, { token: s })).status, 200);
  });

  test("the right password gives ONE single-use token, for this session only", async () => {
    assert.equal((await reauth(s, "wrong-password-1")).status, 400);
    assert.ok(await AuditLog.exists({ action: "auth.reauth_failed" }));
    const ok = await reauth(s);
    assert.equal(ok.status, 200);
    const token = ok.data.reauthToken;
    assert.ok(token && token.length >= 40);
    const minutes = (new Date(ok.data.reauthUntil) - Date.now()) / 60_000;
    assert.ok(minutes > 1.9 && minutes <= 2, `${minutes}`);
    const revealPath = `/api/survey/admin/responses/${responseId}/reveal-contact`;
    const reveal = await t.api("POST", revealPath, { token: s, headers: { "X-Reauth-Token": token }, body: { reason: "Follow up" } });
    assert.equal(reveal.status, 200);
    assert.equal(reveal.data.email, "riley.reauth@example.org");
    assert.equal((await t.api("POST", revealPath, { token: s, headers: { "X-Reauth-Token": token }, body: { reason: "Follow up" } })).data.code, "REAUTH_REQUIRED", "the token is single-use");

    const exportToken = (await reauth(s)).data.reauthToken;
    const exp = await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client&includeContacts=true", { token: s, headers: { "X-Reauth-Token": exportToken } });
    assert.equal(exp.status, 200);
    assert.ok(exp.data.toString("utf8").includes("riley.reauth@example.org"));

    const other = await t.signIn("b@sess.test", PASSWORD);
    const otherToken = (await reauth(s)).data.reauthToken;
    assert.equal((await t.api("POST", revealPath, { token: other, headers: { "X-Reauth-Token": otherToken }, body: { reason: "x y z" } })).data.code, "REAUTH_REQUIRED", "bound to the session");

    const late = (await reauth(s)).data.reauthToken;
    await AdminSession.updateOne({ _id: (await sessionDoc(s))._id }, { $set: { reauthUntil: new Date(Date.now() - 1000) } });
    assert.equal((await t.api("POST", revealPath, { token: s, headers: { "X-Reauth-Token": late }, body: { reason: "Follow up" } })).data.code, "REAUTH_REQUIRED", "expires");
  });

  test("a script that rides the session can't use the admin's confirmation (no token)", async () => {
    // The admin confirms their password; the token stays in the dashboard's memory.
    assert.equal((await reauth(s)).status, 200);
    // Another script on the same site has the cookie (sent automatically) and can fetch the
    // CSRF token, but never sees the one-time token.
    const me = await t.api("GET", "/api/survey/auth/me", { token: s });
    const riding = { cookie: s.cookie, csrf: me.data.csrfToken };
    const reveal = await t.api("POST", `/api/survey/admin/responses/${responseId}/reveal-contact`, { token: riding, headers: { Origin: ORIGIN }, body: { reason: "injected" } });
    assert.equal(reveal.data.code, "REAUTH_REQUIRED");
    const rogue = await t.api("POST", "/api/survey/admin/users", { token: riding, headers: { Origin: ORIGIN }, body: { name: "Rogue Admin", email: "rogue@sess.test" } });
    assert.equal(rogue.data.code, "REAUTH_REQUIRED");
    assert.ok(!(await AdminUser.exists({ email: "rogue@sess.test" })));
    const exp = await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client&includeContacts=true", { token: riding });
    assert.equal(exp.data.code, "REAUTH_REQUIRED");
    // It could draft a campaign with its own message, but not send it to anyone.
    const draft = await t.api("POST", "/api/survey/admin/campaigns", { token: riding, body: { name: "Phish", surveyType: "client", audience: { mode: "all" }, message: "Click here", recurring: false } });
    assert.equal(draft.status, 201);
    for (const action of ["send", "activate"]) {
      assert.equal((await t.api("POST", `/api/survey/admin/campaigns/${draft.data.campaign.id}/${action}`, { token: riding, body: {} })).data.code, "REAUTH_REQUIRED", action);
    }
    assert.equal((await t.api("DELETE", `/api/survey/admin/responses/${responseId}`, { token: riding })).data.code, "REAUTH_REQUIRED");
  });

  test("repeated wrong re-authentication locks the account and ends its sessions", async () => {
    const s2 = await t.signIn("f@sess.test", PASSWORD);
    let last;
    for (let i = 0; i < config.maxLoginAttempts; i += 1) last = await reauth(s2, `wrong-${i}-password`);
    assert.equal(last.status, 423);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s2 })).status, 401);
    assert.equal((await t.signIn("f@sess.test", PASSWORD)).status, 423);
    await AdminUser.updateOne({ email: "f@sess.test" }, { $set: { lockedUntil: null, failedLoginCount: 0 } });
  });
});

describe("two-factor sign-in (authenticator app)", () => {
  let s;
  let secret;
  let recoveryCodes;

  test("set-up needs the password and a valid code; then recovery codes are shown once", async () => {
    s = await t.signIn("c@sess.test", PASSWORD);
    const otherDevice = await t.signIn("c@sess.test", PASSWORD);
    assert.equal((await t.api("POST", "/api/survey/auth/2fa/setup", { token: s, body: { password: "wrong-password-9" } })).status, 400);
    const setup = await t.api("POST", "/api/survey/auth/2fa/setup", { token: s, body: { password: PASSWORD } });
    assert.equal(setup.status, 200);
    secret = setup.data.secret;
    assert.match(setup.data.otpauthUri, /^otpauth:\/\/totp\/Dove%20Health%3Ac%40sess\.test\?secret=[A-Z2-7]{32}&issuer=Dove\+Health/);
    const stored = await AdminUser.findOne({ email: "c@sess.test" }).select("+totpPendingEnc").lean();
    assert.ok(stored.totpPendingEnc && !stored.totpPendingEnc.includes(secret), "secret is stored encrypted");
    assert.equal((await t.api("POST", "/api/survey/auth/2fa/enable", { token: s, body: { code: "000000" } })).status, 400);
    const enable = await t.api("POST", "/api/survey/auth/2fa/enable", { token: s, body: { code: totpCode(secret) } });
    assert.equal(enable.status, 200);
    recoveryCodes = enable.data.recoveryCodes;
    assert.equal(recoveryCodes.length, 10);
    assert.equal(enable.data.user.twoFactorEnabled, true);
    const hashes = (await AdminUser.findOne({ email: "c@sess.test" }).select("+recoveryCodeHashes").lean()).recoveryCodeHashes;
    assert.ok(!hashes.includes(recoveryCodes[0]), "recovery codes are stored hashed");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: otherDevice })).status, 401, "password-only sessions end");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 200);
  });

  test("sign-in then needs the code; no cookie is set after the password alone", async () => {
    const step1 = await fetch(`${t.base}/api/survey/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "c@sess.test", password: PASSWORD }) });
    const d = await step1.json();
    assert.equal(d.twoFactorRequired, true);
    assert.ok(d.challenge && !d.csrfToken);
    assert.equal(step1.headers.get("set-cookie"), null);
    const wrong = await t.api("POST", "/api/survey/auth/login/2fa", { body: { challenge: d.challenge, code: "123456" } });
    assert.equal(wrong.status, 401);
    assert.equal((await t.api("POST", "/api/survey/auth/login/2fa", { body: { challenge: `${d.challenge}x`, code: "123456" } })).data.code, "CHALLENGE_EXPIRED");

    const next = totpCode(secret, Date.now() + 30_000); // the step after the one used to enable
    const ok = await t.signIn("c@sess.test", PASSWORD, { code: next });
    assert.equal(ok.status, 200);
    assert.ok(ok.value);
    const replay = await t.signIn("c@sess.test", PASSWORD, { code: next });
    assert.equal(replay.status, 401, "a code can't be used twice");
  });

  test("a recovery code works once", async () => {
    const ok = await t.signIn("c@sess.test", PASSWORD, { code: recoveryCodes[0].toUpperCase() });
    assert.equal(ok.status, 200);
    assert.ok(await AuditLog.exists({ action: "auth.recovery_code_used" }));
    assert.equal((await t.signIn("c@sess.test", PASSWORD, { code: recoveryCodes[0] })).status, 401);
  });

  test("turning it off needs the password and a code", async () => {
    assert.equal((await t.api("POST", "/api/survey/auth/2fa/disable", { token: s, body: { password: PASSWORD, code: "000000" } })).status, 400);
    const off = await t.api("POST", "/api/survey/auth/2fa/disable", { token: s, body: { password: PASSWORD, code: recoveryCodes[1] } });
    assert.equal(off.status, 200);
    assert.equal(off.data.user.twoFactorEnabled, false);
    assert.equal((await t.signIn("c@sess.test", PASSWORD)).status, 200);
  });

  test("with SURVEY_REQUIRE_2FA, the dashboard stays closed until it is set up", async () => {
    config.require2fa = true;
    try {
      const fresh = await t.signIn("d@sess.test", PASSWORD);
      assert.equal(fresh.status, 200);
      assert.ok(fresh.value, "a normal sign-in under the 2FA policy still sets the session cookie");
      assert.equal(fresh.data.twoFactorRequired, undefined, "policy flag must not look like a code request");
      assert.equal(fresh.data.twoFactorPolicy, true);
      assert.equal(fresh.data.twoFactorSetupRequired, true);
      const blocked = await t.api("GET", "/api/survey/admin/overview", { token: fresh });
      assert.equal(blocked.status, 403);
      assert.equal(blocked.data.code, "TWO_FACTOR_SETUP_REQUIRED");
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: fresh })).status, 200, "account pages still work");
      const setup = await t.api("POST", "/api/survey/auth/2fa/setup", { token: fresh, body: { password: PASSWORD } });
      await t.api("POST", "/api/survey/auth/2fa/enable", { token: fresh, body: { code: totpCode(setup.data.secret) } });
      assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: fresh })).status, 200);
      assert.equal((await t.api("POST", "/api/survey/auth/2fa/disable", { token: fresh, body: { password: PASSWORD, code: "000000" } })).status, 400);
    } finally {
      config.require2fa = false;
    }
  });

  test("a Super Admin's password reset turns the other person's two-factor sign-in off (lost phone)", async () => {
    const admin = await t.signIn("a@sess.test", PASSWORD);
    const step = (await reauth(admin)).data.reauthToken;
    const id = (await AdminUser.findOne({ email: "d@sess.test" }))._id;
    const reset = await t.api("POST", `/api/survey/admin/users/${id}/reset-password`, { token: admin, headers: { "X-Reauth-Token": step } });
    assert.equal(reset.status, 200);
    const u = await AdminUser.findById(id).select("+totpSecretEnc +recoveryCodeHashes").lean();
    assert.equal(u.totpEnabled, false);
    assert.equal(u.totpSecretEnc, null);
    assert.deepEqual(u.recoveryCodeHashes, []);
    assert.ok(await AuditLog.exists({ action: "user.password_reset", "details.twoFactorReset": true }));
  });
});

describe("unauthorised access and CSP reporting", () => {
  test("no session → 401 on account and dashboard endpoints", async () => {
    for (const [method, path] of [["GET", "/auth/me"], ["POST", "/auth/reauth"], ["POST", "/auth/2fa/setup"], ["POST", "/auth/logout"], ["GET", "/admin/overview"], ["GET", "/admin/users"]]) {
      assert.equal((await t.api(method, `/api/survey${path}`, { body: method === "GET" ? undefined : {} })).status, 401, `${method} ${path}`);
    }
  });

  test("the main website's CSP reports are accepted, summarised and size-limited", async () => {
    const send = (body, type = "application/csp-report") => fetch(`${t.base}/api/csp-report`, { method: "POST", headers: { "Content-Type": type }, body });
    const report = JSON.stringify({ "csp-report": { "document-uri": "https://dovehealthservices.com/about-us?x=1", "violated-directive": "script-src-elem", "blocked-uri": "https://cdn.example/x.js" } });
    assert.equal((await send(report)).status, 204);
    assert.equal((await send(JSON.stringify([{ type: "csp-violation", body: { documentURL: "https://dovehealthservices.com/", effectiveDirective: "img-src", blockedURL: "https://x.example/a.png" } }]), "application/reports+json")).status, 204);
    assert.equal((await send("x".repeat(20_000))).status, 413);
  });
});
