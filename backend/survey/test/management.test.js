// Survey management: public links, on/off, "Send survey link", automatic emails per survey,
// unsubscribe/bounce suppression, delivery history and linked responses.
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { AuditLog, Campaign, LinkDelivery, Recipient } from "../models/index.js";
import { config } from "../config.js";
import { memoryOutbox, setTestSendHook, EmailError } from "../services/mailer.js";
import { runSchedulerTick } from "../services/scheduler.js";

let t;
let admin; // confirms the password automatically when asked (as the dashboard would)
let plain; // never confirms: to check what needs the password
const DAY = 86_400_000;

async function answersFor(type) {
  const { questions } = (await t.getSurvey(type)).data;
  const answers = {};
  for (const q of questions) {
    if (q.type === "rating") answers[q.id] = 4;
    if (q.type === "single_choice") answers[q.id] = q.options[0].value;
    if (q.type === "multi_choice") answers[q.id] = [q.options[0].value];
    if (q.type === "text") answers[q.id] = "Fine.";
  }
  return answers;
}
const respond = async (type, email, extra = {}) =>
  t.submitSurvey(type, { name: "Sam Respondent", email, consent: true, answers: await answersFor(type), ...extra });
const overview = async () => Object.fromEntries((await t.api("GET", "/api/survey/admin/management", { token: admin })).data.surveys.map((s) => [s.type, s]));
const sendLink = (type, body, token = admin) => t.api("POST", `/api/survey/admin/management/${type}/send-link`, { token, body });
const setAuto = (type, body, token = admin) => t.api("PUT", `/api/survey/admin/management/${type}/automation`, { token, body });
const outboxSince = (n) => memoryOutbox.slice(n);
const tokenFromUnsubscribe = (text) => decodeURIComponent(text.match(/unsubscribe\?t=([^\s]+)/)[1]);

before(async () => {
  t = await startTestServer();
  admin = await t.signInAdmin({ autoReauth: true });
  plain = await t.signInAdmin();
  for (const [audience, name, email] of [
    ["employee", "Erin Staff", "erin.staff@dove.test"],
    ["employee", "Eli Nurse", "eli.nurse@dove.test"],
    ["client", "Casey Client", "casey.client@example.org"],
    ["client", "Chris Client", "chris.client@example.org"],
  ]) {
    const r = await t.api("POST", "/api/survey/admin/recipients", { token: admin, body: { audience, name, email, tags: [] } });
    assert.equal(r.status, 201, JSON.stringify(r.data));
  }
});
after(async () => {
  config.emailTransport = "memory";
  config.linkResendHours = 0;
  config.resubmitHours = 0;
  setTestSendHook(null);
  await t?.close();
});

