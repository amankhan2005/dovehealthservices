import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import ExcelJS from "exceljs";
import jwt from "jsonwebtoken";
import {
  AdminSession,
  AdminUser,
  AuditLog,
  Campaign,
  CampaignRun,
  Invitation,
  Response,
  Survey,
} from "../models/index.js";
import { memoryOutbox, setTestSendHook, EmailError } from "../services/mailer.js";
import { runSchedulerTick } from "../services/scheduler.js";
import { queueRun } from "../services/campaigns.js";

let t; // test server
const PASSWORD = "Correct-horse-42-battery";
const tokens = {};

async function makeAdmin(email, role, contactAccess = false) {
  await AdminUser.create({ name: email.split("@")[0], email, role, contactAccess, passwordHash: await bcrypt.hash(PASSWORD, 4) });
  // These suites test features, not re-authentication (session-security.test.js does):
  // sensitive actions confirm the password automatically, as the dashboard would ask.
  const session = await t.signIn(email, PASSWORD, { autoReauth: true });
  assert.equal(session.status, 200, JSON.stringify(session.data));
  return session;
}

async function getSurvey(type) {
  const res = await t.api("GET", `/api/survey/public/surveys/${type}`);
  assert.equal(res.status, 200);
  return res.data;
}

function fullAnswers(questions, rating = 4) {
  const answers = {};
  for (const q of questions) {
    if (q.type === "rating") answers[q.id] = rating;
    if (q.type === "single_choice") answers[q.id] = q.options[0].value;
    if (q.type === "multi_choice") answers[q.id] = [q.options[0].value, q.options[1].value];
    if (q.type === "text") answers[q.id] = "Workload has been heavy lately.";
  }
  return answers;
}

async function submit(type, overrides = {}) {
  const { questions } = await getSurvey(type);
  return t.api("POST", `/api/survey/public/surveys/${type}/responses`, {
    body: {
      name: "Alex Rivera",
      email: "abcdefh@gmail.com",
      consent: true,
      answers: fullAnswers(questions, overrides.rating ?? 4),
      comment: "Thanks for asking.",
      ...overrides.body,
    },
  });
}

const tokenFromLink = (text) => decodeURIComponent(text.match(/invite=([A-Za-z0-9_%-]+)/)[1]);

before(async () => {
  t = await startTestServer();
  // These tests cover answer handling, exports and analytics, not access rules
  // (respondent-flow.test.js covers those), so open the employee survey to
  // submissions without an invitation. The shipped default is invitation-only.
  await Survey.updateOne({ type: "employee" }, { $set: { allowPublicResponses: true } });
  tokens.super = await makeAdmin("owner@dove.test", "super_admin", true);
  // Super Admin is the only role; extra accounts check that any Super Admin has full access.
  tokens.admin2 = await makeAdmin("hr@dove.test", "super_admin");
  tokens.admin3 = await makeAdmin("second@dove.test", "super_admin");
});

after(async () => {
  await t?.close();
});

describe("existing website API", () => {
  test("health route still responds", async () => {
    const res = await t.api("GET", "/");
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
  });
});

