// Same-origin proxy: the website (Netlify) forwards /api/survey/* to Render and signs each
// request (X-Nf-Sign, HS256 with SURVEY_PROXY_SECRET). These tests sign requests the way
// Netlify does and check what the API accepts.
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AdminSession, AdminUser, AuditLog } from "../models/index.js";
import { config, SESSION_COOKIE } from "../config.js";

let t;
const PASSWORD = "Proxy-passphrase-2026";
const SECRET = "test-proxy-secret-0123456789-abcdefghijkl";
const sign = (secret = SECRET, opts = {}) =>
  jwt.sign({ deploy_context: "production", site_url: "https://dovehealthservices.com" }, secret, { algorithm: "HS256", issuer: "netlify", ...opts });
const proxied = (ip = "203.0.113.7", signature = sign()) => ({ "X-Nf-Sign": signature, "X-Nf-Client-Connection-Ip": ip, "X-Forwarded-For": ip });

async function login(headers = {}) {
  const res = await fetch(`${t.base}/api/survey/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ email: "proxy@dove.test", password: PASSWORD }),
  });
  const data = await res.json();
  const value = ((res.headers.get("set-cookie") || "").match(new RegExp(`${SESSION_COOKIE}=([^;]*)`)) || [])[1];
  return { status: res.status, data, session: value ? { cookie: `${SESSION_COOKIE}=${value}`, csrf: data.csrfToken, value } : null };
}

before(async () => {
  t = await startTestServer();
  await AdminUser.create({ name: "Proxy Admin", email: "proxy@dove.test", role: "super_admin", passwordHash: await bcrypt.hash(PASSWORD, 4) });
});
after(async () => {
  config.proxySecret = "";
  await t?.close();
});

describe("without SURVEY_PROXY_SECRET (local development, tests)", () => {
  test("requests are handled directly and Netlify headers are ignored", async () => {
    const health = await t.api("GET", "/api/survey/public/health", { headers: proxied() });
    assert.equal(health.data.via, "direct");
    assert.equal((await login()).status, 200);
  });
});

describe("with SURVEY_PROXY_SECRET (production)", () => {
  before(() => {
    config.proxySecret = SECRET;
  });
  after(() => {
    config.proxySecret = "";
  });

  test("sign-in and dashboard requests must come through the signed proxy", async () => {
    const direct = await login();
    assert.equal(direct.status, 403);
    assert.equal(direct.data.code, "PROXY_REQUIRED");
    assert.equal((await t.api("GET", "/api/survey/admin/overview")).data.code, "PROXY_REQUIRED");
    assert.equal((await t.api("GET", "/api/survey/auth/me")).data.code, "PROXY_REQUIRED");
    const ok = await login(proxied());
    assert.equal(ok.status, 200);
    assert.ok(ok.session?.value, "the session cookie is set through the proxy");
  });

  test("forged, wrong-secret, expired and unsigned (alg none) signatures are refused", async () => {
    const none = `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ iss: "netlify" })).toString("base64url")}.`;
    for (const signature of [sign("another-secret-that-is-long-enough-123"), sign(SECRET, { expiresIn: -10 }), sign(SECRET, { issuer: "someone-else" }), none, "garbage"]) {
      const res = await login({ "X-Nf-Sign": signature, "X-Nf-Client-Connection-Ip": "198.51.100.1" });
      assert.equal(res.status, 403, signature.slice(0, 20));
      assert.equal(res.data.code, "PROXY_REQUIRED");
    }
  });

  test("a valid session cookie can't be used outside the proxy", async () => {
    const { session } = await login(proxied());
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: session, headers: proxied() })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: session })).data.code, "PROXY_REQUIRED");
    assert.equal((await t.api("POST", "/api/survey/admin/recipients", { token: session, body: { audience: "client", name: "Direct Call", email: "direct@example.org", tags: [] } })).data.code, "PROXY_REQUIRED");
  });

  test("the visitor's IP comes from Netlify only when the request is signed", async () => {
    const { session } = await login(proxied("203.0.113.42"));
    const doc = await AdminSession.findOne({}).sort({ createdAt: -1 }).lean();
    assert.equal(doc.ip, "203.0.113.42");
    assert.ok(await AuditLog.exists({ action: "auth.login", ip: "203.0.113.42" }));
    assert.ok(session);
    // Spoofed header without a valid signature: ignored.
    const spoof = await t.api("GET", "/api/survey/public/health", { headers: { "X-Nf-Client-Connection-Ip": "198.51.100.99", "X-Nf-Sign": "garbage" } });
    assert.equal(spoof.data.via, "direct");
    const signed = await t.api("GET", "/api/survey/public/health", { headers: proxied() });
    assert.equal(signed.data.via, "netlify-signed");
  });

  test("public survey pages work both directly and through the proxy", async () => {
    assert.equal((await t.api("GET", "/api/survey/public/surveys/client")).status, 200);
    assert.equal((await t.api("GET", "/api/survey/public/surveys/client", { headers: proxied() })).status, 200);
  });

  test("logout, CSRF and re-authentication still apply through the proxy", async () => {
    const { session } = await login(proxied());
    const noCsrf = await t.api("POST", "/api/survey/admin/recipients", { token: { ...session, csrf: "" }, headers: { ...proxied(), "X-CSRF-Token": "" }, body: { audience: "client", name: "Csrf Test", email: "c@example.org", tags: [] } });
    assert.equal(noCsrf.data.code, "CSRF_REJECTED");
    const users = await t.api("POST", "/api/survey/admin/users", { token: session, headers: proxied(), body: { name: "Need Password", email: "np@dove.test" } });
    assert.equal(users.data.code, "REAUTH_REQUIRED");
    assert.equal((await t.api("POST", "/api/survey/auth/logout", { token: session, headers: proxied() })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: session, headers: proxied() })).status, 401);
  });
});
