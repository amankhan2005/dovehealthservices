// Shared test harness: in-memory MongoDB + the real Express app on a random port.
import crypto from "node:crypto";

process.env.NODE_ENV = "test";
process.env.SURVEY_JWT_SECRET = crypto.randomBytes(48).toString("hex");
process.env.SURVEY_DATA_ENCRYPTION_KEY = crypto.randomBytes(32).toString("base64");
process.env.SURVEY_DATA_HASH_KEY = crypto.randomBytes(32).toString("base64");
process.env.SURVEY_EMAIL_TRANSPORT = "memory";
// Website appointment emails are captured in memory too (never sent).
process.env.APPOINTMENT_EMAIL_TRANSPORT = "memory";
process.env.SURVEY_SCHEDULER_ENABLED = "false";
process.env.SURVEY_PUBLIC_URL = "https://site.test/survey";
process.env.RESEND_WEBHOOK_SECRET = `whsec_${crypto.randomBytes(24).toString("base64")}`;
process.env.SURVEY_MAX_LOGIN_ATTEMPTS = "5";
// Every test request comes from 127.0.0.1, so its per-IP sign-in budget is raised here; the
// throttle tests restore the production value (50) for themselves.
process.env.SURVEY_LOGIN_IP_LIMIT = "1000";
// Feature suites submit the same email repeatedly; the duplicate guards are tested on their own.
process.env.SURVEY_RESUBMIT_HOURS = "0";
process.env.SURVEY_LINK_RESEND_HOURS = "0";
// Existing website settings, set explicitly so tests never pick up real values:
// an empty Resend key guarantees the website's mailer cannot send anything.
process.env.RESEND_API_KEY = "";
// The website content tool's credentials (x-admin-user / x-admin-pass) — never the Admin Panel's.
process.env.ADMIN_USER = "site-admin-test";
process.env.ADMIN_PASS = "site-admin-pass-test-123";
// The website's notification inbox (contact form, appointment requests). Not an Admin Panel
// account: the Super Admin below is a different address, created by the seed script's function.
process.env.ADMIN_EMAIL = "team-inbox@test.invalid";
// No longer read by the Admin Panel (the seed tests set it to show nothing is created from it).
delete process.env.SUPER_ADMIN_BOOTSTRAP_PASSWORD;
process.env.RECEIVER_EMAIL = "receiver@test.invalid";
// Employee survey links (invitations, "Send survey link") point to the employee portal.
// A test file can set its own value (or "") before importing this module.
process.env.EMPLOYEE_PORTAL_URL ??= "https://employee.site.test";

// The Super Admin, created by seedSuperAdmin (npm run seed:super-admin) with SEED_PASSWORD as
// its temporary password, after the first sign-in replaced it with ADMIN.password
// (startTestServer does both steps). Deliberately different from the website tool's ADMIN_PASS.
export const ADMIN = { email: "admin@test.invalid", password: "Lantern-Quorum-Test-2741" };
export const SEED_PASSWORD = "Seeded-Orchid-Test-5183";
export const WEBSITE_TOOL = { user: process.env.ADMIN_USER, pass: process.env.ADMIN_PASS };

const { MongoMemoryServer } = await import("mongodb-memory-server-core");
const { SESSION_COOKIE } = await import("../config.js");
const { default: mongoose } = await import("mongoose");
const { createApp } = await import("../../app.js");
const { initSurvey } = await import("../index.js");
const { issueFormToken } = await import("../services/spamGuard.js");

// What the website's forms send with a request (a form token fetched a minute earlier and the
// right answer to its security question). Tests of direct API calls simply leave it out.
export function formProof(form = "book", { issuedMsAgo = 60_000 } = {}) {
  const { token, challenge } = issueFormToken({ form, now: new Date(Date.now() - issuedMsAgo) });
  return { formToken: token, captchaAnswer: String(challenge.op === "+" ? challenge.a + challenge.b : challenge.a - challenge.b) };
}

// What the mandatory first password change does to the seeded Super Admin account.
export async function completeSuperAdminFirstSignIn(password = ADMIN.password) {
  const { AdminUser } = await import("../models/index.js");
  const { hashPassword } = await import("../lib/passwords.js");
  const now = new Date();
  await AdminUser.updateOne(
    { email: ADMIN.email, role: "super_admin" },
    { $set: { passwordHash: await hashPassword(password), mustChangePassword: false, tempPasswordExpiresAt: null, tempPasswordSource: "", status: "active", active: true, activatedAt: now, passwordChangedAt: now } }
  );
}