describe("public surveys", () => {
  test("employee and client surveys load their own default questions", async () => {
    const emp = await getSurvey("employee");
    const cli = await getSurvey("client");
    assert.equal(emp.questions.length, 7);
    assert.equal(cli.questions.length, 5);
    assert.ok(emp.questions.some((q) => q.prompt.includes("comfortable do you feel working")));
    assert.ok(cli.questions.some((q) => q.prompt.includes("quality of the services")));
    assert.ok(emp.questions.filter((q) => q.type === "rating").every((q) => q.ratingLabels.length === 5));
    assert.ok(emp.survey.privacyNotice.length > 20);
  });

  test("unknown survey type is rejected", async () => {
    const res = await t.api("GET", "/api/survey/public/surveys/admin");
    assert.equal(res.status, 400);
  });

  test("valid employee submission is stored with encrypted, masked contact details", async () => {
    const res = await submit("employee");
    assert.equal(res.status, 201, JSON.stringify(res.data));
    const doc = await Response.findById(res.data.id).select("+emailEnc").lean();
    assert.equal(doc.surveyType, "employee");
    assert.equal(doc.emailMasked, "abc***@gmail.com");
    assert.ok(!doc.emailEnc.includes("abcdefh"));
    assert.equal(doc.ratingAverage, 4);
    assert.equal(doc.answers.length, 7);
    assert.ok(doc.answers.every((a) => a.prompt && a.category && a.questionVersion === 1));
  });

  test("required fields and consent are validated", async () => {
    const res = await t.api("POST", "/api/survey/public/surveys/employee/responses", { body: { answers: {} } });
    assert.equal(res.status, 400);
    assert.ok(res.data.errors.name);
    assert.ok(res.data.errors.email);
    assert.ok(res.data.errors.consent);

    const missing = await t.api("POST", "/api/survey/public/surveys/employee/responses", {
      body: { name: "Alex Rivera", email: "a@b.co", consent: true, answers: {} },
    });
    assert.equal(missing.status, 400);
    assert.equal(Object.keys(missing.data.errors.answers).length, 5); // 5 required questions
  });

  test("ratings outside 1–5 and unknown options are rejected", async () => {
    const { questions } = await getSurvey("employee");
    const answers = fullAnswers(questions);
    const rating = questions.find((q) => q.type === "rating");
    const choice = questions.find((q) => q.type === "single_choice");
    for (const bad of [{ [rating.id]: 6 }, { [rating.id]: 2.5 }, { [rating.id]: "5; drop" }, { [choice.id]: "nope" }]) {
      const res = await t.api("POST", "/api/survey/public/surveys/employee/responses", {
        body: { name: "Alex Rivera", email: "a@b.co", consent: true, answers: { ...answers, ...bad } },
      });
      assert.equal(res.status, 400, JSON.stringify(bad));
    }
  });

  test("honeypot submissions are accepted silently but not stored", async () => {
    const before = await Response.countDocuments();
    const res = await submit("client", { body: { website: "http://spam" } });
    assert.equal(res.status, 201);
    assert.equal(await Response.countDocuments(), before);
  });

  test("client responses are stored separately from employee responses", async () => {
    const res = await submit("client", { rating: 2, body: { email: "client.person@example.org" } });
    assert.equal(res.status, 201);
    const empList = await t.api("GET", "/api/survey/admin/responses?type=employee", { token: tokens.admin3 });
    const cliList = await t.api("GET", "/api/survey/admin/responses?type=client", { token: tokens.admin3 });
    assert.ok(empList.data.items.every((r) => r.surveyType === "employee"));
    assert.ok(cliList.data.items.every((r) => r.surveyType === "client"));
    assert.equal(cliList.data.items[0].email, "cli***@example.org");
  });

  test("invitation-only mode blocks public submissions", async () => {
    await Survey.updateOne({ type: "client" }, { $set: { allowPublicResponses: false } });
    const res = await submit("client");
    assert.equal(res.status, 403);
    await Survey.updateOne({ type: "client" }, { $set: { allowPublicResponses: true } });
  });
});

