// Employee area (the website's /employee page): Google-only sign-in restricted to the company domain, private
// employee sessions, the per-form 15-day submission rule, and Super Admin review.
// Google is replaced by a local stand-in (fake-google.js); test identities use the
// reserved "dove-staff.test" domain.
import { CLIENT_ID, COMPANY_DOMAIN } from "./use-employee-env.js";
import { startTestServer } from "./helpers.js";
import { startFakeGoogle } from "./fake-google.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { EMPLOYEE_OAUTH_COOKIE, EMPLOYEE_SESSION_COOKIE, SESSION_COOKIE } from "../config.js";
import { AuditLog, EmployeeAccount, EmployeeForm, EmployeeFormState, EmployeeSession, EmployeeSubmission, Response, Survey } from "../models/index.js";
import { clock } from "../services/employeeForms.js";
import { resetGoogleKeyCache } from "../lib/googleOidc.js";

let t;
let google;
let admin;
const realNow = clock.now;
const REDIRECT_URI = "https://employee.site.test/api/survey/employee/auth/google/callback";

before(async () => {
  google = await startFakeGoogle({ clientId: CLIENT_ID, clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET, redirectUri: REDIRECT_URI });
  process.env.GOOGLE_OAUTH_TEST_BASE = google.base;
  resetGoogleKeyCache();
  t = await startTestServer();
  admin = await t.signInAdmin({ autoReauth: true });
});
after(async () => {
  clock.now = realNow;
  await t?.close();
  await google?.close();
});

// ---------------------------------------------------------------- helpers

