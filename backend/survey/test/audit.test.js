// Production-readiness audit checks (run with the rest of the suite).
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { AdminSession, AdminUser, Campaign, Invitation, Question, Response, Survey } from "../models/index.js";
import { memoryOutbox, setTestSendHook, EmailError } from "../services/mailer.js";
import { runSchedulerTick } from "../services/scheduler.js";
import { ensureSurveyDefaults } from "../services/defaults.js";
import { parseRange, zonedDayStart } from "../services/analytics.js";
import { redactUrl } from "../../app.js";
import { parseCsv } from "../../../frontend/src/portal/lib/csv.js";
import insightRoutes from "../routes/admin/insights.js";
import questionRoutes from "../routes/admin/questions.js";
import recipientRoutes from "../routes/admin/recipients.js";
import campaignRoutes from "../routes/admin/campaigns.js";
import userRoutes from "../routes/admin/users.js";

let t;
const PASSWORD = "Audit-passphrase-2026";
const tokens = {};
const OID = "0123456789abcdef01234567";

async function login(email, role, contactAccess = false) {
  await AdminUser.create({ name: email, email, role, contactAccess, passwordHash: await bcrypt.hash(PASSWORD, 4) });
  // Sensitive actions confirm the password automatically, as the dashboard would ask.
  return t.signIn(email, PASSWORD, { autoReauth: true });
}

function adminRoutes() {
  const out = [{ method: "GET", path: "/system" }];
  for (const router of [insightRoutes, questionRoutes, recipientRoutes, campaignRoutes, userRoutes]) {
    for (const layer of router.stack.filter((l) => l.route)) {
      for (const method of Object.keys(layer.route.methods)) {
        const path = layer.route.path
          .replace(":type", "employee")
          .replace(":format", "csv")
          .replace(":runId", OID)
          .replace(":id", OID);
        out.push({ method: method.toUpperCase(), path });
      }
    }
  }
  return out;
}

async function submit(type, { name = "Pat Lee", email = "pat@example.com", rating = 4, comment = "" } = {}) {
  const { questions } = (await t.api("GET", `/api/survey/public/surveys/${type}`)).data;
  const answers = {};
  for (const q of questions) {
    if (q.type === "rating") answers[q.id] = rating;
    if (q.type === "single_choice") answers[q.id] = q.options[0].value;
  }
  const res = await t.api("POST", `/api/survey/public/surveys/${type}/responses`, { body: { name, email, consent: true, answers, comment } });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return res.data.id;
}

before(async () => {
  t = await startTestServer();
  // These tests cover answer handling, exports and analytics, not access rules
  // (respondent-flow.test.js covers those), so open the employee survey to
  // submissions without an invitation. The shipped default is invitation-only.
  await Survey.updateOne({ type: "employee" }, { $set: { allowPublicResponses: true } });
  tokens.super = await login("owner@audit.test", "super_admin", true);
  // Super Admin is the only role; extra accounts check that any Super Admin has full access.
  tokens.admin3 = await login("second@audit.test", "super_admin");
  tokens.admin2 = await login("hr@audit.test", "super_admin");
});
after(async () => t?.close());

