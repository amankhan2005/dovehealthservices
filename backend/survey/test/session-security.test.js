// Super Admin session security: HttpOnly cookie sessions, CSRF and origin checks,
// logout / expiry / revocation, password re-authentication and two-factor sign-in.
import { ADMIN, startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { AdminSession, AdminUser, AuditLog } from "../models/index.js";
import { config, SESSION_COOKIE } from "../config.js";
import { totpCode } from "../lib/totp.js";
import { resetAdminTwoFactor } from "../scripts/reset-admin-2fa.js";

let t;
const PASSWORD = ADMIN.password; // the Super Admin's own password (not the website tool's ADMIN_PASS)
const ORIGIN = "https://site.test"; // origin of SURVEY_PUBLIC_URL in the test config

before(async () => {
  t = await startTestServer(); // seeds the Super Admin (as npm run seed:super-admin does) and completes its first sign-in
});
after(async () => t?.close());

const reauth = (s, password = PASSWORD) => t.api("POST", "/api/survey/auth/reauth", { token: s, body: { password } });
const sessionDoc = (s) => AdminSession.findOne({}).sort({ createdAt: -1 }).where("tokenId").equals(JSON.parse(Buffer.from(s.value.split(".")[1], "base64url")).jti);

describe("session cookie (token theft prevention)", () => {
  test("sign-in sets an HttpOnly, Secure, SameSite=Strict, host-only __Host- cookie", async () => {
    const s = await t.signIn(ADMIN.email, PASSWORD);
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
    const s = await t.signIn(ADMIN.email, PASSWORD);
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
    const s = await t.signIn(ADMIN.email, PASSWORD);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { headers: { Authorization: `Bearer ${s.value}` } })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { headers: { Authorization: `Bearer ${s.value}` } })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: `${s.value.slice(0, -2)}xx` })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview")).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: s })).status, 200);
  });

  test("a stolen CSRF token alone is useless without the HttpOnly cookie", async () => {
    const s = await t.signIn(ADMIN.email, PASSWORD);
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
    s = await t.signIn(ADMIN.email, PASSWORD);
  });
  const body = (n) => ({ audience: "client", name: `Csrf Person ${"ABCDEFG"[n]}`, email: `csrf${n}@example.org`, tags: [] });

  test("state-changing requests need the session's own CSRF token", async () => {
    const other = await t.signIn(ADMIN.email, PASSWORD);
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
    const login = await t.api("POST", "/api/survey/auth/login", { headers: { Origin: "https://evil.example" }, body: { email: ADMIN.email, password: PASSWORD } });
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
    const s = await t.signIn(ADMIN.email, PASSWORD);
    const res = await fetch(`${t.base}/api/survey/auth/logout`, { method: "POST", headers: { Cookie: s.cookie, "X-CSRF-Token": s.csrf } });
    assert.equal(res.status, 200);
    const cleared = res.headers.get("set-cookie") || "";
    assert.match(cleared, new RegExp(`^${SESSION_COOKIE}=;`));
    assert.match(cleared, /Max-Age=0/);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401, "old cookie must not work after logout");
  });

  test("sessions end after 30 minutes idle (default) and at the absolute limit", async () => {
    const s = await t.signIn(ADMIN.email, PASSWORD);
    assert.equal(config.sessionIdleMinutes, 30);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).data.sessionIdleMinutes, 30);
    const doc = await sessionDoc(s);
    await AdminSession.updateOne({ _id: doc._id }, { $set: { lastSeenAt: new Date(Date.now() - 29 * 60_000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 200);
    await AdminSession.updateOne({ _id: doc._id }, { $set: { lastSeenAt: new Date(Date.now() - 31 * 60_000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401);

    const s2 = await t.signIn(ADMIN.email, PASSWORD);
    await AdminSession.updateOne({ _id: (await sessionDoc(s2))._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s2 })).status, 401);
  });

  test("revoked sessions are refused", async () => {
    const s1 = await t.signIn(ADMIN.email, PASSWORD);
    const s2 = await t.signIn(ADMIN.email, PASSWORD);
    await AdminSession.updateOne({ _id: (await sessionDoc(s1))._id }, { $set: { revokedAt: new Date() } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s1 })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s2 })).status, 200);
  });

  test("a password change (anywhere) ends every session; ADMIN_PASS is no longer checked", async () => {
    const saved = process.env.ADMIN_PASS;
    try {
      const s1 = await t.signIn(ADMIN.email, PASSWORD);
      // Changing the environment variable no longer affects the MongoDB account or its sessions.
      process.env.ADMIN_PASS = "a-brand-new-admin-pass-2027";
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s1 })).status, 200);
      assert.equal((await t.signIn(ADMIN.email, "a-brand-new-admin-pass-2027")).status, 401, "the env value is not a credential");
      // A password change made outside the session (here: directly in the database) ends it.
      const { hashPassword } = await import("../lib/passwords.js");
      const original = (await AdminUser.findOne({ email: ADMIN.email }).select("+passwordHash").lean()).passwordHash;
      await AdminUser.updateOne({ email: ADMIN.email }, { $set: { passwordHash: await hashPassword("Another-Pass-2027!") } });
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s1 })).status, 401, "new password hash ends sessions");
      await AdminUser.updateOne({ email: ADMIN.email }, { $set: { passwordHash: original } });
    } finally {
      process.env.ADMIN_PASS = saved;
    }
    assert.equal((await t.signIn(ADMIN.email, PASSWORD)).status, 200);
  });
});