const cookieValue = (res, name) => {
  for (const c of res.headers.getSetCookie()) {
    if (c.startsWith(`${name}=`)) return decodeURIComponent(c.slice(name.length + 1).split(";")[0]);
  }
  return null;
};
const setCookieLine = (res, name) => res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`)) || "";

let seq = 0;
const staff = (extra = {}) => {
  seq += 1;
  return { sub: `google-sub-${seq}`, email: `person${seq}@${COMPANY_DOMAIN}`, email_verified: true, hd: COMPANY_DOMAIN, name: `Test Person ${seq}`, ...extra };
};

// Runs the whole round trip: start → (Google) → callback. `tamper` breaks one step.
async function googleSignIn(claims, tamper = {}) {
  const start = await fetch(`${t.base}/api/survey/employee/auth/google/start`, { redirect: "manual" });
  assert.equal(start.status, 302);
  const to = new URL(start.headers.get("location"));
  const oauth = cookieValue(start, EMPLOYEE_OAUTH_COOKIE);
  const state = to.searchParams.get("state");
  const code = google.issueCode({
    challenge: tamper.challenge ?? to.searchParams.get("code_challenge"),
    nonce: tamper.nonce ?? to.searchParams.get("nonce"),
    claims,
    signWith: tamper.signWith,
  });
  const cb = await fetch(`${t.base}/api/survey/employee/auth/google/callback?code=${code}&state=${encodeURIComponent(tamper.state ?? state)}`, {
    redirect: "manual",
    headers: tamper.noCookie ? {} : { Cookie: `${EMPLOYEE_OAUTH_COOKIE}=${encodeURIComponent(oauth)}` },
  });
  const session = cookieValue(cb, EMPLOYEE_SESSION_COOKIE);
  const result = { start, startUrl: to, res: cb, location: cb.headers.get("location"), cookie: session ? `${EMPLOYEE_SESSION_COOKIE}=${encodeURIComponent(session)}` : null };
  if (result.cookie) {
    const me = await emp("GET", "/me", { cookie: result.cookie });
    result.csrf = me.data.csrfToken;
    result.me = me.data;
  }
  return result;
}

async function emp(method, path, { cookie, csrf, body, headers = {} } = {}) {
  const res = await fetch(`${t.base}/api/survey/employee${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function validAnswers(session, key = "employee-feedback") {
  const { data } = await emp("GET", `/forms/${key}`, session);
  const answers = {};
  for (const q of data.questions) {
    if (!q.required) continue;
    answers[q.id] = q.type === "rating" ? 4 : q.type === "single_choice" ? q.options[0].value : q.type === "multi_choice" ? [q.options[0].value] : "Fine.";
  }
  return answers;
}

const submit = async (session, key = "employee-feedback", answers) =>
  emp("POST", `/forms/${key}/submissions`, { ...session, body: { answers: answers || (await validAnswers(session, key)), comment: "Test comment", consent: true } });

const at = (iso) => () => new Date(iso);

// ---------------------------------------------------------------- sign-in

describe("Google sign-in", () => {
  test("the portal is configured and start redirects to Google with state, nonce and PKCE", async () => {
    assert.deepEqual((await emp("GET", "/config")).data, { ok: true, enabled: true, workspaceRequired: true });
    const start = await fetch(`${t.base}/api/survey/employee/auth/google/start`, { redirect: "manual" });
    const to = new URL(start.headers.get("location"));
    assert.equal(to.origin + to.pathname, `${google.base}/auth`);
    assert.equal(to.searchParams.get("client_id"), CLIENT_ID);
    assert.equal(to.searchParams.get("redirect_uri"), REDIRECT_URI);
    assert.equal(to.searchParams.get("scope"), "openid email profile");
    assert.equal(to.searchParams.get("code_challenge_method"), "S256");
    assert.equal(to.searchParams.get("hd"), COMPANY_DOMAIN);
    for (const p of ["state", "nonce", "code_challenge"]) assert.ok(to.searchParams.get(p)?.length >= 32, p);
    assert.ok(!to.search.includes("client_secret") && !to.search.includes("test-client-secret"), "secret never sent to the browser");
    const c = setCookieLine(start, EMPLOYEE_OAUTH_COOKIE);
    assert.match(c, /^__Host-dove_employee_oauth=/);
    assert.match(c, /HttpOnly/);
    assert.match(c, /SameSite=Lax/);
    assert.match(c, /Secure/);
    assert.match(c, /Max-Age=600/);
  });

  test("a verified company account signs in and gets a secure session", async () => {
    const who = staff({ name: "Jamie Rivera", given_name: "Jamie", family_name: "Rivera" });
    const r = await googleSignIn(who);
    assert.equal(r.res.status, 303);
    assert.equal(r.location, "https://employee.site.test/?signed_in=1");
    const c = setCookieLine(r.res, EMPLOYEE_SESSION_COOKIE);
    assert.match(c, /^__Host-dove_employee_session=/);
    assert.match(c, /HttpOnly/);
    assert.match(c, /SameSite=Strict/);
    assert.match(c, /Secure/);
    assert.match(c, /Path=\//);
    assert.ok(!/Domain=/i.test(c), "host-only cookie");
    assert.ok(cookieValue(r.res, EMPLOYEE_OAUTH_COOKIE) === "", "the one-time OAuth cookie is cleared");
    assert.equal(r.me.employee.name, "Jamie Rivera");
    assert.equal(r.me.employee.givenName, "Jamie", "Google's verified first name, for the welcome toast");
    assert.equal(r.me.employee.email, who.email);
    assert.ok(r.me.csrfToken);
    const account = await EmployeeAccount.findOne({ googleSub: who.sub }).select("+emailEnc").lean();
    assert.ok(account.emailEnc.startsWith("v1:") && !JSON.stringify(account).includes(who.email), "email stored encrypted");
    assert.ok(await AuditLog.exists({ action: "employee.login", targetId: String(account._id) }));
  });

  test("the email is normalised: upper case from Google still matches the company domain", async () => {
    const who = staff();
    const r = await googleSignIn({ ...who, email: who.email.toUpperCase(), hd: COMPANY_DOMAIN.toUpperCase() });
    assert.ok(r.cookie);
    assert.equal(r.me.employee.email, who.email);
  });

  test("an email Google hasn't verified is refused", async () => {
    for (const v of [false, undefined, "false"]) {
      const who = staff({ email_verified: v });
      const r = await googleSignIn(who);
      assert.equal(r.location, "https://employee.site.test/?error=unverified");
      assert.equal(r.cookie, null);
      assert.equal(await EmployeeAccount.exists({ googleSub: who.sub }), null);
    }
    assert.ok(await AuditLog.exists({ action: "employee.login_rejected", "details.reason": "email_not_verified" }));
  });

  test("personal accounts are refused", async () => {
    for (const email of ["someone@gmail.com", "someone@yahoo.com", "someone@outlook.com", "someone@icloud.com"]) {
      const r = await googleSignIn(staff({ email, hd: undefined }));
      assert.equal(r.location, "https://employee.site.test/?error=domain", email);
      assert.equal(r.cookie, null, email);
    }
    const log = await AuditLog.findOne({ action: "employee.login_rejected", "details.domain": "gmail.com" }).lean();
    assert.ok(log && !JSON.stringify(log).includes("someone@"), "the personal address isn't recorded");
  });

  test("lookalike and malformed domains are refused (exact domain match, no suffix tricks)", async () => {
    const bad = [
      `jane@evil-${COMPANY_DOMAIN}`,
      `jane@${COMPANY_DOMAIN}.evil.com`,
      `jane@staff.${COMPANY_DOMAIN}`,
      `jane@${COMPANY_DOMAIN}.`,
      `jane@${COMPANY_DOMAIN.replace("o", "0")}`,
      `jane@${COMPANY_DOMAIN.replace("o", "о")}`, // Cyrillic "о"
      `jane@${COMPANY_DOMAIN.replace("d", "ｄ")}`, // full-width "ｄ"
      `Kate@${COMPANY_DOMAIN}`, // Kelvin sign lowercases to "k"
      `jane@${COMPANY_DOMAIN}@gmail.com`,
      `jane%${COMPANY_DOMAIN}@gmail.com`,
      `@${COMPANY_DOMAIN}`,
      `jane @${COMPANY_DOMAIN}`,
    ];
    for (const email of bad) {
      const r = await googleSignIn(staff({ email, hd: COMPANY_DOMAIN }));
      assert.equal(r.cookie, null, email);
      assert.match(r.location, /employee\.site\.test\/\?error=domain$/, email);
    }
  });

  test("a company address without Google Workspace management is refused", async () => {
    const noHd = await googleSignIn(staff({ hd: undefined }));
    assert.equal(noHd.location, "https://employee.site.test/?error=workspace");
    const otherHd = await googleSignIn(staff({ hd: "gmail.com" }));
    assert.equal(otherHd.location, "https://employee.site.test/?error=workspace");
  });

  test("the browser can't supply its own identity: forged state, nonce, PKCE, signature or audience fail", async () => {
    const cases = [
      [{ state: "forged-state-value-xxxxxxxxxxxxxxxxxxxxxxx" }, "expired"],
      [{ noCookie: true }, "expired"],
      [{ nonce: "replayed-nonce-xxxxxxxxxxxxxxxxxxxxxxxxxx" }, "google"],
      [{ challenge: "different-challenge" }, "google"],
      [{ signWith: "rogue" }, "google"],
    ];
    for (const [tamper, error] of cases) {
      const r = await googleSignIn(staff(), tamper);
      assert.equal(r.cookie, null, JSON.stringify(tamper));
      assert.equal(r.location, `https://employee.site.test/?error=${error}`, JSON.stringify(tamper));
    }
    for (const claims of [{ aud: "someone-elses-client" }, { iss: "https://evil.example" }, { exp: Math.floor(Date.now() / 1000) - 3600 }, { sub: "" }]) {
      const r = await googleSignIn(staff(claims));
      assert.equal(r.cookie, null, JSON.stringify(claims));
      assert.equal(r.location, "https://employee.site.test/?error=google", JSON.stringify(claims));
    }
    // No email can be posted to the API: there is no such endpoint.
    for (const path of ["/auth/login", "/auth/google", "/auth/google/callback"]) {
      const res = await emp("POST", path, { body: { email: `boss@${COMPANY_DOMAIN}`, email_verified: true } });
      assert.ok([404, 405].includes(res.status) || res.status >= 400, path);
      assert.ok(!res.data?.csrfToken, path);
    }
  });

  test("a user who cancels at Google is sent back with a clear message", async () => {
    const start = await fetch(`${t.base}/api/survey/employee/auth/google/start`, { redirect: "manual" });
    const oauth = cookieValue(start, EMPLOYEE_OAUTH_COOKIE);
    const cb = await fetch(`${t.base}/api/survey/employee/auth/google/callback?error=access_denied&state=x`, { redirect: "manual", headers: { Cookie: `${EMPLOYEE_OAUTH_COOKIE}=${oauth}` } });
    assert.equal(cb.headers.get("location"), "https://employee.site.test/?error=cancelled");
  });
});

// ---------------------------------------------------------------- sessions

describe("employee sessions", () => {
  test("every employee API needs a session; changes need the CSRF token and the portal's origin", async () => {
    for (const [m, p] of [["GET", "/me"], ["GET", "/forms"], ["GET", "/forms/employee-feedback"], ["POST", "/forms/employee-feedback/submissions"], ["GET", "/resources"]]) {
      const r = await emp(m, p, { body: m === "POST" ? {} : undefined });
      assert.equal(r.status, 401, `${m} ${p}`);
    }
    const s = await googleSignIn(staff());
    const noCsrf = await emp("POST", "/forms/employee-feedback/submissions", { cookie: s.cookie, body: {} });
    assert.equal(noCsrf.data.code, "CSRF_REJECTED");
    const foreign = await emp("POST", "/auth/logout", { cookie: s.cookie, csrf: s.csrf, headers: { Origin: "https://evil.example" } });
    assert.equal(foreign.data.code, "ORIGIN_REJECTED");
    // The main website's origin isn't the employee portal: refused as well.
    const mainSite = await emp("POST", "/forms/employee-feedback/submissions", { cookie: s.cookie, csrf: s.csrf, headers: { Origin: "https://site.test" }, body: {} });
    assert.equal(mainSite.data.code, "ORIGIN_REJECTED");
    const ok = await emp("POST", "/auth/logout", { cookie: s.cookie, csrf: s.csrf, headers: { Origin: "https://employee.site.test" } });
    assert.equal(ok.status, 200);
  });

  test("the staff forms with QR codes (former password area) need a signed-in employee", async () => {
    assert.equal((await emp("GET", "/resources")).status, 401);
    const s = await googleSignIn(staff());
    const r = await emp("GET", "/resources", s);
    assert.equal(r.status, 200);
    assert.equal(r.data.forms.length, 7);
    assert.ok(r.data.forms.every((f) => f.title && f.url.startsWith("https://")));
    assert.equal((await t.api("POST", "/api/employee/access", { body: { password: "x" } })).status, 404, "password route removed");
  });

  test("logout ends the session on the server", async () => {
    const s = await googleSignIn(staff());
    const out = await fetch(`${t.base}/api/survey/employee/auth/logout`, { method: "POST", headers: { Cookie: s.cookie, "X-CSRF-Token": s.csrf } });
    assert.equal(out.status, 200);
    assert.match(setCookieLine(out, EMPLOYEE_SESSION_COOKIE), /Max-Age=0/);
    assert.equal((await emp("GET", "/me", { cookie: s.cookie })).status, 401, "the old cookie no longer works");
    assert.ok(await EmployeeSession.exists({ tokenId: { $exists: true }, revokedAt: { $ne: null } }));
  });

  test("employee and admin sessions are separate: neither opens the other's API", async () => {
    const s = await googleSignIn(staff());
    assert.equal((await t.api("GET", "/api/survey/admin/employee-portal/overview", { token: s.cookie.split("=").slice(1).join("=") })).status, 401);
    const empAsAdmin = await fetch(`${t.base}/api/survey/admin/employee-portal/submissions`, { headers: { Cookie: s.cookie.replace(EMPLOYEE_SESSION_COOKIE, SESSION_COOKIE) } });
    assert.equal(empAsAdmin.status, 401);
    const adminAsEmp = await emp("GET", "/me", { cookie: admin.cookie.replace(SESSION_COOKIE, EMPLOYEE_SESSION_COOKIE) });
    assert.equal(adminAsEmp.status, 401);
    assert.equal((await emp("GET", "/me", { cookie: admin.cookie })).status, 401);
  });
});

// ---------------------------------------------------------------- forms & the 15-day rule

describe("employee forms and the 15-day rule", () => {
  test("the dashboard lists the Employee Feedback Survey with the existing questions", async () => {
    const s = await googleSignIn(staff());
    const { data } = await emp("GET", "/forms", s);
    const fb = data.forms.find((f) => f.key === "employee-feedback");
    assert.equal(fb.status, "available");
    assert.equal(fb.cooldownDays, 15);
    assert.deepEqual(data.history, []);
    const form = (await emp("GET", "/forms/employee-feedback", s)).data;
    const pub = (await t.getSurvey("employee")).data;
    assert.deepEqual(form.questions.map((q) => q.prompt), pub.questions.map((q) => q.prompt), "same questions as the employee survey");
    assert.ok(form.privacyNotice);
  });

  test("submit once; blocked until the 15th day after; allowed again from midnight that day", async () => {
    const s = await googleSignIn(staff());
    clock.now = at("2026-12-11T15:00:00Z"); // 10:00 on 11 December in New York
    try {
      const first = await submit(s);
      assert.equal(first.status, 201, JSON.stringify(first.data));
      assert.equal(first.data.form.status, "cooldown");
      assert.equal(first.data.form.nextEligibleDate, "2026-12-26");

      const again = await submit(s);
      assert.equal(again.status, 409);
      assert.equal(again.data.code, "COOLDOWN_ACTIVE");
      assert.match(again.data.message, /2026-12-26/);

      clock.now = at("2026-12-26T04:59:00Z"); // 23:59 on 25 December in New York
      assert.equal((await submit(s)).status, 409);
      const listed = (await emp("GET", "/forms", s)).data.forms.find((f) => f.key === "employee-feedback");
      assert.equal(listed.status, "cooldown");
      assert.equal(listed.daysUntilEligible, 1);

      clock.now = at("2026-12-26T05:00:00Z"); // midnight starting 26 December in New York
      assert.equal((await emp("GET", "/forms", s)).data.forms.find((f) => f.key === "employee-feedback").status, "available");
      const second = await submit(s);
      assert.equal(second.status, 201);
      assert.equal(second.data.form.nextEligibleDate, "2027-01-10");

      // Both cycles are kept.
      const employee = await EmployeeAccount.findOne({ googleSub: `google-sub-${seq}` }).lean();
      assert.equal(await EmployeeSubmission.countDocuments({ employee: employee._id }), 2);
      assert.equal(await Response.countDocuments({ employeeAccount: employee._id, source: "employee_portal", surveyType: "employee" }), 2);
      const history = (await emp("GET", "/forms", s)).data.history;
      assert.equal(history.length, 2);
    } finally {
      clock.now = realNow;
    }
  });

  test("a name or email sent by the browser is ignored: the verified Google identity is stored", async () => {
    const who = staff({ name: "Avery Verified" });
    const s = await googleSignIn(who);
    const res = await emp("POST", "/forms/employee-feedback/submissions", {
      ...s,
      body: { answers: await validAnswers(s), consent: true, name: "Someone Else", email: `boss@${COMPANY_DOMAIN}`, employee: "000000000000000000000000" },
    });
    assert.equal(res.status, 201);
    const stored = await Response.findOne({ _id: (await EmployeeSubmission.findById(res.data.id).lean()).response }).select("+emailEnc").lean();
    assert.equal(stored.respondentName, "Avery Verified");
    assert.equal(stored.emailMasked.split("@")[1], COMPANY_DOMAIN);
    assert.ok(!stored.emailMasked.startsWith("bos"), "not the address the browser sent");
    const account = await EmployeeAccount.findOne({ googleSub: who.sub }).lean();
    assert.equal(String(stored.employeeAccount), String(account._id));
  });

  test("the rule follows the employee, not the browser: a new session can't submit again", async () => {
    const who = staff();
    const a = await googleSignIn(who);
    assert.equal((await submit(a)).status, 201);
    await emp("POST", "/auth/logout", a);
    const b = await googleSignIn(who);
    assert.equal(b.me.employee.email, who.email);
    const blocked = await submit(b);
    assert.equal(blocked.status, 409);
    assert.equal(blocked.data.code, "COOLDOWN_ACTIVE");
  });

  test("parallel submissions create exactly one response", async () => {
    const s = await googleSignIn(staff());
    const answers = await validAnswers(s);
    const results = await Promise.all(Array.from({ length: 8 }, () => submit(s, "employee-feedback", answers)));
    const statuses = results.map((r) => r.status).sort();
    assert.equal(statuses.filter((x) => x === 201).length, 1, JSON.stringify(statuses));
    assert.equal(statuses.filter((x) => x === 409).length, 7);
    const employee = await EmployeeAccount.findOne({ googleSub: `google-sub-${seq}` }).lean();
    assert.equal(await EmployeeSubmission.countDocuments({ employee: employee._id }), 1);
    assert.equal(await Response.countDocuments({ employeeAccount: employee._id }), 1);
  });

  test("each form has its own cooldown; one-time forms accept a single submission", async () => {
    await EmployeeForm.create({ key: "wellbeing-check", name: "Wellbeing Check", questionSet: "employee", cooldownDays: 7, order: 20 });
    await EmployeeForm.create({ key: "onboarding-form", name: "Onboarding Form", questionSet: "employee", recurrence: "once", order: 30 });
    try {
      const s = await googleSignIn(staff());
      assert.equal((await submit(s, "employee-feedback")).status, 201);
      const forms = (await emp("GET", "/forms", s)).data.forms;
      assert.equal(forms.find((f) => f.key === "employee-feedback").status, "cooldown");
      assert.equal(forms.find((f) => f.key === "wellbeing-check").status, "available", "another form isn't blocked");
      assert.equal((await submit(s, "wellbeing-check")).status, 201);
      assert.equal((await submit(s, "onboarding-form")).status, 201);
      const once = await submit(s, "onboarding-form");
      assert.equal(once.status, 409);
      assert.equal(once.data.code, "FORM_COMPLETED");
      assert.equal((await emp("GET", "/forms", s)).data.forms.find((f) => f.key === "onboarding-form").status, "completed");
    } finally {
      await EmployeeForm.deleteMany({ key: { $in: ["wellbeing-check", "onboarding-form"] } });
    }
  });

  test("answers are validated, and a failed attempt doesn't use up the cycle", async () => {
    const s = await googleSignIn(staff());
    const missing = await emp("POST", "/forms/employee-feedback/submissions", { ...s, body: { answers: {}, consent: true } });
    assert.equal(missing.status, 400);
    assert.ok(Object.keys(missing.data.errors.answers).length > 0);
    const noConsent = await emp("POST", "/forms/employee-feedback/submissions", { ...s, body: { answers: await validAnswers(s) } });
    assert.equal(noConsent.status, 400);
    assert.equal((await submit(s)).status, 201, "still allowed after the failed attempts");
  });

  test("a switched-off form disappears and can't be submitted", async () => {
    const s = await googleSignIn(staff());
    await EmployeeForm.updateOne({ key: "employee-feedback" }, { $set: { active: false } });
    try {
      assert.ok(!(await emp("GET", "/forms", s)).data.forms.some((f) => f.key === "employee-feedback"));
      assert.equal((await emp("GET", "/forms/employee-feedback", s)).status, 404);
      const r = await submit(s, "employee-feedback", {});
      assert.ok([404, 409].includes(r.status));
    } finally {
      await EmployeeForm.updateOne({ key: "employee-feedback" }, { $set: { active: true } });
    }
  });

  test("the Surveys page switch for the employee survey also closes it in the portal", async () => {
    const s = await googleSignIn(staff());
    await Survey.updateOne({ type: "employee" }, { $set: { active: false } });
    try {
      assert.equal((await t.api("GET", "/api/survey/public/surveys/employee")).status, 404, "never public");
      assert.ok(!(await emp("GET", "/forms", s)).data.forms.some((f) => f.key === "employee-feedback"));
      assert.equal((await emp("GET", "/forms/employee-feedback", s)).status, 404);
      assert.ok([404, 409].includes((await submit(s, "employee-feedback", {})).status));
    } finally {
      await Survey.updateOne({ type: "employee" }, { $set: { active: true } });
    }
    assert.equal((await submit(s)).status, 201, "open again once switched back on");
  });

  test("an employee only ever sees their own history", async () => {
    const a = await googleSignIn(staff({ name: "Alex Private" }));
    const b = await googleSignIn(staff({ name: "Blair Other" }));
    assert.equal((await submit(a)).status, 201);
    const bView = await emp("GET", "/forms", b);
    assert.deepEqual(bView.data.history, []);
    assert.equal(bView.data.forms.find((f) => f.key === "employee-feedback").status, "available");
    assert.ok(!JSON.stringify(bView.data).includes("Alex Private"));
    // No employee endpoint returns other people's submissions or answers.
    const subId = (await EmployeeSubmission.findOne({}).sort({ _id: -1 }).lean())._id;
    for (const p of [`/submissions/${subId}`, `/forms/employee-feedback/submissions`, `/history`]) {
      const r = await emp("GET", p, b);
      assert.ok(r.status === 404 || r.status === 405, `${p} → ${r.status}`);
    }
    for (const p of ["/admin/employee-portal/submissions", "/admin/responses?type=employee"]) {
      const r = await fetch(`${t.base}/api/survey${p}`, { headers: { Cookie: b.cookie } });
      assert.equal(r.status, 401, p);
    }
  });
});

// ---------------------------------------------------------------- Super Admin

describe("Super Admin review", () => {
  test("overview shows configuration status without secrets", async () => {
    const r = await t.api("GET", "/api/survey/admin/employee-portal/overview", { token: admin });
    assert.equal(r.status, 200);
    assert.equal(r.data.config.enabled, true);
    assert.deepEqual(r.data.config.allowedDomains, [COMPANY_DOMAIN]);
    assert.equal(r.data.config.redirectUri, REDIRECT_URI);
    assert.equal(r.data.config.googleClientSecretSet, true);
    assert.ok(!JSON.stringify(r.data).includes(process.env.GOOGLE_OAUTH_CLIENT_SECRET), "the client secret is never returned");
    assert.ok(r.data.counts.employees > 0);
  });

  test("submissions name the verified employee (masked), show next eligibility and open with an audit entry", async () => {
    const who = staff({ name: "Morgan Reviewer" });
    const s = await googleSignIn(who);
    assert.equal((await submit(s)).status, 201);
    const list = await t.api("GET", "/api/survey/admin/employee-portal/submissions?form=employee-feedback", { token: admin });
    const row = list.data.items.find((i) => i.employee?.name === "Morgan Reviewer");
    assert.ok(row);
    assert.match(row.employee.email, /\*\*\*/);
    assert.ok(!JSON.stringify(list.data).includes(who.email), "lists never show the full address");
    assert.ok(row.employeeNextEligibleDate);
    assert.equal(row.employeeStatus, "cooldown");
    const detail = await t.api("GET", `/api/survey/admin/employee-portal/submissions/${row.id}`, { token: admin });
    assert.equal(detail.status, 200);
    assert.ok(detail.data.submission.response.answers.length > 0);
    assert.equal(detail.data.submission.response.comment, "Test comment");
    assert.ok(await AuditLog.exists({ action: "employee_submission.viewed", targetId: row.id }));
    // The response also appears in the existing Employee responses list.
    const responses = await t.api("GET", "/api/survey/admin/responses?type=employee&limit=100", { token: admin });
    assert.ok(responses.data.items.some((i) => i.respondentName === "Morgan Reviewer" || i.name === "Morgan Reviewer"));
  });

  test("employees list shows eligibility; revealing an address needs the password and is audited", async () => {
    const r = await t.api("GET", "/api/survey/admin/employee-portal/employees?q=Morgan", { token: admin });
    const e = r.data.items[0];
    assert.equal(e.name, "Morgan Reviewer");
    assert.equal(e.forms[0].status, "cooldown");
    const noReauth = await t.signInAdmin();
    const blocked = await t.api("POST", `/api/survey/admin/employee-portal/employees/${e.id}/reveal-email`, { token: noReauth, body: { reason: "Follow up" } });
    assert.equal(blocked.data.code, "REAUTH_REQUIRED");
    const shown = await t.api("POST", `/api/survey/admin/employee-portal/employees/${e.id}/reveal-email`, { token: admin, body: { reason: "Follow up on feedback" } });
    assert.equal(shown.status, 200);
    assert.match(shown.data.email, new RegExp(`@${COMPANY_DOMAIN.replace(".", "\\.")}$`));
    assert.ok(await AuditLog.exists({ action: "employee.email_revealed", targetId: e.id }));
  });

  test("forms can be switched off and edited (audited); a disabled employee is signed out and refused", async () => {
    const off = await t.api("PATCH", "/api/survey/admin/employee-portal/forms/employee-feedback", { token: admin, body: { active: false, cooldownDays: 14 } });
    assert.equal(off.status, 200);
    const log = await AuditLog.findOne({ action: "employee_form.updated", targetId: "employee-feedback" }).sort({ at: -1 }).lean();
    assert.deepEqual(log.details.active, { from: true, to: false });
    assert.deepEqual(log.details.cooldownDays, { from: 15, to: 14 });
    await t.api("PATCH", "/api/survey/admin/employee-portal/forms/employee-feedback", { token: admin, body: { active: true, cooldownDays: 15 } });
    const forms = await t.api("GET", "/api/survey/admin/employee-portal/forms", { token: admin });
    const fb = forms.data.forms.find((f) => f.key === "employee-feedback");
    assert.equal(fb.active, true);
    assert.ok(fb.stats.submissions > 0 && fb.stats.employees > 0 && fb.stats.averageRating > 0);
    assert.equal((await t.api("PATCH", "/api/survey/admin/employee-portal/forms/employee-feedback", { token: admin, body: { questionSet: "client" } })).status, 400, "a form can't be pointed at client data");

    const who = staff();
    const s = await googleSignIn(who);
    const id = String((await EmployeeAccount.findOne({ googleSub: who.sub }).lean())._id);
    assert.equal((await t.api("PATCH", `/api/survey/admin/employee-portal/employees/${id}`, { token: admin, body: { active: false } })).status, 200);
    assert.equal((await emp("GET", "/me", s)).status, 401, "existing session ended");
    const again = await googleSignIn(who);
    assert.equal(again.location, "https://employee.site.test/?error=disabled");
    assert.ok(await AuditLog.exists({ action: "employee.disabled", targetId: id }));
  });

  test("employee portal admin APIs need a Super Admin session", async () => {
    for (const p of ["overview", "forms", "employees", "submissions"]) {
      assert.equal((await t.api("GET", `/api/survey/admin/employee-portal/${p}`)).status, 401, p);
    }
  });
});

// ---------------------------------------------------------------- public feedback unchanged

describe("public client feedback stays public", () => {
  test("anyone can load and submit the client survey without signing in", async () => {
    const s = await t.api("GET", "/api/survey/public/surveys/client");
    assert.equal(s.status, 200);
    const answers = {};
    for (const q of s.data.questions) if (q.required) answers[q.id] = q.type === "rating" ? 5 : q.type === "single_choice" ? q.options[0].value : q.type === "multi_choice" ? [q.options[0].value] : "Great.";
    const r = await t.api("POST", "/api/survey/public/surveys/client/responses", { body: { name: "Casey Client", email: "casey.client@example.org", answers, consent: true } });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    const stored = await Response.findById(r.data.id).lean();
    assert.equal(stored.source, "public");
    assert.equal(stored.employeeAccount, null);
    assert.equal(await EmployeeFormState.countDocuments({ formKey: "client" }), 0);
  });
});

// ---------------------------------------------------------------- persistence, logout, isolation

describe("persistent employee sessions", () => {
  test("the session cookie is persistent (survives closing the browser) for 30 days by default", async () => {
    const r = await googleSignIn(staff());
    const c = setCookieLine(r.res, EMPLOYEE_SESSION_COOKIE);
    const maxAge = Number(/Max-Age=(\d+)/.exec(c)[1]);
    assert.ok(Math.abs(maxAge - 30 * 86_400) < 5, `Max-Age=${maxAge}`);
    for (const attr of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) assert.ok(c.includes(attr), attr);
    assert.ok(!/Domain=/i.test(c), "host-only: never shared with dovehealthservices.com or other subdomains");
    // "Reopening the browser" = presenting the same cookie later: still signed in.
    assert.equal((await emp("GET", "/me", { cookie: r.cookie })).status, 200);
    const session = await EmployeeSession.findOne({}).sort({ createdAt: -1 }).lean();
    assert.ok(session.expiresAt - session.createdAt > 29 * 86_400_000);
  });

  test("an idle, expired or revoked session is refused and stays refused", async () => {
    for (const change of [
      { lastSeenAt: new Date(Date.now() - 8 * 86_400_000) },
      { expiresAt: new Date(Date.now() - 1000) },
      { revokedAt: new Date() },
    ]) {
      const r = await googleSignIn(staff());
      const session = await EmployeeSession.findOne({}).sort({ createdAt: -1 });
      await EmployeeSession.updateOne({ _id: session._id }, { $set: change });
      assert.equal((await emp("GET", "/me", { cookie: r.cookie })).status, 401, JSON.stringify(change));
      assert.equal((await emp("GET", "/forms", { cookie: r.cookie })).status, 401);
    }
  });

  test("sign-in replaces any session the browser already had (session fixation)", async () => {
    const who = staff();
    const first = await googleSignIn(who);
    // Present the first session's cookie during the next sign-in, as a browser would.
    const start = await fetch(`${t.base}/api/survey/employee/auth/google/start`, { redirect: "manual" });
    const to = new URL(start.headers.get("location"));
    const code = google.issueCode({ challenge: to.searchParams.get("code_challenge"), nonce: to.searchParams.get("nonce"), claims: who });
    const cb = await fetch(`${t.base}/api/survey/employee/auth/google/callback?code=${code}&state=${encodeURIComponent(to.searchParams.get("state"))}`, {
      redirect: "manual",
      headers: { Cookie: `${EMPLOYEE_OAUTH_COOKIE}=${encodeURIComponent(cookieValue(start, EMPLOYEE_OAUTH_COOKIE))}; ${first.cookie}` },
    });
    assert.equal(cb.status, 303);
    const second = cookieValue(cb, EMPLOYEE_SESSION_COOKIE);
    assert.ok(second && `${EMPLOYEE_SESSION_COOKIE}=${encodeURIComponent(second)}` !== first.cookie, "a new session id");
    assert.equal((await emp("GET", "/me", { cookie: first.cookie })).status, 401, "the earlier session is ended");
    assert.equal((await emp("GET", "/me", { cookie: `${EMPLOYEE_SESSION_COOKIE}=${encodeURIComponent(second)}` })).status, 200);
  });

  test("sign-out without a valid session still clears the cookie; a live session needs CSRF", async () => {
    const none = await fetch(`${t.base}/api/survey/employee/auth/logout`, { method: "POST" });
    assert.equal(none.status, 200);
    assert.match(setCookieLine(none, EMPLOYEE_SESSION_COOKIE), /Max-Age=0/);
    const r = await googleSignIn(staff());
    const noCsrf = await fetch(`${t.base}/api/survey/employee/auth/logout`, { method: "POST", headers: { Cookie: r.cookie } });
    assert.equal(noCsrf.status, 403);
    assert.equal((await emp("GET", "/me", { cookie: r.cookie })).status, 200, "not signed out by a forged request");
  });

  test("employee and admin sign-out are independent", async () => {
    const e = await googleSignIn(staff());
    const a = await t.signInAdmin();
    // Admin sign-out leaves the employee signed in ...
    await fetch(`${t.base}/api/survey/auth/logout`, { method: "POST", headers: { Cookie: a.cookie, "X-CSRF-Token": a.csrf, "Content-Type": "application/json" }, body: "{}" });
    assert.equal((await emp("GET", "/me", { cookie: e.cookie })).status, 200);
    // ... and employee sign-out leaves another admin session alone.
    const a2 = await t.signInAdmin();
    await emp("POST", "/auth/logout", { cookie: e.cookie, csrf: e.csrf });
    assert.equal((await emp("GET", "/me", { cookie: e.cookie })).status, 401);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token: a2 })).status, 200);
    // The employee sign-out never clears the admin cookie (and vice versa).
    const out = await fetch(`${t.base}/api/survey/employee/auth/logout`, { method: "POST" });
    assert.ok(!out.headers.getSetCookie().some((c) => c.startsWith(SESSION_COOKIE)));
  });
});