describe("admin authentication and authorisation", () => {
  test("admin APIs reject missing, malformed and forged tokens", async () => {
    assert.equal((await t.api("GET", "/api/survey/admin/overview")).status, 401);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: "abc" })).status, 401);
    const [h, p] = tokens.super.value.split(".");
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: `${h}.${p}.forged` })).status, 401);
  });

  test("wrong password is rejected and repeated failures lock the account", async () => {
    await AdminUser.create({ name: "Lock Test", email: "lock@dove.test", role: "super_admin", passwordHash: await bcrypt.hash(PASSWORD, 4) });
    for (let i = 0; i < 5; i += 1) {
      const res = await t.api("POST", "/api/survey/auth/login", { body: { email: "lock@dove.test", password: "wrong-password-1" } });
      assert.equal(res.status, 401);
    }
    const locked = await t.api("POST", "/api/survey/auth/login", { body: { email: "lock@dove.test", password: PASSWORD } });
    assert.equal(locked.status, 423);
    assert.ok(await AuditLog.exists({ action: "auth.login_blocked" }));
  });

  test("one role: every Super Admin has every permission, including contact access", async () => {
    const me = await t.api("GET", "/api/survey/auth/me", { token: tokens.admin3 });
    assert.equal(me.data.user.role, "super_admin");
    for (const p of ["responses:read", "responses:delete", "reports:export", "contacts:reveal", "campaigns:manage", "questions:manage", "surveys:manage", "users:manage", "audit:read"]) {
      assert.ok(me.data.permissions.includes(p), p);
    }
    for (const path of ["/users", "/audit", "/recipients?audience=client", "/overview"]) {
      assert.equal((await t.api("GET", `/api/survey/admin${path}`, { token: tokens.admin3 })).status, 200, path);
    }
  });

  test("accounts with a retired role (HR admin, viewer) can't sign in or use an old session", async () => {
    for (const role of ["hr_admin", "viewer"]) {
      const email = `retired-${role}@dove.test`;
      const user = await AdminUser.create({ name: role, email, role, contactAccess: true, passwordHash: await bcrypt.hash(PASSWORD, 4) });
      const login = await t.api("POST", "/api/survey/auth/login", { body: { email, password: PASSWORD } });
      assert.equal(login.status, 401, role);
      assert.ok(!login.data.token && !login.data.csrfToken);
      // A session created before the change (e.g. a token still in a browser) is refused too.
      const jti = crypto.randomBytes(18).toString("base64url");
      await AdminSession.create({ user: user._id, tokenId: jti, expiresAt: new Date(Date.now() + 3600_000), lastSeenAt: new Date() });
      const token = jwt.sign({ sub: String(user._id), jti, role }, process.env.SURVEY_JWT_SECRET, { algorithm: "HS256", expiresIn: "1h", audience: "dove-survey-admin", issuer: "dove-survey" });
      for (const path of ["/overview", "/responses?type=client", "/users"]) {
        assert.equal((await t.api("GET", `/api/survey/admin${path}`, { token })).status, 401, `${role} ${path}`);
      }
      assert.equal((await t.api("POST", `/api/survey/admin/responses/${user._id}/reveal-contact`, { token, body: { reason: "test" } })).status, 401);
    }
    assert.ok(await AuditLog.exists({ action: "auth.login_failed", "details.reason": "role_retired" }));
  });

  test("logout revokes the session", async () => {
    const token = await makeAdmin("temp@dove.test", "super_admin");
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token })).status, 200);
    assert.equal((await t.api("POST", "/api/survey/auth/logout", { token })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/auth/me", { token })).status, 401);
  });

  test("new users must replace their temporary password before using the dashboard", async () => {
    const created = await t.api("POST", "/api/survey/admin/users", {
      token: tokens.super,
      body: { name: "New HR", email: "newhr@dove.test" },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.user.role, "super_admin");
    const login = await t.signIn("newhr@dove.test", created.data.temporaryPassword);
    assert.equal(login.status, 200);
    const blocked = await t.api("GET", "/api/survey/admin/overview", { token: login });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.code, "PASSWORD_CHANGE_REQUIRED");
    const weak = await t.api("POST", "/api/survey/auth/change-password", {
      token: login,
      body: { currentPassword: created.data.temporaryPassword, newPassword: "short" },
    });
    assert.equal(weak.status, 400);
    const changed = await t.api("POST", "/api/survey/auth/change-password", {
      token: login,
      body: { currentPassword: created.data.temporaryPassword, newPassword: "A-much-better-passphrase-9" },
    });
    assert.equal(changed.status, 200);
    assert.equal((await t.api("GET", "/api/survey/admin/overview", { token: login })).status, 200);
  });

  test("Super Admins can't deactivate themselves, and roles can't be changed through the API", async () => {
    const me = (await t.api("GET", "/api/survey/auth/me", { token: tokens.super })).data.user;
    const self = await t.api("PUT", `/api/survey/admin/users/${me.id}`, { token: tokens.super, body: { name: me.name, active: false } });
    assert.equal(self.status, 400);
    const demote = await t.api("PUT", `/api/survey/admin/users/${me.id}`, { token: tokens.super, body: { name: me.name, role: "viewer", active: true } });
    assert.equal(demote.status, 200);
    assert.equal(demote.data.user.role, "super_admin");
    assert.equal((await t.api("GET", "/api/survey/admin/users", { token: tokens.super })).status, 200);
  });

  test("an account with a retired role gets access only when a Super Admin activates it", async () => {
    const legacy = await AdminUser.findOne({ email: "retired-viewer@dove.test" });
    const res = await t.api("PUT", `/api/survey/admin/users/${legacy._id}`, { token: tokens.super, body: { name: "Former viewer", active: true } });
    assert.equal(res.status, 200);
    assert.equal(res.data.user.role, "super_admin");
    assert.ok(await AuditLog.exists({ action: "user.updated", targetId: String(legacy._id), "details.before.role": "viewer", "details.after.role": "super_admin" }));
    const login = await t.api("POST", "/api/survey/auth/login", { body: { email: "retired-viewer@dove.test", password: PASSWORD } });
    assert.equal(login.status, 200);
  });
});