describe("API access control (every admin route)", () => {
  test("all admin routes reject requests without a valid session", async () => {
    const routes = adminRoutes();
    assert.ok(routes.length >= 40, `found ${routes.length} routes`);
    for (const r of routes) {
      const res = await t.api(r.method, `/api/survey/admin${r.path}`, { body: r.method === "GET" ? undefined : {} });
      assert.equal(res.status, 401, `${r.method} ${r.path} returned ${res.status}`);
    }
  });

  test("a Super Admin is never refused on any admin route", async () => {
    for (const r of adminRoutes()) {
      const res = await t.api(r.method, `/api/survey/admin${r.path}`, { token: tokens.admin3, body: r.method === "GET" ? undefined : {} });
      assert.ok(res.status !== 401 && res.status !== 403, `${r.method} ${r.path} returned ${res.status} for a Super Admin`);
    }
  });

  test("accounts with a retired role are refused on every admin route, even with a live session", async () => {
    for (const role of ["hr_admin", "viewer"]) {
      const user = await AdminUser.create({ name: role, email: `old-${role}@audit.test`, role, contactAccess: true, passwordHash: await bcrypt.hash(PASSWORD, 4) });
      const jti = `legacy-${role}`;
      await AdminSession.create({ user: user._id, tokenId: jti, expiresAt: new Date(Date.now() + 3600_000), lastSeenAt: new Date() });
      const token = jwt.sign({ sub: String(user._id), jti, role }, process.env.SURVEY_JWT_SECRET, { algorithm: "HS256", expiresIn: "1h", audience: "dove-survey-admin", issuer: "dove-survey" });
      for (const r of adminRoutes()) {
        const res = await t.api(r.method, `/api/survey/admin${r.path}`, { token, body: r.method === "GET" ? undefined : { reason: "test" } });
        assert.equal(res.status, 401, `${role}: ${r.method} ${r.path} returned ${res.status}`);
      }
    }
  });

  test("query-string operator injection is rejected, not executed", async () => {
    const res = await t.api("GET", "/api/survey/admin/responses?type[$ne]=x", { token: tokens.admin3 });
    assert.equal(res.status, 400);
    const res2 = await t.api("GET", "/api/survey/admin/recipients?audience=employee&q[$gt]=", { token: tokens.admin2 });
    assert.equal(res2.status, 400);
  });
});

describe("dates are calendar days in the Dove Health timezone", () => {
  test("zoned day boundaries (EST, EDT and the DST change day)", () => {
    assert.equal(zonedDayStart("2026-12-10").toISOString(), "2026-12-10T05:00:00.000Z");
    assert.equal(zonedDayStart("2026-07-01").toISOString(), "2026-07-01T04:00:00.000Z");
    assert.equal(zonedDayStart("2026-03-08").toISOString(), "2026-03-08T05:00:00.000Z");
    assert.equal(zonedDayStart("2026-11-01").toISOString(), "2026-11-01T04:00:00.000Z");
    const r = parseRange({ from: "2026-12-01", to: "2026-12-10" });
    assert.equal(r.start.toISOString(), "2026-12-01T05:00:00.000Z");
    assert.equal(r.end.toISOString(), "2026-12-11T04:59:59.999Z");
  });

  test("a response at 11:30 pm Eastern is included in that day's filter and export", async () => {
    const id = await submit("client", { name: "Late Evening", email: "late@example.com" });
    await Response.updateOne({ _id: id }, { $set: { submittedAt: new Date("2026-12-11T04:30:00Z") } }); // 11:30 pm ET on Dec 10
    const inDay = await t.api("GET", "/api/survey/admin/responses?type=client&from=2026-12-10&to=2026-12-10", { token: tokens.admin3 });
    assert.ok(inDay.data.items.some((r) => r.id === id));
    const nextDay = await t.api("GET", "/api/survey/admin/responses?type=client&from=2026-12-11&to=2026-12-11", { token: tokens.admin3 });
    assert.ok(!nextDay.data.items.some((r) => r.id === id));
    const csv = await t.api("GET", "/api/survey/admin/exports/responses.csv?type=client&from=2026-12-10&to=2026-12-10", { token: tokens.admin3 });
    assert.ok(csv.data.toString("utf8").includes("Late Evening"));
    assert.ok(csv.data.toString("utf8").includes("12/10/2026, 23:30"));
  });
});