describe("public survey access and on/off", () => {
  test("the client survey is public (no invitation, account or email list); the employee survey is not", async () => {
    assert.equal((await t.api("GET", "/api/survey/public/surveys/client")).status, 200);
    const res = await respond("client", "walk.in.client@example.org");
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.equal((await t.api("GET", "/api/survey/public/surveys/employee")).status, 404);
    assert.equal((await t.api("POST", "/api/survey/public/surveys/employee/responses", { body: { name: "Sam Respondent", email: "walk.in@example.org", consent: true, answers: await answersFor("employee") } })).status, 404);
  });

  test("each survey can be switched off independently; a switched-off survey says so and refuses responses", async () => {
    const off = await t.api("PUT", "/api/survey/admin/management/client/active", { token: admin, body: { active: false } });
    assert.equal(off.status, 200);
    const page = await t.api("GET", "/api/survey/public/surveys/client");
    assert.equal(page.status, 404);
    assert.equal(page.data.code, "SURVEY_INACTIVE");
    assert.match(page.data.message, /isn't open/);
    assert.equal((await t.api("GET", "/api/survey/public/surveys/employee")).status, 404, "the employee survey is never public");
    const s = await overview();
    assert.equal(s.client.active, false);
    assert.equal(s.employee.active, true);
    assert.equal((await t.api("PUT", "/api/survey/admin/management/client/active", { token: admin, body: { active: true } })).status, 200);
    assert.equal((await t.api("GET", "/api/survey/public/surveys/client")).status, 200);
    assert.ok(await AuditLog.exists({ action: "survey.deactivated", targetId: "client" }));
  });

  test("the same email can't flood a public survey (duplicate guard), without accounts", async () => {
    config.resubmitHours = 24;
    try {
      assert.equal((await respond("client", "repeat.person@example.org")).status, 201);
      const again = await respond("client", "Repeat.Person@example.org");
      assert.equal(again.status, 409);
      assert.equal(again.data.code, "ALREADY_SUBMITTED");
      assert.equal((await respond("employee", "repeat.person@example.org")).status, 201, "other survey is separate");
    } finally {
      config.resubmitHours = 0;
    }
  });
});

describe("Send survey link (optional, one address)", () => {
  let delivery;

  test("emails the public survey URL (no invitation needed) with an unsubscribe link, and records it masked", async () => {
    const start = memoryOutbox.length;
    const res = await sendLink("client", { email: "Pat.Link@Example.org", name: "Pat Link" });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    delivery = res.data.delivery;
    assert.equal(delivery.status, "sent");
    assert.equal(delivery.email, "pat***@example.org");
    const [mail] = outboxSince(start);
    assert.equal(mail.to, "pat.link@example.org");
    assert.ok(/https:\/\/site\.test\/survey(\s|$)/.test(mail.text), mail.text);
    assert.ok(!mail.text.includes("?invite="), "public link, not an invitation");
    assert.match(mail.text, /unsubscribe\?t=/);
    assert.ok(!JSON.stringify(res.data).includes("pat.link@example.org"), "no full address in the response");
    const history = (await t.api("GET", "/api/survey/admin/management/client/history", { token: admin })).data;
    assert.equal(history.individual[0].id, delivery.id);
  });

  test("duplicates, a switched-off survey and bad input are refused", async () => {
    config.linkResendHours = 24;
    try {
      const dup = await sendLink("client", { email: "pat.link@example.org" });
      assert.equal(dup.status, 409);
      assert.equal(dup.data.code, "ALREADY_SENT");
      assert.equal((await sendLink("employee", { email: "pat.link@example.org" })).status, 201, "a different survey is a different link");
    } finally {
      config.linkResendHours = 0;
    }
    assert.equal((await sendLink("client", { email: "not-an-email" })).status, 400);
    await t.api("PUT", "/api/survey/admin/management/client/active", { token: admin, body: { active: false } });
    assert.equal((await sendLink("client", { email: "someone.new@example.org" })).status, 400);
    await t.api("PUT", "/api/survey/admin/management/client/active", { token: admin, body: { active: true } });
  });

  test("regression: a log-mode (not sent) or failed attempt doesn't block a real send; a real send does", async () => {
    config.linkResendHours = 24;
    const address = "retry.person@example.org";
    try {
      config.emailTransport = "log";
      const first = await sendLink("employee", { email: address });
      assert.equal(first.status, 201);
      assert.equal(first.data.delivery.status, "not_sent");
      const again = await sendLink("employee", { email: address });
      assert.equal(again.status, 201, `log-mode retry must not be "already sent": ${JSON.stringify(again.data)}`);
      assert.equal(again.data.delivery.status, "not_sent");

      config.emailTransport = "memory";
      setTestSendHook(async () => {
        throw new EmailError("rate_limit_exceeded", { retryable: true });
      });
      const failed = await sendLink("employee", { email: address });
      assert.equal(failed.data.delivery.status, "failed");
      setTestSendHook(null);

      // Email delivery on: the address can now be sent the link for real…
      const start = memoryOutbox.length;
      const real = await sendLink("employee", { email: address });
      assert.equal(real.status, 201);
      assert.equal(real.data.delivery.status, "sent");
      assert.equal(memoryOutbox.length, start + 1);
      // …and only that real send blocks a repeat within the window.
      const dup = await sendLink("employee", { email: address });
      assert.equal(dup.status, 409);
      assert.equal(dup.data.code, "ALREADY_SENT");
      assert.equal(memoryOutbox.length, start + 1);
      const history = (await t.api("GET", "/api/survey/admin/management/employee/history", { token: admin })).data.individual.filter((d) => d.email === "ret***@example.org");
      assert.deepEqual(history.map((d) => d.status), ["sent", "failed", "not_sent", "not_sent"], "every attempt is recorded, newest first");
    } finally {
      config.emailTransport = "memory";
      config.linkResendHours = 0;
      setTestSendHook(null);
    }
  });

  test("with SURVEY_EMAIL_TRANSPORT=log nothing is sent, and it says so", async () => {
    config.emailTransport = "log";
    const start = memoryOutbox.length;
    try {
      const res = await sendLink("client", { email: "log.mode@example.org" });
      assert.equal(res.status, 201);
      assert.equal(res.data.delivery.status, "not_sent");
      assert.equal(res.data.delivery.deliveryStatus, "not_sent");
      assert.equal((await t.api("GET", "/api/survey/admin/management", { token: admin })).data.emailTransport, "log");
    } finally {
      config.emailTransport = "memory";
    }
    assert.equal(memoryOutbox.length, start);
  });

  test("a provider error is recorded as failed, without the address", async () => {
    setTestSendHook(async () => {
      throw new EmailError("validation_error: Invalid `to` field: fail.me@example.org", { retryable: false });
    });
    try {
      const res = await sendLink("client", { email: "fail.me@example.org" });
      assert.equal(res.data.delivery.status, "failed");
      assert.match(res.data.delivery.error, /validation_error/);
      assert.ok(!res.data.delivery.error.includes("fail.me@example.org"));
    } finally {
      setTestSendHook(null);
    }
  });

  test("responses from that address are linked; viewing them and revealing the address are audited", async () => {
    assert.equal((await respond("client", "pat.link@example.org")).status, 201);
    const history = (await t.api("GET", "/api/survey/admin/management/client/history", { token: admin })).data;
    const row = history.individual.find((d) => d.id === delivery.id);
    assert.equal(row.responded, true);
    const linked = await t.api("GET", `/api/survey/admin/management/deliveries/${delivery.id}/responses`, { token: admin });
    assert.equal(linked.status, 200);
    assert.equal(linked.data.items.length, 1);
    assert.equal(linked.data.items[0].email, "pat***@example.org");
    assert.ok(!JSON.stringify(linked.data).includes("pat.link@example.org"));
    assert.ok(await AuditLog.exists({ action: "delivery.responses_viewed" }));

    const noStepUp = await t.api("POST", `/api/survey/admin/management/deliveries/${delivery.id}/reveal-contact`, { token: plain, body: { reason: "Follow up" } });
    assert.equal(noStepUp.data.code, "REAUTH_REQUIRED");
    const reveal = await t.api("POST", `/api/survey/admin/management/deliveries/${delivery.id}/reveal-contact`, { token: admin, body: { reason: "Follow up" } });
    assert.equal(reveal.data.email, "pat.link@example.org");
    assert.ok(await AuditLog.exists({ action: "contact.revealed", targetType: "link_delivery" }));
  });
});

describe("automatic emails: separate client and employee schedules", () => {
  test("turning automatic emails on needs the password; turning them off doesn't", async () => {
    assert.equal((await setAuto("client", { enabled: true, intervalDays: 7 }, plain)).data.code, "REAUTH_REQUIRED");
    assert.equal((await setAuto("client", { enabled: false, intervalDays: 7 }, plain)).status, 200);
  });

  test("client schedule: emails only the client list, once per cycle, then every N days", async () => {
    const res = await setAuto("client", { enabled: true, intervalDays: 7 });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.automation.enabled, true);
    assert.equal(res.data.automation.intervalDays, 7);
    assert.ok(new Date(res.data.automation.nextSendAt) <= new Date(Date.now() + 1000), "first send is due now");
    const s = await overview();
    assert.equal(s.employee.automation.enabled, false, "employee schedule is separate");

    const start = memoryOutbox.length;
    await runSchedulerTick();
    const sent = outboxSince(start);
    assert.deepEqual(sent.map((m) => m.to).sort(), ["casey.client@example.org", "chris.client@example.org"]);
    assert.ok(sent.every((m) => /https:\/\/site\.test\/survey\/client\?invite=/.test(m.text) && /unsubscribe\?t=/.test(m.text)));
    const after1 = (await overview()).client.automation;
    assert.ok(after1.lastSentAt);
    const days = (new Date(after1.nextSendAt) - new Date(after1.lastSentAt)) / DAY;
    assert.ok(Math.abs(days - 7) < 0.01, `${days}`);

    await runSchedulerTick();
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, start + 2, "no repeat sends in the same cycle");
    const history = (await t.api("GET", "/api/survey/admin/management/client/history", { token: admin })).data;
    assert.equal(history.automatic.length, 1);
    assert.equal(history.automatic[0].sent, 2);
  });

  test("employee schedule runs on its own interval and only emails employees", async () => {
    assert.equal((await setAuto("employee", { enabled: true, intervalDays: 30 })).status, 200);
    const start = memoryOutbox.length;
    await runSchedulerTick();
    assert.deepEqual(outboxSince(start).map((m) => m.to).sort(), ["eli.nurse@dove.test", "erin.staff@dove.test"]);
    const s = await overview();
    assert.ok(Math.abs((new Date(s.employee.automation.nextSendAt) - new Date(s.employee.automation.lastSentAt)) / DAY - 30) < 0.01);
    assert.ok(Math.abs((new Date(s.client.automation.nextSendAt) - new Date(s.client.automation.lastSentAt)) / DAY - 7) < 0.01, "client unchanged");
  });

  test("pause, resume and interval changes take effect without a deployment", async () => {
    const paused = (await setAuto("client", { enabled: false, intervalDays: 7 })).data.automation;
    assert.equal(paused.enabled, false);
    assert.equal(paused.nextSendAt, null);
    await Campaign.updateOne({ managedFor: "client" }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    const start = memoryOutbox.length;
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, start, "paused: nothing sent");
    const resumed = (await setAuto("client", { enabled: true, intervalDays: 7 })).data.automation;
    assert.equal(resumed.enabled, true);
    await runSchedulerTick();
    assert.equal(memoryOutbox.length, start + 2, "resumed: the overdue cycle runs once");

    const changed = (await setAuto("client", { enabled: true, intervalDays: 14 })).data.automation;
    assert.equal(changed.intervalDays, 14);
    const days = (new Date(changed.nextSendAt) - new Date(changed.lastSentAt)) / DAY;
    assert.ok(Math.abs(days - 14) < 0.01, `${days}`);
  });

  test("the automatic schedules are managed only from Surveys, not the Campaigns page", async () => {
    const list = (await t.api("GET", "/api/survey/admin/campaigns", { token: admin })).data.items;
    assert.ok(Array.isArray(list));
    assert.ok(!list.some((c) => /Automatic/.test(c.name)));
    const managed = await Campaign.findOne({ managedFor: "client" }).lean();
    assert.equal((await t.api("GET", `/api/survey/admin/campaigns/${managed._id}`, { token: admin })).status, 200, "history readable");
    assert.equal((await t.api("POST", `/api/survey/admin/campaigns/${managed._id}/archive`, { token: admin })).status, 409);
    assert.equal((await t.api("POST", `/api/survey/admin/campaigns/${managed._id}/send`, { token: admin, body: {} })).status, 409);
  });
});