describe("question management", () => {
  let created;

  test("create a question and it appears on the public form", async () => {
    const res = await t.api("POST", "/api/survey/admin/questions", {
      token: tokens.admin2,
      body: { surveyType: "employee", category: "Growth", prompt: "Do you have opportunities to learn and grow?", type: "rating", required: true },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    created = res.data.question;
    const { questions } = await getSurvey("employee");
    assert.ok(questions.some((q) => q.id === created.id));
    const clientQs = (await getSurvey("client")).questions;
    assert.ok(!clientQs.some((q) => q.id === created.id));
  });

  test("choice questions need options", async () => {
    const res = await t.api("POST", "/api/survey/admin/questions", {
      token: tokens.admin2,
      body: { surveyType: "client", category: "X", prompt: "Pick one of these please", type: "single_choice", options: [{ label: "Only" }] },
    });
    assert.equal(res.status, 400);
    assert.ok(res.data.errors.options);
  });

  test("editing keeps historical wording on existing responses", async () => {
    await submit("employee", { rating: 5 });
    const res = await t.api("PUT", `/api/survey/admin/questions/${created.id}`, {
      token: tokens.admin2,
      body: { category: "Growth", prompt: "Do you have enough opportunities to learn and grow here?", type: "rating", required: true, enabled: true },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.question.version, 2);
    const old = await Response.findOne({ "answers.question": created.id }).lean();
    const answer = old.answers.find((a) => String(a.question) === created.id);
    assert.equal(answer.prompt, "Do you have opportunities to learn and grow?");
    assert.equal(answer.questionVersion, 1);

    const typeChange = await t.api("PUT", `/api/survey/admin/questions/${created.id}`, {
      token: tokens.admin2,
      body: { category: "Growth", prompt: "Changed type", type: "text", required: false, enabled: true },
    });
    assert.equal(typeChange.status, 400);
  });

  test("disabling hides a question; deleting an answered question archives it", async () => {
    let res = await t.api("PATCH", `/api/survey/admin/questions/${created.id}/status`, { token: tokens.admin2, body: { enabled: false } });
    assert.equal(res.status, 200);
    assert.ok(!(await getSurvey("employee")).questions.some((q) => q.id === created.id));
    res = await t.api("DELETE", `/api/survey/admin/questions/${created.id}`, { token: tokens.admin2 });
    assert.equal(res.data.archived, true);
    assert.equal(await Response.countDocuments({ "answers.question": created.id }), 1);
  });

  test("reordering questions", async () => {
    const list = (await t.api("GET", "/api/survey/admin/questions?type=client", { token: tokens.admin2 })).data.questions;
    const ids = list.map((q) => q.id).reverse();
    assert.equal((await t.api("POST", "/api/survey/admin/questions/reorder", { token: tokens.admin2, body: { surveyType: "client", ids } })).status, 200);
    const after = (await getSurvey("client")).questions.map((q) => q.id);
    assert.deepEqual(after, ids);
  });
});

describe("analytics and exports", () => {
  test("overview totals and averages come from the database", async () => {
    const res = await t.api("GET", "/api/survey/admin/overview", { token: tokens.admin3 });
    assert.equal(res.status, 200);
    const empCount = await Response.countDocuments({ surveyType: "employee" });
    const cliCount = await Response.countDocuments({ surveyType: "client" });
    assert.equal(res.data.totals.employee, empCount);
    assert.equal(res.data.totals.client, cliCount);
    assert.equal(res.data.byType.client.average, 2);
    assert.ok(res.data.recent.every((r) => /^\w{1,3}\*\*\*@/.test(r.email)));
    assert.equal(res.data.trend.length >= 30, true);
  });

  test("question, category and 15-day analytics are correct", async () => {
    await Response.deleteMany({ surveyType: "client" });
    const { questions } = await getSurvey("client");
    const ratingQ = questions.filter((q) => q.type === "rating");
    for (const value of [5, 3, 1]) {
      const answers = fullAnswers(questions, value);
      await t.api("POST", "/api/survey/public/surveys/client/responses", {
        body: { name: "Pat Lee", email: `pat${value}@example.com`, consent: true, answers, comment: "Waiting time was long" },
      });
    }
    // One older response, in the previous 15-day period.
    const r = await submit("client", { rating: 2 });
    await Response.updateOne({ _id: r.data.id }, { $set: { submittedAt: new Date(Date.now() - 20 * 86_400_000) } });

    const res = await t.api("GET", "/api/survey/admin/analytics/client?days=90", { token: tokens.admin3 });
    assert.equal(res.status, 200);
    assert.equal(res.data.summary.responses, 4);
    assert.equal(res.data.summary.average, round2((5 + 3 + 1 + 2) / 4));
    const q = res.data.questions.find((x) => x.questionId === ratingQ[0].id);
    assert.equal(q.average, 2.75);
    assert.deepEqual(q.distribution, [1, 1, 1, 0, 1]);
    const cat = res.data.categories.find((c) => c.category === "Service quality");
    assert.equal(cat.average, 2.75);
    const periods = res.data.periods.periods;
    assert.equal(periods.length, 6);
    assert.equal(periods[5].responses, 3);
    assert.equal(periods[4].responses, 1);
    assert.equal(res.data.periods.change.responses, 2);
    const choice = res.data.questions.find((x) => x.type === "single_choice");
    assert.equal(choice.options[0].count, 4);
    assert.ok(res.data.themes.themes.some((th) => th.name === "Scheduling & time"));

    const cmp = await t.api("GET", "/api/survey/admin/analytics/compare?days=90", { token: tokens.admin3 });
    assert.equal(cmp.status, 200);
    assert.equal(cmp.data.client.responses, 4);
    assert.ok(cmp.data.employee.responses >= 1);
  });

  test("CSV export masks contacts by default", async () => {
    const res = await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client", { token: tokens.admin3 });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-disposition"), /dove-health-client-responses-.*\.csv/);
    const csv = res.data.toString("utf8");
    assert.ok(csv.includes("Email (masked)"));
    assert.ok(csv.includes("pa***@example.com") && !/pat\d@/.test(csv));
    assert.ok(!csv.includes("pat5@example.com"));
    assert.ok(csv.includes("Service quality: How would you rate the quality"));
  });

  test("Super Admin can export full contact details, and the export is audited", async () => {
    const ok = await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client&includeContacts=true", { token: tokens.super });
    assert.equal(ok.status, 200);
    assert.ok(ok.data.toString("utf8").includes("pat5@example.com"));
    assert.ok(await AuditLog.exists({ action: "export.responses", "details.includeContacts": true }));
  });

  test("Excel exports are valid workbooks", async () => {
    const res = await t.api("GET", "/api/survey/admin/exports/responses.xlsx?type=employee", { token: tokens.admin3 });
    assert.equal(res.status, 200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(res.data);
    const sheet = wb.getWorksheet("Responses");
    assert.ok(sheet.rowCount >= 2);
    assert.equal(sheet.getRow(1).getCell(4).value, "Email (masked)");

    const an = await t.api("GET", "/api/survey/admin/exports/analytics.xlsx?type=client", { token: tokens.admin3 });
    const wb2 = new ExcelJS.Workbook();
    await wb2.xlsx.load(an.data);
    assert.deepEqual(wb2.worksheets.map((w) => w.name), ["Question averages", "Category averages", "15-day comparison"]);
  });

  test("Super Admin can reveal a respondent's full email (reason required, audited)", async () => {
    const list = await t.api("GET", "/api/survey/admin/responses?type=employee", { token: tokens.admin2 });
    const id = list.data.items[0].id;
    assert.equal((await t.api("POST", `/api/survey/admin/responses/${id}/reveal-contact`, { token: tokens.super, body: {} })).status, 400);
    const ok = await t.api("POST", `/api/survey/admin/responses/${id}/reveal-contact`, { token: tokens.super, body: { reason: "Follow up on concern" } });
    assert.equal(ok.status, 200);
    assert.match(ok.data.email, /@/);
    assert.ok(await AuditLog.exists({ action: "contact.revealed", targetId: id }));
  });

  test("response filters and search", async () => {
    const low = await t.api("GET", "/api/survey/admin/responses?type=client&maxRating=2", { token: tokens.admin3 });
    assert.ok(low.data.items.every((r) => r.ratingAverage <= 2));
    const byEmail = await t.api("GET", "/api/survey/admin/responses?type=client&q=pat3@example.com", { token: tokens.admin3 });
    assert.equal(byEmail.data.total, 1);
    const byName = await t.api("GET", "/api/survey/admin/responses?type=client&q=pat%20lee", { token: tokens.admin3 });
    assert.equal(byName.data.total, 3);
  });
});

function round2(n) {
  return Math.round(n * 100) / 100;
}

describe("recipients", () => {
  test("create, de-duplicate and mask recipients", async () => {
    const body = { audience: "employee", name: "Dana Fox", email: "dana.fox@dove.test", phone: "410-555-1234", tags: ["Clinical"] };
    const res = await t.api("POST", "/api/survey/admin/recipients", { token: tokens.admin2, body });
    assert.equal(res.status, 201);
    assert.equal(res.data.recipient.email, "dan***@dove.test");
    assert.equal(res.data.recipient.phone, "+1 (***) ***-1234");
    assert.equal((await t.api("POST", "/api/survey/admin/recipients", { token: tokens.admin2, body: { ...body, email: "DANA.FOX@dove.test" } })).status, 409);
    // Same person can be on the client list separately.
    assert.equal((await t.api("POST", "/api/survey/admin/recipients", { token: tokens.admin2, body: { ...body, audience: "client" } })).status, 201);
  });

  test("bulk import reports created, skipped and invalid rows", async () => {
    const res = await t.api("POST", "/api/survey/admin/recipients/import", {
      token: tokens.admin2,
      body: {
        audience: "employee",
        rows: [
          { name: "Eli Stone", email: "eli@dove.test", tags: "Clinical;PRP" },
          { name: "Eli Stone", email: "ELI@dove.test" },
          { name: "Dana Fox", email: "dana.fox@dove.test" },
          { name: "No Email", email: "not-an-email" },
          { name: "Mo Ali", email: "mo@dove.test", tags: "Administrative" },
        ],
      },
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.created, 2);
    assert.equal(res.data.skipped, 2);
    assert.equal(res.data.errors.length, 1);
    assert.equal(res.data.errors[0].row, 5);
  });
});

describe("email campaigns and the 15-day schedule", () => {
  let campaign;

  test("create a recurring employee campaign (draft does not send)", async () => {
    const res = await t.api("POST", "/api/survey/admin/campaigns", {
      token: tokens.admin2,
      body: { name: "Employee pulse", surveyType: "employee", audience: { mode: "all" }, recurring: true, intervalDays: 15 },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    campaign = res.data.campaign;
    assert.equal(campaign.status, "draft");
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 0);
  });

  test("audience preview counts only the matching audience", async () => {
    const all = await t.api("POST", "/api/survey/admin/campaigns/preview-audience", { token: tokens.admin2, body: { surveyType: "employee", audience: { mode: "all" } } });
    assert.equal(all.data.count, 3);
    const tagged = await t.api("POST", "/api/survey/admin/campaigns/preview-audience", { token: tokens.admin2, body: { surveyType: "employee", audience: { mode: "tags", tags: ["Clinical"] } } });
    assert.equal(tagged.data.count, 2);
  });

  test("activating runs the first cycle; repeat ticks send nothing more", async () => {
    const res = await t.api("POST", `/api/survey/admin/campaigns/${campaign.id}/activate`, { token: tokens.admin2, body: {} });
    assert.equal(res.status, 200);
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 3);
    assert.ok(memoryOutbox.every((m) => m.subject && m.html.includes("Start the survey") && m.text.includes("https://site.test/survey/employee?invite=")));
    const c = await Campaign.findById(campaign.id).lean();
    assert.equal(c.currentCycle, 1);
    const days = (c.nextRunAt - c.lastRunAt) / 86_400_000;
    assert.ok(Math.abs(days - 15) < 0.01, `next run in ${days} days`);
    await runSchedulerTick();
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 3);
    const run = await CampaignRun.findOne({ campaign: campaign.id }).lean();
    assert.equal(run.status, "completed");
  });

  test("manual send in the same cycle skips everyone already invited", async () => {
    const res = await t.api("POST", `/api/survey/admin/campaigns/${campaign.id}/send`, { token: tokens.admin2, body: {} });
    assert.equal(res.status, 200);
    assert.equal(res.data.run.cycle, 1);
    assert.equal(res.data.run.skippedDuplicates, 3);
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 3);

    await t.api("POST", "/api/survey/admin/recipients", { token: tokens.admin2, body: { audience: "employee", name: "New Starter", email: "new@dove.test", tags: [] } });
    await t.api("POST", `/api/survey/admin/campaigns/${campaign.id}/send`, { token: tokens.admin2, body: {} });
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 4);
    assert.equal(await Invitation.countDocuments({ campaign: campaign.id, cycle: 1 }), 4);
  });

  test("the unique index blocks duplicate invitations even under a race", async () => {
    const inv = await Invitation.findOne({ campaign: campaign.id, cycle: 1 }).lean();
    await assert.rejects(
      Invitation.create({ ...inv, _id: undefined, tokenHash: "x".repeat(64), tokenEnc: "v1:a:b:c" }),
      (err) => err.code === 11000
    );
  });

  test("a personal link prefills the form, records completion and can only be used once", async () => {
    const msg = memoryOutbox.find((m) => m.to === "eli@dove.test");
    const token = tokenFromLink(msg.text);
    const info = await t.api("GET", `/api/survey/public/invitations/${encodeURIComponent(token)}`);
    assert.equal(info.data.status, "valid");
    assert.equal(info.data.recipient.email, "eli@dove.test");
    assert.equal(info.data.surveyType, "employee");

    const { questions } = await getSurvey("employee");
    const body = { name: "Eli Stone", email: "eli@dove.test", consent: true, answers: fullAnswers(questions), inviteToken: token };
    assert.equal((await t.api("POST", "/api/survey/public/surveys/client/responses", { body: { ...body, answers: {} } })).status, 400);
    const first = await t.api("POST", "/api/survey/public/surveys/employee/responses", { body });
    assert.equal(first.status, 201);
    const second = await t.api("POST", "/api/survey/public/surveys/employee/responses", { body });
    assert.equal(second.status, 409);

    const inv = await Invitation.findOne({ tokenHash: crypto.createHash("sha256").update(token).digest("hex") }).lean();
    assert.ok(inv.completedAt && inv.openedAt);
    const resp = await Response.findById(first.data.id).lean();
    assert.equal(resp.source, "invitation");

    const detail = await t.api("GET", `/api/survey/admin/campaigns/${campaign.id}`, { token: tokens.admin3 });
    const total = detail.data.runs.reduce((s, r) => s + r.stats.completed, 0);
    assert.equal(total, 1);
  });

  test("forged or garbage invitation tokens are rejected", async () => {
    const res = await t.api("GET", `/api/survey/public/invitations/${"A".repeat(43)}`);
    assert.equal(res.data.status, "invalid");
  });

  test("after 15 days a new cycle sends to everyone again", async () => {
    await Campaign.updateOne({ _id: campaign.id }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 8);
    const c = await Campaign.findById(campaign.id).lean();
    assert.equal(c.currentCycle, 2);
    assert.ok(c.nextRunAt > new Date(Date.now() + 14.9 * 86_400_000));
  });

  test("missed cycles during downtime are not sent as a backlog", async () => {
    // Pretend the server was off for 40 days.
    await Campaign.updateOne({ _id: campaign.id }, { $set: { nextRunAt: new Date(Date.now() - 40 * 86_400_000) } });
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 12);
    const c = await Campaign.findById(campaign.id).lean();
    assert.equal(c.currentCycle, 3);
    assert.ok(c.nextRunAt > new Date());
  });

  test("pausing holds the schedule and queued emails; resuming continues", async () => {
    let res = await t.api("POST", `/api/survey/admin/campaigns/${campaign.id}/pause`, { token: tokens.admin2 });
    assert.equal(res.status, 200);
    await Campaign.updateOne({ _id: campaign.id }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 12);
    assert.equal((await t.api("POST", `/api/survey/admin/campaigns/${campaign.id}/send`, { token: tokens.admin2, body: {} })).status, 400);

    res = await t.api("POST", `/api/survey/admin/campaigns/${campaign.id}/resume`, { token: tokens.admin2 });
    assert.equal(res.status, 200);
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, 16);
    assert.ok(await AuditLog.exists({ action: "campaign.paused" }));
    assert.ok(await AuditLog.exists({ action: "campaign.resumed" }));
  });

  test("a crash between starting a cycle and saving the campaign does not duplicate sends", async () => {
    const c = await Campaign.findById(campaign.id);
    // Simulate: the run for the next cycle was created and queued, then the process died.
    await queueRun(c, { trigger: "schedule", cycle: c.currentCycle + 1, scheduledFor: new Date() });
    await Campaign.updateOne({ _id: campaign.id }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    const before = memoryOutbox.length;
    await runSchedulerTick();
    assert.equal(memoryOutbox.length - before, 4);
    assert.equal(await CampaignRun.countDocuments({ campaign: campaign.id, cycle: c.currentCycle + 1 }), 1);
  });

  test("temporary email failures are retried; permanent failures are recorded", async () => {
    const res = await t.api("POST", "/api/survey/admin/campaigns", {
      token: tokens.admin2,
      body: { name: "Client one-off", surveyType: "client", audience: { mode: "all" }, recurring: false },
    });
    const id = res.data.campaign.id;
    await t.api("POST", "/api/survey/admin/recipients", { token: tokens.admin2, body: { audience: "client", name: "Bad Address", email: "bounce@dove.test", tags: [] } });
    await t.api("POST", "/api/survey/admin/recipients", { token: tokens.admin2, body: { audience: "client", name: "Flaky Inbox", email: "flaky@dove.test", tags: [] } });

    let flakyFailures = 0;
    setTestSendHook(async ({ to }) => {
      if (to === "bounce@dove.test") throw new EmailError("validation_error: invalid recipient", { retryable: false });
      if (to === "flaky@dove.test" && flakyFailures < 1) {
        flakyFailures += 1;
        throw new EmailError("rate_limit_exceeded", { retryable: true });
      }
    });

    const before = memoryOutbox.length;
    const send = await t.api("POST", `/api/survey/admin/campaigns/${id}/send`, { token: tokens.admin2, body: {} });
    assert.equal(send.status, 200);
    await new Promise((r) => setTimeout(r, 300));
    await runSchedulerTick();

    const flaky = await Invitation.find({ campaign: id }).populate("recipient", "name").lean();
    const byName = Object.fromEntries(flaky.map((i) => [i.recipient.name, i]));
    assert.equal(byName["Bad Address"].status, "failed");
    assert.match(byName["Bad Address"].lastError, /validation_error/);
    assert.equal(byName["Flaky Inbox"].status, "queued");
    assert.equal(byName["Flaky Inbox"].attempts, 1);

    await Invitation.updateOne({ _id: byName["Flaky Inbox"]._id }, { $set: { nextAttemptAt: new Date() } });
    await runSchedulerTick();
    const flakyAfter = await Invitation.findById(byName["Flaky Inbox"]._id).lean();
    assert.equal(flakyAfter.status, "sent");
    assert.equal(flakyAfter.attempts, 2);
    assert.equal(memoryOutbox.length - before, 2); // Dana Fox (client list) + Flaky Inbox

    const run = await CampaignRun.findOne({ campaign: id }).lean();
    assert.equal(run.status, "completed_with_errors");

    setTestSendHook(null);
    const retry = await t.api("POST", `/api/survey/admin/campaigns/${id}/runs/${run._id}/retry`, { token: tokens.admin2 });
    assert.equal(retry.data.requeued, 1);
    await new Promise((r) => setTimeout(r, 300));
    await runSchedulerTick();
    assert.equal((await Invitation.findById(byName["Bad Address"]._id).lean()).status, "sent");
    assert.equal((await CampaignRun.findById(run._id).lean()).status, "completed");
    assert.equal((await Campaign.findById(id).lean()).status, "active");
  });

  test("campaign history lists runs with per-recipient status (masked)", async () => {
    const detail = await t.api("GET", `/api/survey/admin/campaigns/${campaign.id}`, { token: tokens.admin3 });
    assert.equal(detail.status, 200);
    assert.ok(detail.data.runs.length >= 5);
    const run = detail.data.runs[0];
    const invs = await t.api("GET", `/api/survey/admin/campaigns/${campaign.id}/runs/${run.id}/invitations`, { token: tokens.admin3 });
    assert.equal(invs.status, 200);
    assert.ok(invs.data.items.every((i) => /^\w{1,3}\*\*\*@/.test(i.recipient.email)));
  });

  test("Resend delivery webhooks update delivery status (signed only)", async () => {
    const inv = await Invitation.findOne({ status: "sent" }).lean();
    const body = JSON.stringify({ type: "email.delivered", data: { email_id: inv.providerMessageId } });
    const id = "msg_test";
    const ts = String(Math.floor(Date.now() / 1000));
    const secret = process.env.RESEND_WEBHOOK_SECRET;
    const sig = crypto.createHmac("sha256", Buffer.from(secret.slice(6), "base64")).update(`${id}.${ts}.${body}`).digest("base64");

    const bad = await t.api("POST", "/api/survey/webhooks/resend", {
      raw: body,
      headers: { "content-type": "application/json", "svix-id": id, "svix-timestamp": ts, "svix-signature": "v1,AAAA" },
    });
    assert.equal(bad.status, 401);
    const ok = await t.api("POST", "/api/survey/webhooks/resend", {
      raw: body,
      headers: { "content-type": "application/json", "svix-id": id, "svix-timestamp": ts, "svix-signature": `v1,${sig}` },
    });
    assert.equal(ok.status, 200);
    assert.equal((await Invitation.findById(inv._id).lean()).deliveryStatus, "delivered");
  });

  test("archiving cancels anything still queued", async () => {
    const res = await t.api("POST", `/api/survey/admin/campaigns/${campaign.id}/archive`, { token: tokens.admin2 });
    assert.equal(res.status, 200);
    await Campaign.updateOne({ _id: campaign.id }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    const before = memoryOutbox.length;
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, before);
  });
});

describe("audit log", () => {
  test("security-relevant actions are recorded without contact values", async () => {
    const res = await t.api("GET", "/api/survey/admin/audit", { token: tokens.super });
    assert.equal(res.status, 200);
    const actions = new Set(res.data.actions);
    for (const a of ["auth.login", "auth.login_failed", "question.created", "question.updated", "export.responses", "contact.revealed", "campaign.created", "recipient.imported"]) {
      assert.ok(actions.has(a), `missing ${a}`);
    }
    const dump = JSON.stringify(await AuditLog.find({}).lean());
    assert.ok(!dump.includes("pat5@example.com"));
    assert.ok(!dump.includes("eli@dove.test"));
  });
});