export async function startTestServer() {
  const mongo = await MongoMemoryServer.create(
    process.env.MONGOMS_SYSTEM_BINARY ? {} : { binary: { version: "8.2.6" } }
  );
  await mongoose.connect(mongo.getUri());
  await initSurvey({ scheduler: false });
  // Make sure unique indexes exist before tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  // The one-time seed (what npm run seed:super-admin does), then the first sign-in's forced
  // password change (choosing ADMIN.password).
  const { seedSuperAdmin } = await import("../services/adminAccounts.js");
  await seedSuperAdmin({ email: ADMIN.email, name: "Super Admin", password: SEED_PASSWORD });
  await completeSuperAdminFirstSignIn();
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  // `token` is either a session from signIn() — sent the way a browser would: the
  // HttpOnly cookie plus, on state-changing requests, the X-CSRF-Token header — or
  // a raw string, sent as the session cookie's value (for forged/legacy tokens).
  async function api(method, path, { token, body, headers = {}, raw } = {}) {
    const session = token && typeof token === "object" ? token : null;
    const cookie = session ? session.cookie : token ? `${SESSION_COOKIE}=${token}` : null;
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined && !raw ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...(session && method !== "GET" ? { "X-CSRF-Token": session.csrf } : {}),
        ...headers,
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const type = res.headers.get("content-type") || "";
    const data = type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
    // Sessions signed in with { autoReauth: true } behave like the dashboard: when the
    // API asks for the password, confirm it and retry once with the one-time token.
    if (res.status === 403 && data?.code === "REAUTH_REQUIRED" && session?.reauthPassword && !headers["X-Reauth-Token"]) {
      const step = await api("POST", "/api/survey/auth/reauth", { token: { ...session, reauthPassword: null }, body: { password: session.reauthPassword } });
      return api(method, path, { token, body, raw, headers: { ...headers, "X-Reauth-Token": step.data.reauthToken } });
    }
    return { status: res.status, data, headers: res.headers };
  }

  async function close() {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongo.stop();
  }

  // Signs in (password, then the 2FA code if asked) and returns the browser-side
  // session: { cookie, value, csrf, data, setCookie }.
  async function signIn(email, password, { code, autoReauth = false } = {}) {
    let res = await fetch(`${base}/api/survey/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    let data = await res.json();
    if (data.twoFactorRequired) {
      if (!code) return { status: res.status, data };
      res = await fetch(`${base}/api/survey/auth/login/2fa`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ challenge: data.challenge, code: typeof code === "function" ? code() : code }) });
      data = await res.json();
    }
    const setCookie = res.headers.get("set-cookie") || "";
    const value = (setCookie.match(new RegExp(`${SESSION_COOKIE}=([^;]*)`)) || [])[1] || "";
    return { status: res.status, data, setCookie, value, cookie: `${SESSION_COOKIE}=${value}`, csrf: data.csrfToken, reauthPassword: autoReauth ? password : null };
  }

  const signInAdmin = (opts) => signIn(ADMIN.email, ADMIN.password, opts);

  // Surveys as a respondent sees them. The client survey is public (its API is used as
  // is). The employee survey is no longer public — employees answer it in the employee
  // portal after Google sign-in — so tests about questions, analytics, exports and
  // campaigns read and store employee responses through the same services the API uses,
  // the way earlier (pre-portal) employee responses were stored.
  async function getSurvey(type) {
    if (type !== "employee") return api("GET", `/api/survey/public/surveys/${type}`);
    const { Survey } = await import("../models/index.js");
    const { activeQuestions, publicQuestion, COMMENT_MAX } = await import("../services/responses.js");
    const survey = await Survey.findOne({ type }).lean();
    const questions = await activeQuestions(type);
    return {
      status: 200,
      data: {
        ok: true,
        survey: { type, title: survey.title, intro: survey.intro, privacyNotice: survey.privacyNotice, sensitiveConcernsNotice: survey.sensitiveConcernsNotice, thankYouMessage: survey.thankYouMessage, commentMaxLength: COMMENT_MAX },
        questions: questions.map((q) => publicQuestion(q, survey)),
      },
    };
  }

  async function submitSurvey(type, body = {}) {
    if (type !== "employee") return api("POST", `/api/survey/public/surveys/${type}/responses`, { body });
    const { Invitation, Recipient } = await import("../models/index.js");
    const { activeQuestions, createResponse, validateAnswers } = await import("../services/responses.js");
    const { hashToken } = await import("../lib/crypto.js");
    const errors = {};
    if (typeof body.name !== "string" || body.name.trim().length < 2) errors.name = "Please enter your full name.";
    if (typeof body.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email.trim())) errors.email = "Please enter a valid email address.";
    if (body.consent !== true) errors.consent = "Please confirm you have read the privacy notice.";
    const { answers, errors: answerErrors } = validateAnswers(await activeQuestions(type), body.answers || {});
    if (Object.keys(answerErrors).length) errors.answers = answerErrors;
    if (Object.keys(errors).length) return { status: 400, data: { ok: false, errors } };
    const invitation = body.inviteToken ? await Invitation.findOne({ tokenHash: hashToken(body.inviteToken) }) : null;
    const response = await createResponse({ surveyType: type, answers, comment: body.comment || "", name: body.name, email: body.email, invitation });
    if (invitation) {
      const now = new Date();
      await Invitation.updateOne({ _id: invitation._id, completedAt: null }, { $set: { completedAt: now, response: response._id, openedAt: invitation.openedAt || now } });
      await Recipient.updateOne({ _id: invitation.recipient }, { $set: { lastCompletedAt: now } });
    }
    return { status: 201, data: { ok: true, id: String(response._id) } };
  }

  return { base, api, signIn, signInAdmin, getSurvey, submitSurvey, close, mongoUri: mongo.getUri() };
}