describe("password re-authentication for sensitive actions", () => {
  let s;
  let responseId;
  before(async () => {
    s = await t.signIn(ADMIN.email, PASSWORD);
    const { questions } = (await t.api("GET", "/api/survey/public/surveys/client")).data;
    const answers = Object.fromEntries(questions.filter((q) => q.type === "rating").map((q) => [q.id, 4]));
    for (const q of questions.filter((q) => q.type === "single_choice")) answers[q.id] = q.options[0].value;
    const r = await t.api("POST", "/api/survey/public/surveys/client/responses", { body: { name: "Riley Reauth", email: "riley.reauth@example.org", consent: true, answers } });
    responseId = r.data.id;
  });

  test("revealing contacts, full-contact exports and deleting responses need the password again", async () => {
    const reveal = await t.api("POST", `/api/survey/admin/responses/${responseId}/reveal-contact`, { token: s, body: { reason: "Follow up" } });
    assert.equal(reveal.status, 403);
    assert.equal(reveal.data.code, "REAUTH_REQUIRED");
    assert.equal((await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client&includeContacts=true", { token: s })).data.code, "REAUTH_REQUIRED");
    assert.equal((await t.api("DELETE", `/api/survey/admin/responses/${responseId}`, { token: s })).data.code, "REAUTH_REQUIRED");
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

    const other = await t.signIn(ADMIN.email, PASSWORD);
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
    const s2 = await t.signIn(ADMIN.email, PASSWORD);
    let last;
    for (let i = 0; i < config.maxLoginAttempts; i += 1) last = await reauth(s2, `wrong-${i}-password`);
    try {
      assert.equal(last.status, 423);
      assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s2 })).status, 401);
      // At the sign-in form the lock looks like any other sign-in block: generic, no account detail.
      const blocked = await t.signIn(ADMIN.email, PASSWORD);
      assert.equal(blocked.status, 429);
      assert.equal(blocked.data.code, "SIGN_IN_THROTTLED");
    } finally {
      await AdminUser.updateOne({ email: ADMIN.email }, { $set: { lockedUntil: null, failedLoginCount: 0 } });
    }
  });
});

