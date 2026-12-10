// Confirmed respondent requirements:
//  - employees and clients answer without any account, password or login;
//  - each audience gets only its own survey link;
//  - the client page shows friendly wording, never an internal label;
//  - admin views mask emails as abc***@domain.
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { AdminUser, Invitation, Survey } from "../models/index.js";
import { memoryOutbox } from "../services/mailer.js";
import { runSchedulerTick } from "../services/scheduler.js";
import { ensureSurveyDefaults } from "../services/defaults.js";

let t;
let hr;
const PASSWORD = "Correct-horse-42-battery";

before(async () => {
  t = await startTestServer();
  await AdminUser.create({ name: "hr", email: "hr@dove.test", role: "super_admin", passwordHash: await bcrypt.hash(PASSWORD, 4) });
  hr = (await t.api("POST", "/api/survey/auth/login", { body: { email: "hr@dove.test", password: PASSWORD } })).data.token;
});
after(async () => {
  await t?.close();
});

async function answersFor(type) {
  const { questions } = (await t.api("GET", `/api/survey/public/surveys/${type}`)).data;
  const answers = {};
  for (const q of questions) {
    if (q.type === "rating") answers[q.id] = 4;
    if (q.type === "single_choice") answers[q.id] = q.options[0].value;
    if (q.type === "multi_choice") answers[q.id] = [q.options[0].value];
    if (q.type === "text") answers[q.id] = "All good.";
  }
  return answers;
}

const respond = async (type, extra = {}) =>
  t.api("POST", `/api/survey/public/surveys/${type}/responses`, {
    body: { name: "Robin Example", email: "robin.example@example.org", consent: true, answers: await answersFor(type), ...extra },
  });

const tokenFrom = (text) => decodeURIComponent(text.match(/invite=([A-Za-z0-9_%-]+)/)[1]);

describe("no respondent login; access settings", () => {
  test("defaults: employee survey is invitation-only, client feedback is open", async () => {
    const emp = (await t.api("GET", "/api/survey/public/surveys/employee")).data.survey;
    const cli = (await t.api("GET", "/api/survey/public/surveys/client")).data.survey;
    assert.equal(emp.allowPublicResponses, false);
    assert.equal(cli.allowPublicResponses, true);
  });

  test("clients submit through the direct link with no invitation, account or Authorization header", async () => {
    const res = await respond("client");
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.ok(res.data.thankYouMessage, "no confirmation message");
  });

  test("employees cannot submit without a valid invitation", async () => {
    const none = await respond("employee");
    assert.equal(none.status, 403);
    assert.match(none.data.message || none.data.error || "", /invitation/i);
    assert.equal((await respond("employee", { inviteToken: "not-a-real-token" })).status, 400);
  });

  test("name and email are still required from respondents", async () => {
    const res = await t.api("POST", "/api/survey/public/surveys/client/responses", {
      body: { consent: true, answers: await answersFor("client") },
    });
    assert.equal(res.status, 400);
    assert.ok(res.data.errors.name && res.data.errors.email);
  });

  test("the admin dashboard API stays protected", async () => {
    for (const p of ["/api/survey/admin/responses?type=client", "/api/survey/admin/recipients?audience=client", "/api/survey/admin/campaigns"]) {
      assert.equal((await t.api("GET", p)).status, 401, p);
    }
  });
});

describe("client-facing wording", () => {
  test("the client page heading is friendly and not an internal label", async () => {
    const { survey } = (await t.api("GET", "/api/survey/public/surveys/client")).data;
    assert.equal(survey.title, "We'd Love to Hear About Your Experience");
    assert.doesNotMatch(survey.title, /client/i);
    const emp = (await t.api("GET", "/api/survey/public/surveys/employee")).data.survey;
    assert.equal(emp.title, "Employee Feedback Survey");
  });

  test("an untouched old default heading is replaced; an admin's own heading is kept", async () => {
    await Survey.updateOne({ type: "client" }, { $set: { title: "Client Feedback Survey" } });
    await ensureSurveyDefaults();
    assert.equal((await Survey.findOne({ type: "client" }).lean()).title, "We'd Love to Hear About Your Experience");

    await Survey.updateOne({ type: "client" }, { $set: { title: "Tell Us About Your Experience" } });
    await ensureSurveyDefaults();
    assert.equal((await Survey.findOne({ type: "client" }).lean()).title, "Tell Us About Your Experience");
    await Survey.updateOne({ type: "client" }, { $set: { title: "We'd Love to Hear About Your Experience" } });
  });
});