describe("unsubscribe and bounces", () => {
  test("the unsubscribe link stops automatic and individual emails to that address (that survey only)", async () => {
    const mail = memoryOutbox.find((m) => m.to === "casey.client@example.org");
    const token = tokenFromUnsubscribe(mail.text);
    assert.equal((await t.api("POST", "/api/survey/public/unsubscribe", { body: { t: `${token.slice(0, -2)}xx` } })).status, 400, "tampered link refused");
    const res = await t.api("POST", "/api/survey/public/unsubscribe", { body: { t: token } });
    assert.equal(res.status, 200);
    assert.equal(res.data.surveyType, "client");
    const recipients = (await t.api("GET", "/api/survey/admin/recipients?audience=client", { token: admin })).data.items;
    assert.equal(recipients.find((r) => r.email.startsWith("cas")).suppressed, "unsubscribed");
    assert.equal((await overview()).client.automation.recipients.unsubscribed, 1);

    await Campaign.updateOne({ managedFor: "client" }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    const start = memoryOutbox.length;
    await runSchedulerTick();
    assert.deepEqual(outboxSince(start).map((m) => m.to), ["chris.client@example.org"]);
    const link = await sendLink("client", { email: "casey.client@example.org" });
    assert.equal(link.status, 409);
    assert.equal(link.data.code, "UNSUBSCRIBED");
    assert.equal((await sendLink("employee", { email: "casey.client@example.org" })).status, 201, "only that survey");
  });

  test("a bounced address (Resend webhook) is never emailed again", async () => {
    const res = await sendLink("employee", { email: "bounce.me@example.org" });
    const d = await LinkDelivery.findById(res.data.delivery.id).lean();
    const body = JSON.stringify({ type: "email.bounced", data: { email_id: d.providerMessageId } });
    const id = "msg_bounce_1";
    const ts = String(Math.floor(Date.now() / 1000));
    const secret = process.env.RESEND_WEBHOOK_SECRET;
    const sig = crypto.createHmac("sha256", Buffer.from(secret.slice(6), "base64")).update(`${id}.${ts}.${body}`).digest("base64");
    const hook = await t.api("POST", "/api/survey/webhooks/resend", { raw: body, headers: { "content-type": "application/json", "svix-id": id, "svix-timestamp": ts, "svix-signature": `v1,${sig}` } });
    assert.equal(hook.status, 200);
    assert.equal((await LinkDelivery.findById(d._id).lean()).deliveryStatus, "bounced");
    for (const type of ["employee", "client"]) {
      assert.equal((await sendLink(type, { email: "bounce.me@example.org" })).data.code, "UNSUBSCRIBED", type);
    }
    // A recipient added later with that address is suppressed too.
    await t.api("POST", "/api/survey/admin/recipients", { token: admin, body: { audience: "client", name: "Bounce Me", email: "bounce.me@example.org", tags: [] } });
    const added = (await t.api("GET", "/api/survey/admin/recipients?audience=client", { token: admin })).data.items.find((r) => r.email.startsWith("bou"));
    assert.ok(added.suppressed);
    assert.ok((await Recipient.findById(added.id).lean()).suppressedAt);
  });
});

describe("dashboard data and access control", () => {
  test("overview shows each survey's link, status, responses and schedule", async () => {
    const s = await overview();
    for (const type of ["client", "employee"]) {
      assert.equal(s[type].publicUrl, type === "employee" ? "https://employee.site.test/survey" : "https://site.test/survey");
      assert.ok(s[type].responses >= 1);
      assert.ok("automation" in s[type] && "lastIndividualSendAt" in s[type]);
    }
    const raw = JSON.stringify(await t.api("GET", "/api/survey/admin/management/client/history", { token: admin }));
    for (const full of ["casey.client@example.org", "chris.client@example.org", "pat.link@example.org"]) assert.ok(!raw.includes(full), full);
  });

  test("every management endpoint needs a signed-in Super Admin (and the CSRF token for changes)", async () => {
    for (const [method, path] of [
      ["GET", "/admin/management"],
      ["PUT", "/admin/management/client/active"],
      ["PUT", "/admin/management/client/automation"],
      ["POST", "/admin/management/client/send-link"],
      ["GET", "/admin/management/client/history"],
      ["GET", "/admin/management/deliveries/0123456789abcdef01234567/responses"],
    ]) {
      assert.equal((await t.api(method, `/api/survey${path}`, { body: method === "GET" ? undefined : {} })).status, 401, `${method} ${path}`);
    }
    const noCsrf = await t.api("PUT", "/api/survey/admin/management/client/active", { token: { ...admin, csrf: "" }, headers: { "X-CSRF-Token": "" }, body: { active: false } });
    assert.equal(noCsrf.data.code, "CSRF_REJECTED");
  });
});

describe("production log review fixes", () => {
  const PREVIEW = "https://6b1ae75c62e25799ebe1de24--dovehealthservices.netlify.app";

  test("CORS: this site's Netlify deploy previews may call the API; other sites may not", async () => {
    const allow = async (origin) => (await fetch(`${t.base}/api/survey/public/surveys/client`, { headers: { Origin: origin } })).headers.get("access-control-allow-origin");
    assert.equal(await allow(PREVIEW), PREVIEW);
    assert.equal(await allow("https://deploy-preview-7--dovehealthservices.netlify.app"), "https://deploy-preview-7--dovehealthservices.netlify.app");
    for (const bad of ["https://evil.netlify.app", "https://x--dovehealthservices-evil.netlify.app", "https://dovehealthservices--attacker.netlify.app", "https://evil.example"]) {
      assert.equal(await allow(bad), null, bad);
    }
  });

  test("a deploy preview can't sign in to or change the dashboard (production domain only)", async () => {
    const login = await t.api("POST", "/api/survey/auth/login", { headers: { Origin: PREVIEW }, body: { email: "x@y.z", password: "whatever-123456" } });
    assert.equal(login.status, 403);
    assert.equal(login.data.code, "ORIGIN_REJECTED");
    const change = await t.api("PUT", "/api/survey/admin/management/client/active", { token: admin, headers: { Origin: PREVIEW }, body: { active: true } });
    assert.equal(change.data.code, "ORIGIN_REJECTED");
  });

  test("audience preview: incomplete audiences are still rejected (400, with the reason); complete ones are counted", async () => {
    const preview = (audience) => t.api("POST", "/api/survey/admin/campaigns/preview-audience", { token: admin, body: { surveyType: "client", audience } });
    const noGroups = await preview({ mode: "tags", tags: [] });
    assert.equal(noGroups.status, 400);
    assert.equal(noGroups.data.errors["audience.tags"], "Choose at least one group.");
    const noPeople = await preview({ mode: "selected", recipientIds: [] });
    assert.equal(noPeople.status, 400);
    assert.equal(noPeople.data.errors["audience.recipientIds"], "Choose at least one recipient.");
    const all = await preview({ mode: "all" });
    assert.equal(all.status, 200);
    assert.equal(typeof all.data.count, "number");
  });

  test("creating a campaign sends nothing; in log mode a round is reported as NOT sent", async () => {
    const start = memoryOutbox.length;
    const created = await t.api("POST", "/api/survey/admin/campaigns", { token: admin, body: { name: "Log mode check", surveyType: "employee", audience: { mode: "all" }, recurring: false } });
    assert.equal(created.status, 201);
    assert.equal(created.data.campaign.status, "draft");
    const detail0 = await t.api("GET", `/api/survey/admin/campaigns/${created.data.campaign.id}`, { token: admin });
    assert.equal(detail0.data.runs.length, 0, "no round, no invitations");

    config.emailTransport = "log";
    try {
      const send = await t.api("POST", `/api/survey/admin/campaigns/${created.data.campaign.id}/send`, { token: admin, body: {} });
      assert.equal(send.status, 200, JSON.stringify(send.data));
      await new Promise((r) => setTimeout(r, 200));
      await runSchedulerTick();
      const detail = await t.api("GET", `/api/survey/admin/campaigns/${created.data.campaign.id}`, { token: admin });
      const run = detail.data.runs[0];
      assert.equal(run.stats.sent, 0, "nothing reported as sent");
      assert.ok(run.stats.notSent >= 1);
      const invs = await t.api("GET", `/api/survey/admin/campaigns/${created.data.campaign.id}/runs/${run.id}/invitations`, { token: admin });
      assert.ok(invs.data.items.every((i) => i.deliveryStatus === "not_sent"));
      const before = (await t.api("GET", "/api/survey/admin/overview", { token: admin })).data.invitations.sentLast15;
      const sentRecorded = await (await import("../models/index.js")).Invitation.countDocuments({ status: "sent", deliveryStatus: { $ne: "not_sent" } });
      assert.equal(before, sentRecorded, "overview counts only real sends");
    } finally {
      config.emailTransport = "memory";
    }
    assert.equal(memoryOutbox.length, start, "no email left the server");
  });
});