describe("two-factor sign-in (authenticator app)", () => {
  let s;
  let secret;
  let recoveryCodes;

  test("set-up needs the password and a valid code; then recovery codes are shown once", async () => {
    s = await t.signIn(ADMIN.email, PASSWORD);
    const otherDevice = await t.signIn(ADMIN.email, PASSWORD);
    assert.equal((await t.api("POST", "/api/survey/auth/2fa/setup", { token: s, body: { password: "wrong-password-9" } })).status, 400);
    const setup = await t.api("POST", "/api/survey/auth/2fa/setup", { token: s, body: { password: PASSWORD } });
    assert.equal(setup.status, 200);
    secret = setup.data.secret;
    assert.match(setup.data.otpauthUri, /^otpauth:\/\/totp\/Dove%20Health%3Aadmin%40test\.invalid\?secret=[A-Z2-7]{32}&issuer=Dove\+Health/);
    const stored = await AdminUser.findOne({ email: ADMIN.email }).select("+totpPendingEnc").lean();
    assert.ok(stored.totpPendingEnc && !stored.totpPendingEnc.includes(secret), "secret is stored encrypted");
    assert.equal((await t.api("POST", "/api/survey/auth/2fa/enable", { token: s, body: { code: "000000" } })).status, 400);
    const enable = await t.api("POST", "/api/survey/auth/2fa/enable", { token: s, body: { code: totpCode(secret) } });
    assert.equal(enable.status, 200);
    recoveryCodes = enable.data.recoveryCodes;
    assert.equal(recoveryCodes.length, 10);
    assert.equal(enable.data.user.twoFactorEnabled, true);
    const hashes = (await AdminUser.findOne({ email: ADMIN.email }).select("+recoveryCodeHashes").lean()).recoveryCodeHashes;
    assert.ok(!hashes.includes(recoveryCodes[0]), "recovery codes are stored hashed");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: otherDevice })).status, 401, "password-only sessions end");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 200);
  });

  test("sign-in then needs the code; no cookie is set after the password alone", async () => {
    const step1 = await fetch(`${t.base}/api/survey/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: ADMIN.email, password: PASSWORD }) });
    const d = await step1.json();
    assert.equal(d.twoFactorRequired, true);
    assert.ok(d.challenge && !d.csrfToken);
    assert.equal(step1.headers.get("set-cookie"), null);
    const wrong = await t.api("POST", "/api/survey/auth/login/2fa", { body: { challenge: d.challenge, code: "123456" } });
    assert.equal(wrong.status, 401);
    assert.equal((await t.api("POST", "/api/survey/auth/login/2fa", { body: { challenge: `${d.challenge}x`, code: "123456" } })).data.code, "CHALLENGE_EXPIRED");

    const next = totpCode(secret, Date.now() + 30_000); // the step after the one used to enable
    const ok = await t.signIn(ADMIN.email, PASSWORD, { code: next });
    assert.equal(ok.status, 200);
    assert.ok(ok.value);
    const replay = await t.signIn(ADMIN.email, PASSWORD, { code: next });
    assert.equal(replay.status, 401, "a code can't be used twice");
  });

  test("a recovery code works once", async () => {
    const ok = await t.signIn(ADMIN.email, PASSWORD, { code: recoveryCodes[0].toUpperCase() });
    assert.equal(ok.status, 200);
    assert.ok(await AuditLog.exists({ action: "auth.recovery_code_used" }));
    assert.equal((await t.signIn(ADMIN.email, PASSWORD, { code: recoveryCodes[0] })).status, 401);
  });

  test("turning it off needs the password and a code", async () => {
    assert.equal((await t.api("POST", "/api/survey/auth/2fa/disable", { token: s, body: { password: PASSWORD, code: "000000" } })).status, 400);
    const off = await t.api("POST", "/api/survey/auth/2fa/disable", { token: s, body: { password: PASSWORD, code: recoveryCodes[1] } });
    assert.equal(off.status, 200);
    assert.equal(off.data.user.twoFactorEnabled, false);
    assert.equal((await t.signIn(ADMIN.email, PASSWORD)).status, 200);
  });

  test("with SURVEY_REQUIRE_2FA, the dashboard stays closed until it is set up", async () => {
    config.require2fa = true;
    try {
      const fresh = await t.signIn(ADMIN.email, PASSWORD);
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

  test("lost phone: survey:reset-admin-2fa turns two-factor sign-in off and ends sessions", async () => {
    // The previous test left two-factor sign-in on.
    const before = await AdminUser.findOne({ email: ADMIN.email }).lean();
    assert.equal(before.totpEnabled, true);
    const result = await resetAdminTwoFactor(ADMIN.email);
    assert.equal(result.email, ADMIN.email);
    const u = await AdminUser.findOne({ email: ADMIN.email }).select("+totpSecretEnc +recoveryCodeHashes").lean();
    assert.equal(u.totpEnabled, false);
    assert.equal(u.totpSecretEnc, null);
    assert.deepEqual(u.recoveryCodeHashes, []);
    assert.ok(await AuditLog.exists({ action: "user.2fa_reset_by_cli" }));
    assert.equal((await t.signIn(ADMIN.email, PASSWORD)).status, 200, "password-only sign-in works again");
    await assert.rejects(resetAdminTwoFactor("nobody@test.invalid"), /No admin account/);
  });
});

describe("unauthorised access and CSP reporting", () => {
  test("no session → 401 on account and dashboard endpoints", async () => {
    for (const [method, path] of [["GET", "/auth/me"], ["POST", "/auth/reauth"], ["POST", "/auth/2fa/setup"], ["GET", "/admin/overview"], ["GET", "/admin/audit"]]) {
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

// Regression: "the Admin Logout button doesn't work". Root cause: the dashboard cleared its
// own state whatever POST /auth/logout answered, and the API answered an ended session
// with a bare 401 without clearing the cookie. When the logout request failed (e.g. a
// 502/504 while the API was waking up behind the proxy), the server session and cookie
// survived and the next page load signed the admin straight back in.
describe("Super Admin sign-out", () => {
  const logout = (s, headers = {}) =>
    fetch(`${t.base}/api/survey/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(s ? { Cookie: s.cookie } : {}), ...headers },
      body: "{}",
    });
  const clearedCookie = (res) => res.headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE}=;`)) || "";

  test("signing out revokes the server session and clears the cookie with matching attributes", async () => {
    const s = await t.signInAdmin();
    const res = await logout(s, { "X-CSRF-Token": s.csrf });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).signedOut, true);
    assert.equal(res.headers.get("cache-control"), "no-store");
    const c = clearedCookie(res);
    for (const attr of ["Path=/", "HttpOnly", "SameSite=Strict", "Secure", "Max-Age=0", "Expires=Thu, 01 Jan 1970"]) assert.ok(c.includes(attr), `${attr} in ${c}`);
    assert.ok((await sessionDoc(s)).revokedAt, "server-side session revoked");
    // The old cookie can no longer do anything.
    for (const [method, path] of [["GET", "/auth/me"], ["GET", "/admin/overview"], ["GET", "/admin/system"], ["POST", "/auth/reauth"]]) {
      assert.equal((await t.api(method, `/api/survey${path}`, { token: s, body: method === "GET" ? undefined : { password: PASSWORD } })).status, 401, `${method} ${path}`);
    }
    assert.ok(await AuditLog.exists({ action: "auth.logout" }));
  });

  test("a live session can't be ended without its CSRF token (or from another site)", async () => {
    const s = await t.signInAdmin();
    const noCsrf = await logout(s);
    assert.equal(noCsrf.status, 403);
    assert.equal((await noCsrf.json()).code, "CSRF_REJECTED");
    assert.equal(clearedCookie(noCsrf), "");
    const foreign = await logout(s, { "X-CSRF-Token": s.csrf, Origin: "https://evil.example" });
    assert.equal(foreign.status, 403);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 200, "still signed in");
  });

  test("regression: an expired or idle session's cookie is still cleared (was: 401 and a stale cookie)", async () => {
    const s = await t.signInAdmin();
    await AdminSession.updateOne({ _id: (await sessionDoc(s))._id }, { $set: { lastSeenAt: new Date(Date.now() - 24 * 3600_000) } });
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: s })).status, 401, "session already idle");
    const res = await logout(s, { "X-CSRF-Token": s.csrf });
    assert.equal(res.status, 200);
    assert.ok(clearedCookie(res).includes("Max-Age=0"));
    assert.ok((await sessionDoc(s)).revokedAt);
  });

  test("signing out with no session, or a tampered cookie, still clears the cookie", async () => {
    const none = await logout(null);
    assert.equal(none.status, 200);
    assert.ok(clearedCookie(none).includes("Max-Age=0"));
    const forged = await logout({ cookie: `${SESSION_COOKIE}=not.a.jwt` });
    assert.equal(forged.status, 200);
    assert.ok(clearedCookie(forged).includes("Max-Age=0"));
  });

  test("signing out one session leaves other admin sessions alone", async () => {
    const a = await t.signInAdmin();
    const b = await t.signInAdmin();
    assert.equal((await logout(a, { "X-CSRF-Token": a.csrf })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: a })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: b })).status, 200);
  });
});