describe("each audience receives only its own link", () => {
  const ids = {};

  test("set up employees and clients", async () => {
    for (const [audience, name, email] of [
      ["employee", "Erin Staff", "erin.staff@dove.test"],
      ["employee", "Eli Nurse", "eli.nurse@dove.test"],
      ["client", "Casey Client", "casey.client@example.org"],
      ["client", "Chris Client", "chris.client@example.org"],
    ]) {
      const res = await t.api("POST", "/api/survey/admin/recipients", { token: hr, body: { audience, name, email, tags: [] } });
      assert.equal(res.status, 201, JSON.stringify(res.data));
      ids[email] = res.data.recipient.id;
    }
  });

  test("an employee campaign never emails clients, even if a client is selected", async () => {
    const created = await t.api("POST", "/api/survey/admin/campaigns", {
      token: hr,
      body: {
        name: "Employee pulse",
        surveyType: "employee",
        audience: { mode: "selected", recipientIds: [ids["erin.staff@dove.test"], ids["eli.nurse@dove.test"], ids["casey.client@example.org"]] },
        recurring: false,
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const start = memoryOutbox.length;
    await t.api("POST", `/api/survey/admin/campaigns/${created.data.campaign.id}/send`, { token: hr, body: {} });
    await runSchedulerTick();
    const sent = memoryOutbox.slice(start);
    assert.deepEqual(sent.map((m) => m.to).sort(), ["eli.nurse@dove.test", "erin.staff@dove.test"]);
    assert.ok(sent.every((m) => /https:\/\/site\.test\/survey\/employee\?invite=/.test(m.text)));
  });

  test("a client campaign emails only clients, with the client link and friendly wording", async () => {
    const created = await t.api("POST", "/api/survey/admin/campaigns", {
      token: hr,
      body: { name: "Client feedback", surveyType: "client", audience: { mode: "all" }, recurring: false },
    });
    const start = memoryOutbox.length;
    await t.api("POST", `/api/survey/admin/campaigns/${created.data.campaign.id}/send`, { token: hr, body: {} });
    await runSchedulerTick();
    const sent = memoryOutbox.slice(start);
    assert.deepEqual(sent.map((m) => m.to).sort(), ["casey.client@example.org", "chris.client@example.org"]);
    for (const m of sent) {
      assert.match(m.text, /https:\/\/site\.test\/survey\/client\?invite=/);
      assert.doesNotMatch(m.text, /\/employee\?/);
      assert.doesNotMatch(`${m.subject} ${m.html}`, /client survey|client feedback survey/i);
    }
  });

  test("an employee invitation cannot be used on the client survey (or vice versa)", async () => {
    const empMail = memoryOutbox.find((m) => m.to === "erin.staff@dove.test");
    const cliMail = memoryOutbox.find((m) => m.to === "casey.client@example.org");
    const wrong1 = await respond("client", { inviteToken: tokenFrom(empMail.text) });
    const wrong2 = await respond("employee", { inviteToken: tokenFrom(cliMail.text) });
    assert.equal(wrong1.status, 400);
    assert.equal(wrong2.status, 400);
  });

  test("an employee with a valid invitation submits without logging in; each link works once", async () => {
    const token = tokenFrom(memoryOutbox.find((m) => m.to === "erin.staff@dove.test").text);
    const opened = await t.api("GET", `/api/survey/public/invitations/${encodeURIComponent(token)}`);
    assert.equal(opened.data.status, "valid");
    assert.equal(opened.data.surveyType, "employee");
    const res = await respond("employee", { inviteToken: token });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.ok(res.data.thankYouMessage);
    assert.equal((await respond("employee", { inviteToken: token })).status, 409);
  });

  test("an expired employee invitation is refused", async () => {
    const token = tokenFrom(memoryOutbox.find((m) => m.to === "eli.nurse@dove.test").text);
    const inv = await Invitation.findOne({ surveyType: "employee", completedAt: null });
    inv.expiresAt = new Date(Date.now() - 1000);
    await inv.save();
    assert.equal((await respond("employee", { inviteToken: token })).status, 410);
  });
});

describe("admin privacy", () => {
  test("emails are masked as abc***@domain in dashboard lists", async () => {
    const responses = await t.api("GET", "/api/survey/admin/responses?type=client", { token: hr });
    assert.equal(responses.status, 200);
    assert.ok(responses.data.items.length > 0);
    assert.ok(responses.data.items.every((r) => r.email === "rob***@example.org"), JSON.stringify(responses.data.items.map((r) => r.email)));
    const recipients = await t.api("GET", "/api/survey/admin/recipients?audience=client", { token: hr });
    assert.deepEqual(recipients.data.items.map((r) => r.email).sort(), ["cas***@example.org", "chr***@example.org"]);
    assert.ok(!JSON.stringify(recipients.data).includes("casey.client@example.org"));
  });
});

describe("main-domain URLs (/survey and /admin on one domain)", () => {
  test("invitation and preview links use <domain>/survey/<type>", async () => {
    for (const surveyType of ["employee", "client"]) {
      const res = await t.api("POST", "/api/survey/admin/campaigns/preview-email", { token: hr, body: { surveyType } });
      assert.equal(res.status, 200);
      assert.ok(res.data.html.includes(`https://site.test/survey/${surveyType}?invite=PREVIEW`), surveyType);
    }
    const system = await t.api("GET", "/api/survey/admin/system", { token: hr });
    assert.equal(system.data.publicUrl, "https://site.test/survey");
    assert.ok(memoryOutbox.length > 0);
    for (const m of memoryOutbox) assert.match(m.text, /https:\/\/site\.test\/survey\/(employee|client)\?invite=[A-Za-z0-9_-]+/);
  });

  test("CORS: the main domain may call the API; the old survey subdomain and other sites may not", async () => {
    const cors = async (origin) => (await fetch(`${t.base}/api/survey/public/surveys/client`, { headers: { Origin: origin } })).headers.get("access-control-allow-origin");
    assert.equal(await cors("https://site.test"), "https://site.test");
    assert.equal(await cors("https://survey.dovehealthservices.com"), null);
    assert.equal(await cors("https://evil.example"), null);
  });
});