describe("portal details", () => {
  test("/forms names the survey opened at /survey", async () => {
    const s = await googleSignIn(staff());
    assert.equal((await emp("GET", "/forms", s)).data.defaultForm, "employee-feedback");
  });

  test("a portal submission completes that employee's open invitation emails", async () => {
    const { Invitation, Recipient, Campaign } = await import("../models/index.js");
    const who = staff();
    const recipient = await t.api("POST", "/api/survey/admin/recipients", { token: admin, body: { audience: "employee", name: who.name, email: who.email, tags: [] } });
    assert.equal(recipient.status, 201, JSON.stringify(recipient.data));
    const camp = await t.api("POST", "/api/survey/admin/campaigns", { token: admin, body: { name: "Pulse", surveyType: "employee", audience: { mode: "selected", recipientIds: [recipient.data.recipient.id] }, recurring: false } });
    await t.api("POST", `/api/survey/admin/campaigns/${camp.data.campaign.id}/send`, { token: admin, body: {} });
    const { runSchedulerTick } = await import("../services/scheduler.js");
    await runSchedulerTick();
    const inv = await Invitation.findOne({ campaign: camp.data.campaign.id }).lean();
    assert.ok(inv && !inv.completedAt);
    const s = await googleSignIn(who);
    assert.equal((await submit(s)).status, 201);
    const done = await Invitation.findById(inv._id).lean();
    assert.ok(done.completedAt && done.response, "invitation completed by the portal submission");
    assert.ok((await Recipient.findById(recipient.data.recipient.id).lean()).lastCompletedAt);
    assert.ok(await Campaign.exists({ _id: camp.data.campaign.id }));
  });

  test("the Super Admin submission view shows the verified full company email (audited)", async () => {
    const who = staff({ name: "Quinn Verified" });
    const s = await googleSignIn(who);
    const res = await submit(s);
    const detail = await t.api("GET", `/api/survey/admin/employee-portal/submissions/${res.data.id}`, { token: admin });
    assert.equal(detail.data.submission.employee.name, "Quinn Verified");
    assert.equal(detail.data.submission.employee.email, who.email);
    assert.equal(detail.data.submission.formName, "Employee Feedback Survey");
    assert.ok(detail.data.submission.submittedAt);
    assert.ok(detail.data.submission.response.answers.length > 0);
    assert.ok(await AuditLog.exists({ action: "employee_submission.viewed", targetId: res.data.id }));
    // An employee session can't read it.
    const asEmployee = await fetch(`${t.base}/api/survey/admin/employee-portal/submissions/${res.data.id}`, { headers: { Cookie: s.cookie } });
    assert.equal(asEmployee.status, 401);
  });
});