describe("export accuracy", () => {
  test("CSV rows, averages and masking match the database and analytics", async () => {
    await Response.deleteMany({ surveyType: "employee" });
    const ratings = [5, 4, 4, 2, 1, 3, 5];
    for (const [i, r] of ratings.entries()) await submit("employee", { name: `Person ${"ABCDEFG"[i]}`, email: `person.number${i}@example.com`, rating: r, comment: i === 0 ? '=HYPERLINK("x")' : "" });

    const csv = (await t.api("GET", "/api/survey/admin/exports/responses.csv?type=employee", { token: tokens.admin3 })).data.toString("utf8");
    const { records } = parseCsv(csv);
    assert.equal(records.length, ratings.length);
    assert.deepEqual(records.map((r) => Number(r.average_rating)).sort(), [...ratings].sort());
    assert.ok(records.every((r) => /^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}$/.test(r.submitted)));
    assert.ok(!/person\.number\d@/.test(csv), "full emails leaked into masked export");
    assert.ok(csv.includes("per***@example.com"));
    assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`), "formula not neutralised");

    const analytics = (await t.api("GET", "/api/survey/admin/analytics/employee?days=all", { token: tokens.admin3 })).data;
    const expected = Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) / 100;
    assert.equal(analytics.summary.average, expected);
    assert.equal(analytics.summary.responses, ratings.length);
  });
});

describe("encryption at rest", () => {
  test("no collection stores a full email or phone in clear text", async () => {
    await t.api("POST", "/api/survey/admin/recipients", {
      token: tokens.admin2,
      body: { audience: "client", name: "Clear Text", email: "clear.text.check@example.com", phone: "410-555-7788", tags: [] },
    });
    await submit("client", { name: "Clear Text", email: "clear.text.check@example.com" });
    const db = mongoose.connection.db;
    const names = (await db.listCollections().toArray()).map((c) => c.name).filter((n) => n.startsWith("survey_"));
    for (const name of names) {
      const dump = JSON.stringify(await db.collection(name).find({}).toArray());
      assert.ok(!dump.includes("clear.text.check@"), `${name} contains a clear-text email`);
      assert.ok(!dump.includes("5557788"), `${name} contains a clear-text phone`);
    }
  });

  test("public and list endpoints never return encrypted fields", async () => {
    const list = await t.api("GET", "/api/survey/admin/responses?type=client", { token: tokens.admin3 });
    assert.ok(!JSON.stringify(list.data).includes("v1:"));
    const recips = await t.api("GET", "/api/survey/admin/recipients?audience=client", { token: tokens.admin2 });
    assert.ok(!JSON.stringify(recips.data).includes("v1:"));
  });

  test("invitation tokens are redacted from access-log URLs", () => {
    assert.equal(redactUrl("/api/survey/public/invitations/abcDEF123_-xyz?x=1"), "/api/survey/public/invitations/[redacted]?x=1");
    assert.equal(redactUrl("/api/contact"), "/api/contact");
  });
});

describe("campaign edge cases", () => {
  let id;
  before(async () => {
    const res = await t.api("POST", "/api/survey/admin/campaigns", {
      token: tokens.admin2,
      body: { name: "Edge cases", surveyType: "client", audience: { mode: "all" }, recurring: false },
    });
    id = res.data.campaign.id;
  });

  test("a sent one-off campaign switched to recurring gets a next run", async () => {
    await t.api("POST", `/api/survey/admin/campaigns/${id}/send`, { token: tokens.admin2, body: {} });
    await runSchedulerTick();
    const c = (await t.api("GET", `/api/survey/admin/campaigns/${id}`, { token: tokens.admin2 })).data.campaign;
    const res = await t.api("PUT", `/api/survey/admin/campaigns/${id}`, { token: tokens.admin2, body: { ...c, recurring: true, intervalDays: 15 } });
    assert.equal(res.status, 200);
    assert.ok(res.data.campaign.nextRunAt, "recurring active campaign has no nextRunAt");
    const days = (new Date(res.data.campaign.nextRunAt) - new Date(c.lastRunAt)) / 86_400_000;
    assert.ok(Math.abs(days - 15) < 0.01);
  });

  test("starting an already-running schedule is refused", async () => {
    const res = await t.api("POST", `/api/survey/admin/campaigns/${id}/activate`, { token: tokens.admin2, body: {} });
    assert.equal(res.status, 400);
  });

  test("manual retries use a fresh idempotency key; automatic retries keep it", async () => {
    await t.api("POST", "/api/survey/admin/recipients", { token: tokens.admin2, body: { audience: "client", name: "Retry Person", email: "retry@example.com", tags: [] } });
    const keys = [];
    let fail = 2;
    setTestSendHook(async ({ to }) => {
      if (to !== "retry@example.com") return;
      if (fail-- > 0) throw new EmailError("validation_error: temporary test failure", { retryable: fail > 0 });
    });
    const before = memoryOutbox.length;
    await t.api("POST", `/api/survey/admin/campaigns/${id}/send`, { token: tokens.admin2, body: {} });
    await runSchedulerTick();
    const inv = await Invitation.findOne({ campaign: id }).populate("recipient", "name").sort({ _id: -1 }).lean();
    assert.equal(inv.recipient.name, "Retry Person");
    await Invitation.updateOne({ _id: inv._id }, { $set: { nextAttemptAt: new Date() } });
    await runSchedulerTick();
    assert.equal((await Invitation.findById(inv._id).lean()).status, "failed");
    const run = String(inv.run);
    await t.api("POST", `/api/survey/admin/campaigns/${id}/runs/${run}/retry`, { token: tokens.admin2 });
    await new Promise((r) => setTimeout(r, 200));
    await runSchedulerTick();
    setTestSendHook(null);
    const sent = memoryOutbox.slice(before).filter((m) => m.to === "retry@example.com");
    assert.equal(sent.length, 1);
    keys.push(sent[0].idempotencyKey);
    assert.match(keys[0], new RegExp(`^survey-invitation-${inv._id}-1-`));
    assert.equal((await Invitation.findById(inv._id).lean()).status, "sent");
  });

  test("invitations held through a long pause are re-dated before sending", async () => {
    const res = await t.api("POST", "/api/survey/admin/campaigns", {
      token: tokens.admin2,
      body: { name: "Long pause", surveyType: "client", audience: { mode: "all" }, recurring: true, intervalDays: 15 },
    });
    const cid = res.data.campaign.id;
    await t.api("POST", `/api/survey/admin/campaigns/${cid}/activate`, { token: tokens.admin2, body: {} });
    await runSchedulerTick(); // round 1 is created and sent
    // Simulate a round that sat "held" for longer than the link lifetime.
    await Invitation.updateMany({ campaign: cid }, { $set: { status: "held", expiresAt: new Date(Date.now() - 86_400_000) } });
    await Campaign.updateOne({ _id: cid }, { $set: { status: "paused" } });
    await t.api("POST", `/api/survey/admin/campaigns/${cid}/resume`, { token: tokens.admin2 });
    await runSchedulerTick();
    const invs = await Invitation.find({ campaign: cid, cycle: 1 }).lean();
    assert.ok(invs.length > 0);
    assert.ok(invs.every((i) => i.status === "sent" && i.expiresAt > new Date(Date.now() + 29 * 86_400_000)));
  });
});

describe("startup", () => {
  test("concurrent first starts (web + worker) seed default questions once", async () => {
    await Survey.deleteMany({});
    await Question.deleteMany({});
    await Promise.all([ensureSurveyDefaults(), ensureSurveyDefaults(), ensureSurveyDefaults()]);
    assert.equal(await Question.countDocuments({ surveyType: "employee" }), 7);
    assert.equal(await Question.countDocuments({ surveyType: "client" }), 5);
    // Shipped access settings: employees by invitation only, clients via the direct link.
    assert.equal((await Survey.findOne({ type: "employee" }).lean()).allowPublicResponses, false);
    assert.equal((await Survey.findOne({ type: "client" }).lean()).allowPublicResponses, true);
  });
});
