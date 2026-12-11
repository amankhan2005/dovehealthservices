// Confirmed respondent requirements:
//  - clients answer the public survey without any account, password or login;
//  - the employee survey is never public: employees answer it in the employee portal
//    (employee.dovehealthservices.com, Google sign-in — employee-portal.test.js);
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
  hr = await t.signInAdmin({ autoReauth: true }); // sending campaigns asks for the password
});
after(async () => {
  await t?.close();
});

async function answersFor(type) {
  const { questions } = (await t.getSurvey(type)).data;
  const answers = {};
  for (const q of questions) {
    if (q.type === "rating") answers[q.id] = 4;
    if (q.type === "single_choice") answers[q.id] = q.options[0].value;
    if (q.type === "multi_choice") answers[q.id] = [q.options[0].value];
    if (q.type === "text") answers[q.id] = "All good.";
  }
  return answers;
}

// Always the PUBLIC API: the employee survey must be refused there.
const respond = async (type, extra = {}) =>
  t.api("POST", `/api/survey/public/surveys/${type}/responses`, {
    body: { name: "Robin Example", email: "robin.example@example.org", consent: true, answers: await answersFor(type), ...extra },
  });

const tokenFrom = (text) => decodeURIComponent(text.match(/invite=([A-Za-z0-9_%-]+)/)[1]);

describe("no respondent login; access settings", () => {
  test("only the client survey is public; the employee survey and its questions are not exposed", async () => {
    const cli = (await t.api("GET", "/api/survey/public/surveys/client")).data.survey;
    assert.equal(cli.allowPublicResponses, true);
    const emp = await t.api("GET", "/api/survey/public/surveys/employee");
    assert.equal(emp.status, 404);
    const empQuestions = (await t.getSurvey("employee")).data.questions;
    assert.ok(empQuestions.length > 0);
    assert.ok(!empQuestions.some((q) => JSON.stringify(emp.data).includes(q.prompt)), "no employee question text in the public answer");
  });

  test("clients submit through the direct link with no invitation, account or Authorization header", async () => {
    const res = await respond("client");
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.ok(res.data.thankYouMessage, "no confirmation message");
  });

  test("nobody can submit the employee survey through a public route, with or without a token", async () => {
    const before = await (await import("../models/index.js")).Response.countDocuments({ surveyType: "employee" });
    assert.equal((await respond("employee")).status, 404);
    assert.equal((await respond("employee", { inviteToken: "not-a-real-token" })).status, 404);
    assert.equal(await (await import("../models/index.js")).Response.countDocuments({ surveyType: "employee" }), before);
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
    const emp = (await t.getSurvey("employee")).data.survey;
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
    // Employees are sent to the employee portal (sign-in), never to the public /survey page.
    assert.ok(sent.every((m) => m.text.includes("https://employee.site.test/survey") && !/invite=|site\.test\/survey\/employee/.test(m.text)));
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
    const { decrypt } = await import("../lib/crypto.js");
    const empInv = await Invitation.findOne({ surveyType: "employee" }).select("+tokenEnc").lean();
    const cliMail = memoryOutbox.find((m) => m.to === "casey.client@example.org");
    const wrong1 = await respond("client", { inviteToken: decrypt(empInv.tokenEnc) });
    const wrong2 = await respond("employee", { inviteToken: tokenFrom(cliMail.text) });
    assert.equal(wrong1.status, 400);
    assert.equal(wrong2.status, 404, "the employee survey has no public route at all");
  });

  test("an employee invitation sends employees to the portal, not to a public form", async () => {
    const { decrypt } = await import("../lib/crypto.js");
    const inv = await Invitation.findOne({ surveyType: "employee" }).select("+tokenEnc").lean();
    const opened = await t.api("GET", `/api/survey/public/invitations/${encodeURIComponent(decrypt(inv.tokenEnc))}`);
    assert.equal(opened.data.status, "employee_portal");
    assert.equal(opened.data.portalUrl, "https://employee.site.test/survey");
    assert.ok(!opened.data.recipient, "the invitee's name and email are not disclosed");
  });

  test("a client invitation works once; an expired one is refused", async () => {
    const token = tokenFrom(memoryOutbox.find((m) => m.to === "casey.client@example.org").text);
    const opened = await t.api("GET", `/api/survey/public/invitations/${encodeURIComponent(token)}`);
    assert.equal(opened.data.status, "valid");
    assert.equal((await respond("client", { inviteToken: token, email: "casey.client@example.org" })).status, 201);
    assert.equal((await respond("client", { inviteToken: token, email: "casey.client@example.org" })).status, 409);
    const other = tokenFrom(memoryOutbox.find((m) => m.to === "chris.client@example.org").text);
    const inv = await Invitation.findOne({ surveyType: "client", completedAt: null });
    inv.expiresAt = new Date(Date.now() - 1000);
    await inv.save();
    assert.equal((await respond("client", { inviteToken: other, email: "chris.client@example.org" })).status, 410);
  });
});

describe("admin privacy", () => {
  test("emails are masked as abc***@domain in dashboard lists", async () => {
    const responses = await t.api("GET", "/api/survey/admin/responses?type=client", { token: hr });
    assert.equal(responses.status, 200);
    assert.ok(responses.data.items.length > 0);
    assert.ok(responses.data.items.every((r) => /^[a-z0-9.]{1,3}\*\*\*@example\.org$/.test(r.email)), JSON.stringify(responses.data.items.map((r) => r.email)));
    assert.ok(responses.data.items.some((r) => r.email === "rob***@example.org"));
    assert.ok(!JSON.stringify(responses.data).includes("robin.example@example.org"));
    const recipients = await t.api("GET", "/api/survey/admin/recipients?audience=client", { token: hr });
    assert.deepEqual(recipients.data.items.map((r) => r.email).sort(), ["cas***@example.org", "chr***@example.org"]);
    assert.ok(!JSON.stringify(recipients.data).includes("casey.client@example.org"));
  });
});

describe("main-domain URLs (/survey and /admin on one domain)", () => {
  test("client links use <domain>/survey/client; employee links use the employee portal", async () => {
    const cli = await t.api("POST", "/api/survey/admin/campaigns/preview-email", { token: hr, body: { surveyType: "client" } });
    assert.ok(cli.data.html.includes("https://site.test/survey/client?invite=PREVIEW"));
    const emp = await t.api("POST", "/api/survey/admin/campaigns/preview-email", { token: hr, body: { surveyType: "employee" } });
    assert.ok(emp.data.html.includes("https://employee.site.test/survey"));
    assert.ok(!emp.data.html.includes("site.test/survey/employee"));
    const system = await t.api("GET", "/api/survey/admin/system", { token: hr });
    assert.equal(system.data.publicUrl, "https://site.test/survey");
    assert.ok(memoryOutbox.length > 0);
    for (const m of memoryOutbox) {
      assert.ok(/https:\/\/site\.test\/survey\/client\?invite=[A-Za-z0-9_-]+/.test(m.text) || m.text.includes("https://employee.site.test/survey"), m.text);
    }
  });

  test("CORS: the main domain may call the API; the old survey subdomain and other sites may not", async () => {
    const cors = async (origin) => (await fetch(`${t.base}/api/survey/public/surveys/client`, { headers: { Origin: origin } })).headers.get("access-control-allow-origin");
    assert.equal(await cors("https://site.test"), "https://site.test");
    assert.equal(await cors("https://survey.dovehealthservices.com"), null);
    assert.equal(await cors("https://evil.example"), null);
  });
});
