// `npm run survey:tick` (survey/scripts/tick.js) run as real, separate
// processes — the way a cron job runs it — against the test database.
// The web server's own scheduler is disabled in tests, so every send here
// comes from the cron processes.
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { AdminUser, Campaign, CampaignRun, Invitation, SchedulerStatus } from "../models/index.js";

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let t;
let token;

function runTick(extraEnv = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["survey/scripts/tick.js"], {
      cwd: backendDir,
      env: {
        ...process.env,
        MONGO_URI: t.mongoUri,
        SURVEY_EMAIL_TRANSPORT: "log",
        // Never load the developer's real backend/.env in tests.
        DOTENV_CONFIG_PATH: path.join(backendDir, ".env.does-not-exist"),
        ...extraEnv,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => resolve({ code, out }));
  });
}

const api = (method, p, body) => t.api(method, `/api/survey${p}`, { token, body });

before(async () => {
  t = await startTestServer();
  await AdminUser.create({ name: "Ops", email: "ops@cron.test", role: "super_admin", passwordHash: await bcrypt.hash("Cron-passphrase-2026", 4) });
  token = (await t.api("POST", "/api/survey/auth/login", { body: { email: "ops@cron.test", password: "Cron-passphrase-2026" } })).data.token;
  for (let i = 0; i < 5; i += 1) {
    await api("POST", "/admin/recipients", { audience: "employee", name: `Staff ${"ABCDE"[i]}`, email: `staff${i}@cron.test`, tags: [] });
  }
});
after(async () => t?.close());

describe("survey:tick as a cron job", () => {
  let id;

  test("four overlapping cron runs send each invitation exactly once", async () => {
    const res = await api("POST", "/admin/campaigns", { name: "Cron", surveyType: "employee", audience: { mode: "all" }, recurring: true, intervalDays: 15 });
    id = res.data.campaign.id;
    await api("POST", `/admin/campaigns/${id}/activate`, {});

    const results = await Promise.all([runTick(), runTick(), runTick(), runTick()]);
    for (const r of results) assert.equal(r.code, 0, r.out);
    assert.equal(await CampaignRun.countDocuments({ campaign: id }), 1);
    assert.equal(await Invitation.countDocuments({ campaign: id }), 5);
    assert.equal(await Invitation.countDocuments({ campaign: id, status: "sent" }), 5);
    const c = await Campaign.findById(id).lean();
    assert.equal(c.currentCycle, 1);
    assert.ok(Math.abs((c.nextRunAt - c.lastRunAt) / 86_400_000 - 15) < 0.01);
  });

  test("each run is recorded (scheduler heartbeat) and visible to admins", async () => {
    const status = await SchedulerStatus.findById("cron").lean();
    assert.ok(status.ticks >= 4);
    assert.equal(status.sent, 5);
    assert.ok(status.lastSuccessAt > new Date(Date.now() - 60_000));
    const sys = await api("GET", "/admin/system");
    assert.equal(sys.data.scheduler.stale, false);
    assert.ok(sys.data.scheduler.sources.some((s) => s.source === "cron"));
  });

  test("a later run before the next cycle does nothing", async () => {
    const r = await runTick();
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /campaigns=0 sent=0/);
    assert.equal(await Invitation.countDocuments({ campaign: id }), 5);
  });

  test("missed cycles (40 days without cron) produce one new round, not a backlog", async () => {
    await Campaign.updateOne({ _id: id }, { $set: { nextRunAt: new Date(Date.now() - 40 * 86_400_000) } });
    const results = await Promise.all([runTick(), runTick()]);
    for (const r of results) assert.equal(r.code, 0, r.out);
    assert.equal(await CampaignRun.countDocuments({ campaign: id }), 2);
    assert.equal(await Invitation.countDocuments({ campaign: id, cycle: 2 }), 5);
    const c = await Campaign.findById(id).lean();
    assert.equal(c.currentCycle, 2);
    assert.ok(c.nextRunAt > new Date());
  });

  test("invitations waiting for a retry are sent by the next run", async () => {
    const inv = await Invitation.findOne({ campaign: id, cycle: 2 });
    await Invitation.updateOne({ _id: inv._id }, { $set: { status: "queued", attempts: 1, lastError: "rate_limit_exceeded", nextAttemptAt: new Date(Date.now() - 1000) } });
    const r = await runTick();
    assert.equal(r.code, 0, r.out);
    const after = await Invitation.findById(inv._id).lean();
    assert.equal(after.status, "sent");
    assert.equal(after.attempts, 2);
    assert.equal(after.lastError, "");
  });

  test("a paused campaign is skipped by cron and continues after resume", async () => {
    await api("POST", `/admin/campaigns/${id}/pause`);
    await Campaign.updateOne({ _id: id }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    assert.equal((await runTick()).code, 0);
    assert.equal(await CampaignRun.countDocuments({ campaign: id }), 2);

    await api("POST", `/admin/campaigns/${id}/resume`);
    assert.equal((await runTick()).code, 0);
    assert.equal(await CampaignRun.countDocuments({ campaign: id }), 3);
    assert.equal(await Invitation.countDocuments({ campaign: id, cycle: 3, status: "sent" }), 5);
  });

  test("failures exit non-zero without printing credentials", async () => {
    const bad = await runTick({ MONGO_URI: "mongodb://dove-user:SuperSecretPw1@[invalid-host" });
    assert.equal(bad.code, 1);
    assert.ok(!bad.out.includes("SuperSecretPw1"), bad.out);
    const unconfigured = await runTick({ SURVEY_JWT_SECRET: "" });
    assert.equal(unconfigured.code, 1);
  });
});
