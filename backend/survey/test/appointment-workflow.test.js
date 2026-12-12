// The complete appointment workflow: form → validation → database → confirmation email →
// dashboard → Trash → automatic permanent removal. Emails use the memory transport (never
// sent). Times are controlled by passing `now` to the service functions.
import { formProof, startTestServer } from "./helpers.js";
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Appointment, { TRASH_RETENTION_MS } from "../../models/appointment.models.js";
import { AuditLog } from "../models/index.js";
import { memoryOutbox, setTestSendHook, EmailError } from "../services/mailer.js";
import {
  confirmationEmail,
  purgeExpiredTrash,
  retryPendingConfirmations,
  runAppointmentMaintenance,
  todayIn,
  validateAppointment,
} from "../services/appointments.js";
import { importLegacyEnquiries } from "../scripts/import-enquiries.js";

let t;
let admin;
const DAY = 86_400_000;
const inDays = (n) => {
  const [y, m, d] = todayIn().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
let seq = 0;
const valid = (extra = {}) => {
  seq += 1;
  return { name: `Pat Example${String.fromCharCode(65 + (seq % 26))}`, email: `pat${seq}@example.org`, phone: `410-555-${String(1000 + seq).slice(-4)}`, service: "OMHC Services", date: inDays(10), time: "afternoon", message: "Looking for an intake appointment.", ...extra };
};
const book = (body, proof = formProof("book")) => t.api("POST", "/api/appointment", { body: { ...proof, ...body } });
const adminApi = (method, path, body) => t.api(method, `/api/survey/admin${path}`, { token: admin, body });
const idOf = async (email) => String((await Appointment.findOne({ email }).lean())._id);

before(async () => {
  t = await startTestServer();
  admin = await t.signInAdmin({ autoReauth: true });
});
after(async () => {
  setTestSendHook(null);
  await t?.close();
});
beforeEach(() => {
  memoryOutbox.length = 0;
  setTestSendHook(null);
});

describe("booking form: server-side validation", () => {
  test("an empty form is refused with a message for each required field; nothing saved or emailed", async () => {
    const before = await Appointment.countDocuments();
    const res = await book({});
    assert.equal(res.status, 400);
    assert.equal(res.data.code, "VALIDATION_FAILED");
    assert.deepEqual(Object.keys(res.data.errors).sort(), ["date", "email", "name", "phone", "service"]);
    assert.equal(await Appointment.countDocuments(), before);
    assert.equal(memoryOutbox.length, 0);
  });

  test("whitespace-only, null and non-string values count as empty", async () => {
    const res = await book({ name: "   ", email: "\t", phone: null, service: "  ", date: 20270101, message: "  " });
    assert.equal(res.status, 400);
    assert.match(res.data.errors.name, /full name/);
    assert.match(res.data.errors.email, /email address/);
    assert.match(res.data.errors.phone, /phone number/);
    assert.match(res.data.errors.service, /choose a service/);
    assert.match(res.data.errors.date, /preferred appointment date/);
  });

  test("each field's rules", async () => {
    const cases = [
      [{ email: "not-an-email" }, "email"],
      [{ email: "a@b" }, "email"],
      [{ email: "a..b@example.org" }, "email"],
      [{ phone: "12345" }, "phone"],
      [{ phone: "410-555-01x3" }, "phone"],
      [{ phone: "+1 410 555 0123 4567 8901" }, "phone"],
      [{ service: "" }, "service"],
      [{ service: "Select Service" }, "service"],
      [{ service: "Dentistry" }, "service"],
      [{ date: "" }, "date"],
      [{ date: inDays(-1) }, "date"],
      [{ date: "2026-02-30" }, "date"],
      [{ date: "12/25/2027" }, "date"],
      [{ date: inDays(400) }, "date"],
      [{ time: "midnight" }, "time"],
      [{ name: "J" }, "name"],
      [{ name: "<b>Jo</b>" }, "name"],
      [{ name: "x".repeat(101) }, "name"],
      [{ message: "y".repeat(2001) }, "message"],
    ];
    for (const [patch, field] of cases) {
      const res = await book(valid(patch));
      assert.equal(res.status, 400, JSON.stringify(patch));
      assert.deepEqual(Object.keys(res.data.errors), [field], JSON.stringify(patch));
    }
    assert.equal(memoryOutbox.length, 0, "no email for any refused request");
  });

  test("legitimate values are accepted: international phones, accents, today's date, no time preference", async () => {
    for (const patch of [{ phone: "+44 20 7946 0958" }, { phone: "(410) 555-0199" }, { phone: "4105550198" }, { name: "José Ñúñez-O'Hara" }, { date: inDays(0) }, { time: "" }]) {
      const res = await book(valid(patch));
      assert.equal(res.status, 201, `${JSON.stringify(patch)} → ${JSON.stringify(res.data)}`);
    }
  });

  test("text is trimmed and normalised before saving; email lower-cased", async () => {
    const body = valid({ name: "  Avery   Quinn  ", email: "  Avery.Quinn@Example.ORG ", message: "  Hello\r\nthere  " });
    assert.equal((await book(body)).status, 201);
    const a = await Appointment.findOne({ email: "avery.quinn@example.org" }).lean();
    assert.equal(a.name, "Avery Quinn");
    assert.equal(a.message, "Hello\nthere");
  });

  test("internal fields in the request are ignored: status, timestamps, Trash and email state", async () => {
    const body = valid({ status: "completed", createdAt: "2020-01-01T00:00:00Z", deletedAt: "2020-01-01T00:00:00Z", purgeAt: "2020-01-02T00:00:00Z", confirmationEmail: { status: "sent" }, source: "admin", _id: "0123456789abcdef01234567" });
    const startedAt = Date.now();
    assert.equal((await book(body)).status, 201);
    const a = await Appointment.findOne({ email: body.email }).lean();
    assert.equal(a.status, "new");
    assert.equal(a.deletedAt, null);
    assert.equal(a.purgeAt, null);
    assert.equal(a.source, "book_appointment");
    assert.notEqual(String(a._id), "0123456789abcdef01234567");
    assert.ok(a.createdAt.getTime() >= startedAt - 1000, "received time is the server's");
    assert.equal(a.confirmationEmail.status, "sent", "set by the real send, not the request");
    assert.equal(memoryOutbox.filter((m) => m.to === body.email).length, 1);
  });

  test("validateAppointment checks 'not in the past' in the configured time zone", () => {
    // 2026-12-14 03:00 UTC is still 13 December in New York.
    const now = new Date("2026-12-14T03:00:00Z");
    assert.equal(validateAppointment(valid({ date: "2026-12-13" }), { now }).errors.date, undefined);
    assert.match(validateAppointment(valid({ date: "2026-12-12" }), { now }).errors.date, /past/);
  });
});

describe("saving and duplicate protection", () => {
  test("a valid request is saved, then reported as received (201) with a reference", async () => {
    const body = valid();
    const res = await book(body);
    assert.equal(res.status, 201);
    assert.equal(res.data.ok, true);
    assert.equal(res.data.duplicate, false);
    assert.match(res.data.reference, /^DH-[0-9A-F]{6}$/);
    assert.match(res.data.message, /received/);
    assert.ok(!/confirmed/i.test(res.data.message), "never claims the appointment is confirmed");
    const a = await Appointment.findOne({ email: body.email }).lean();
    assert.equal(a.service, body.service);
    assert.equal(a.date, body.date, "preferred date stored as the calendar date the customer chose");
    assert.equal(a.time, "afternoon");
  });

  test("the same idempotency key (repeated clicks, a retry) saves and emails once", async () => {
    const body = valid({ idempotencyKey: "form-7d0c5c2e-77aa-4f7e-9d2b-31b1d1c0a001" });
    const results = await Promise.all([book(body), book(body), book(body)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 201]);
    assert.equal(new Set(results.map((r) => r.data.reference)).size, 1);
    assert.equal(await Appointment.countDocuments({ email: body.email }), 1);
    assert.equal(memoryOutbox.filter((m) => m.to === body.email).length, 1, "one confirmation email");
  });

  test("an identical request without a key within 10 minutes is treated as the same request", async () => {
    const body = valid();
    assert.equal((await book(body)).status, 201);
    const again = await book(body);
    assert.equal(again.status, 200);
    assert.equal(again.data.duplicate, true);
    assert.equal(await Appointment.countDocuments({ email: body.email }), 1);
    // A genuinely different request (another service) is saved.
    assert.equal((await book({ ...body, service: "PRP Program" })).status, 201);
  });
});

describe("customer confirmation email", () => {
  test("goes to the customer after saving, with name, service, date, time and contact details; status 'sent'", async () => {
    const body = valid({ name: "Jordan Whitfield", service: "Family Counseling", date: inDays(14), time: "morning" });
    const res = await book(body);
    assert.equal(res.data.confirmationEmail, "sent");
    const mail = memoryOutbox.find((m) => m.to === body.email);
    assert.ok(mail);
    assert.match(mail.subject, /received your appointment request/);
    for (const s of ["Dear Jordan Whitfield", "Family Counseling", "Morning", "+1 (410) 988-2335", "careteam@dovehealthservices.com", "https://dovehealthservices.com/", "not yet a confirmed appointment", res.data.reference]) {
      assert.ok(mail.html.includes(s), `html has ${s}`);
      assert.ok(mail.text.includes(s), `text has ${s}`);
    }
    const [y, m, d] = body.date.split("-").map(Number);
    const pretty = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
    assert.ok(mail.html.includes(pretty), "requested date shown as that calendar date");
    assert.equal(mail.replyTo, "careteam@dovehealthservices.com");
    const a = await Appointment.findOne({ email: body.email }).lean();
    assert.equal(a.confirmationEmail.status, "sent");
    assert.equal(a.confirmationEmail.attempts, 1);
    assert.ok(a.confirmationEmail.sentAt);
  });

  test("a failed email keeps the enquiry; the failure is recorded; a retry sends it without a new enquiry", async () => {
    setTestSendHook(async ({ to }) => {
      if (to.startsWith("fail-")) throw new EmailError("provider_down: try later");
    });
    const body = valid({ email: "fail-once@example.org" });
    const res = await book(body);
    assert.equal(res.status, 201, "the customer is told it was received — it was saved");
    assert.equal(res.data.confirmationEmail, "failed");
    const id = await idOf(body.email);
    let detail = (await adminApi("GET", `/appointments/${id}`)).data.appointment;
    assert.equal(detail.confirmationEmail.status, "failed");
    assert.match(detail.confirmationEmail.error, /provider_down/);
    assert.equal((await adminApi("GET", `/appointments?q=fail-once`)).data.items[0].confirmationEmail.status, "failed");

    setTestSendHook(null);
    const retry = await adminApi("POST", `/appointments/${id}/confirmation-email`, {});
    assert.equal(retry.status, 200, JSON.stringify(retry.data));
    assert.equal(retry.data.confirmationEmail.status, "sent");
    assert.equal(retry.data.confirmationEmail.attempts, 2);
    assert.equal(await Appointment.countDocuments({ email: body.email }), 1, "no duplicate enquiry");
    assert.ok(await AuditLog.exists({ action: "appointment.email_retried", targetId: id }));
    // Already sent: refused, nothing re-sent.
    const outboxBefore = memoryOutbox.length;
    assert.equal((await adminApi("POST", `/appointments/${id}/confirmation-email`, {})).status, 409);
    assert.equal(memoryOutbox.length, outboxBefore);
    detail = (await adminApi("GET", `/appointments/${id}`)).data.appointment;
    assert.equal(detail.confirmationEmail.error, "");
  });

  test("concurrent retries send at most one email", async () => {
    setTestSendHook(async () => {
      throw new EmailError("down");
    });
    const body = valid({ email: "race@example.org" });
    await book(body);
    setTestSendHook(async () => new Promise((r) => setTimeout(r, 150)));
    const id = await idOf(body.email);
    memoryOutbox.length = 0;
    const res = await Promise.all([1, 2, 3].map(() => adminApi("POST", `/appointments/${id}/confirmation-email`, {})));
    assert.equal(res.filter((r) => r.status === 200).length, 1);
    assert.equal(memoryOutbox.filter((m) => m.to === body.email).length, 1);
  });

  test("an email left pending (e.g. the server restarted before sending) is sent by the maintenance run", async () => {
    const doc = await Appointment.create({ ...valid({ email: "pending@example.org" }), source: "book_appointment", confirmationEmail: { status: "pending", attempts: 0 } });
    assert.equal(await retryPendingConfirmations(new Date(Date.now() + 60_000)), 0, "not before 2 minutes");
    assert.equal(await retryPendingConfirmations(new Date(Date.now() + 3 * 60_000)), 1);
    const a = await Appointment.findById(doc._id).lean();
    assert.equal(a.confirmationEmail.status, "sent");
    assert.equal(memoryOutbox.filter((m) => m.to === "pending@example.org").length, 1);
  });

  test("hostile message text is escaped in the confirmation email", () => {
    const { html } = confirmationEmail({ _id: new mongoose.Types.ObjectId(), name: "Lee Park", service: "PRP Program", date: inDays(5), time: "", message: '<img src=x onerror="alert(1)">' });
    assert.ok(!html.includes("<img src=x"));
    assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"));
    assert.ok(html.includes("No preference"));
  });
});

describe("dashboard: received date vs requested appointment date", () => {
  test("submittedAt is the server's receipt time; preferredDate/Time are separate; newest first", async () => {
    // An enquiry received on 11 December 2026 asking for 23 December 2026.
    const received = new Date("2026-12-11T15:42:00Z");
    await Appointment.collection.insertOne({ name: "Dana Reyes", email: "dana.reyes@example.org", phone: "4105550111", service: "OMHC Services", date: "2026-12-23", message: "", status: "new", createdAt: received, updatedAt: received });
    const res = await adminApi("GET", "/appointments?q=dana.reyes");
    const item = res.data.items[0];
    assert.equal(new Date(item.submittedAt).toISOString(), received.toISOString());
    assert.equal(item.preferredDate, "2026-12-23");
    assert.equal(item.submittedAtFromId, false);
    assert.equal(res.data.timeZone, "America/New_York");
    assert.equal(item.confirmationEmail.status, "not_tracked", "older records: email outcome wasn't recorded");
    // Filters by received date use the dashboard's time zone (New York), not UTC.
    assert.equal((await adminApi("GET", "/appointments?q=dana.reyes&from=2026-12-11&to=2026-12-11")).data.total, 1);
    assert.equal((await adminApi("GET", "/appointments?q=dana.reyes&from=2026-12-12")).data.total, 0);
    assert.equal((await adminApi("GET", "/appointments?q=dana.reyes&to=2026-12-10")).data.total, 0);
    const all = (await adminApi("GET", "/appointments")).data.items.map((a) => new Date(a.submittedAt).getTime());
    assert.deepEqual(all, [...all].sort((a, b) => b - a), "newest first");
  });

  test("a record without createdAt shows the creation time stored in its id, flagged", async () => {
    const _id = new mongoose.Types.ObjectId(Math.floor(new Date("2026-10-05T12:00:00Z").getTime() / 1000));
    await Appointment.collection.insertOne({ _id, name: "Old Record", email: "old.record@example.org", phone: "4105550112", date: "" });
    const item = (await adminApi("GET", "/appointments?q=old.record")).data.items[0];
    assert.equal(new Date(item.submittedAt).toISOString(), "2026-10-05T12:00:00.000Z");
    assert.equal(item.submittedAtFromId, true);
    assert.equal(item.preferredDate, "");
  });
});

describe("Trash: delete, restore, permanent deletion", () => {
  test("delete moves to Trash: gone from the active list and counts, shown in Trash with its original data", async () => {
    const body = valid({ email: "trash.me@example.org" });
    await book(body);
    const id = await idOf(body.email);
    const original = await Appointment.findById(id).lean();
    const allBefore = (await adminApi("GET", "/appointments")).data.counts.all;

    const del = await adminApi("DELETE", `/appointments/${id}`);
    assert.equal(del.status, 200);
    const a = await Appointment.findById(id).lean();
    assert.ok(a, "soft delete: still in the database");
    assert.equal(a.purgeAt.getTime() - a.deletedAt.getTime(), TRASH_RETENTION_MS);
    assert.equal(a.createdAt.toISOString(), original.createdAt.toISOString(), "received time untouched");
    assert.ok(await AuditLog.exists({ action: "appointment.deleted", targetId: id }));

    const active = (await adminApi("GET", "/appointments?q=trash.me")).data;
    assert.equal(active.total, 0);
    assert.equal(active.counts.all, allBefore - 1, "active counts exclude Trash");
    assert.equal((await adminApi("GET", "/appointments?status=new&q=trash.me")).data.total, 0);
    const trash = (await adminApi("GET", "/appointments?view=trash&q=trash.me")).data;
    assert.equal(trash.total, 1);
    assert.equal(trash.items[0].name, body.name);
    assert.equal(new Date(trash.items[0].submittedAt).toISOString(), original.createdAt.toISOString());
    assert.ok(trash.items[0].deletedAt && trash.items[0].purgeAt);
    assert.ok(trash.counts.trash >= 1);

    assert.equal((await adminApi("DELETE", `/appointments/${id}`)).status, 409, "already in Trash");
    assert.equal((await adminApi("PATCH", `/appointments/${id}/status`, { status: "contacted" })).status, 409, "no status changes in Trash");
    assert.equal((await adminApi("POST", `/appointments/${id}/confirmation-email`, {})).status, 409);
  });

  test("restore brings it back unchanged; deleting again restarts the 7 days", async () => {
    const id = await idOf("trash.me@example.org");
    const firstDeletion = await Appointment.findById(id).lean();
    const res = await adminApi("POST", `/appointments/${id}/restore`, {});
    assert.equal(res.status, 200);
    const a = await Appointment.findById(id).lean();
    assert.equal(a.deletedAt, null);
    assert.equal(a.purgeAt, null);
    assert.equal(a.createdAt.toISOString(), firstDeletion.createdAt.toISOString());
    assert.equal(a.name, firstDeletion.name);
    assert.equal(a.message, firstDeletion.message);
    assert.equal((await adminApi("GET", "/appointments?q=trash.me")).data.total, 1);
    assert.ok(await AuditLog.exists({ action: "appointment.restored", targetId: id }));
    assert.equal((await adminApi("POST", `/appointments/${id}/restore`, {})).status, 409);

    // The earlier deletion's expiry can't remove it any more.
    assert.equal(await purgeExpiredTrash(new Date(firstDeletion.purgeAt.getTime() + 1000)), 0);
    assert.ok(await Appointment.exists({ _id: id }));

    await new Promise((r) => setTimeout(r, 20));
    await adminApi("DELETE", `/appointments/${id}`);
    const again = await Appointment.findById(id).lean();
    assert.ok(again.deletedAt > firstDeletion.deletedAt);
    assert.equal(again.purgeAt.getTime(), again.deletedAt.getTime() + TRASH_RETENTION_MS, "new 7-day period from the new deletion");
  });

  test("permanent deletion needs the password again, works only from Trash, and is audited", async () => {
    const body = valid({ email: "perm@example.org" });
    await book(body);
    const id = await idOf(body.email);
    assert.equal((await adminApi("DELETE", `/appointments/${id}/permanent`)).status, 409, "not in Trash yet");
    await adminApi("DELETE", `/appointments/${id}`);
    const noStepUp = await t.api("DELETE", `/api/survey/admin/appointments/${id}/permanent`, { token: { ...admin, reauthPassword: null } });
    assert.equal(noStepUp.status, 403);
    assert.equal(noStepUp.data.code, "REAUTH_REQUIRED");
    assert.ok(await Appointment.exists({ _id: id }));
    const res = await adminApi("DELETE", `/appointments/${id}/permanent`);
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(await Appointment.exists({ _id: id }), null);
    assert.ok(await AuditLog.exists({ action: "appointment.purged", targetId: id }));
    assert.equal((await adminApi("POST", `/appointments/${id}/restore`, {})).status, 404);
  });

  test("Trash actions need a signed-in Super Admin with CSRF; the public can't reach them", async () => {
    const id = await idOf("trash.me@example.org");
    for (const [method, path] of [["DELETE", `/appointments/${id}`], ["POST", `/appointments/${id}/restore`], ["DELETE", `/appointments/${id}/permanent`], ["POST", `/appointments/${id}/confirmation-email`], ["GET", "/appointments?view=trash"]]) {
      assert.equal((await t.api(method, `/api/survey/admin${path}`, { body: method === "GET" ? undefined : {} })).status, 401, `${method} ${path}`);
    }
    const noCsrf = await t.api("POST", `/api/survey/admin/appointments/${id}/restore`, { token: { ...admin, csrf: "" }, headers: { "X-CSRF-Token": "" }, body: {} });
    assert.equal(noCsrf.data.code, "CSRF_REJECTED");
    for (const [method, path] of [["DELETE", `/api/appointment/${id}`], ["GET", "/api/appointment"], ["POST", `/api/appointment/${id}/restore`]]) {
      assert.equal((await t.api(method, path, { body: method === "GET" ? undefined : {} })).status, 404, `${method} ${path}`);
    }
  });
});

describe("automatic permanent removal after 7 days", () => {
  async function trashed(email, deletedAt) {
    const doc = await Appointment.create({ ...valid({ email }), source: "book_appointment", confirmationEmail: { status: "sent", attempts: 1 }, deletedAt, purgeAt: new Date(deletedAt.getTime() + TRASH_RETENTION_MS) });
    return doc._id;
  }

  test("nothing is removed before 7 full days; removed once they're over; active enquiries untouched", async () => {
    const deletedAt = new Date("2026-12-01T10:00:00Z");
    const id = await trashed("expire@example.org", deletedAt);
    const activeBefore = await Appointment.countDocuments({ deletedAt: null });
    assert.equal(await purgeExpiredTrash(new Date(deletedAt.getTime() + TRASH_RETENTION_MS - 1000)), 0, "1 second early: kept");
    assert.ok(await Appointment.exists({ _id: id }));
    const removed = await purgeExpiredTrash(new Date(deletedAt.getTime() + TRASH_RETENTION_MS));
    assert.ok(removed >= 1);
    assert.equal(await Appointment.exists({ _id: id }), null);
    assert.equal(await Appointment.countDocuments({ deletedAt: null }), activeBefore, "active enquiries untouched");
    assert.ok(await AuditLog.exists({ action: "appointment.trash_purged" }));
  });

  test("expired Trash is hidden from the dashboard immediately, even before the cleanup runs", async () => {
    const id = await trashed("hidden@example.org", new Date(Date.now() - 8 * DAY));
    assert.equal((await adminApi("GET", "/appointments?view=trash&q=hidden@")).data.total, 0);
    assert.equal((await adminApi("GET", `/appointments/${id}`)).status, 404);
    assert.equal((await adminApi("GET", "/appointments?q=hidden@")).data.total, 0, "not active either");
  });

  test("after a restart, the start-up run removes what expired while the server was down", async () => {
    const id = await trashed("downtime@example.org", new Date(Date.now() - 7 * DAY - 60_000));
    const keep = await trashed("recent@example.org", new Date(Date.now() - 6 * DAY));
    // A fresh server (new process) runs maintenance at start-up; state lives only in MongoDB.
    const result = await runAppointmentMaintenance();
    assert.ok(result.purged >= 1);
    assert.equal(await Appointment.exists({ _id: id }), null);
    assert.ok(await Appointment.exists({ _id: keep }), "6 days in Trash: kept");
  });

  test("MongoDB's TTL index on purgeAt exists (removal also happens without the server)", async () => {
    const indexes = await Appointment.collection.indexes();
    const ttl = indexes.find((i) => i.key.purgeAt === 1);
    assert.ok(ttl, "purgeAt index");
    assert.equal(ttl.expireAfterSeconds, 0);
  });
});

describe("home page enquiry form and older records", () => {
  test("home page requests are saved with the other enquiries and appear in the dashboard", async () => {
    const res = await t.api("POST", "/api/enquiry", { body: { ...formProof("enquiry"), name: "Kim Lopez", email: "kim.lopez@example.org", phone: "410-555-0144", message: "Can someone call me back?" } });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    const item = (await adminApi("GET", "/appointments?q=kim.lopez")).data.items[0];
    assert.equal(item.source, "website_enquiry");
    assert.equal(item.confirmationEmail.status, "sent");
    assert.equal((await t.api("POST", "/api/enquiry", { body: { name: "Kim Lopez", email: "kim.lopez@example.org", phone: "410-555-0144", message: "" } })).status, 400, "message required on that form");
  });

  test("old `enquiries` records can be copied in once, keeping their received time; the originals are untouched", async () => {
    const db = mongoose.connection.db;
    const oldAt = new Date("2026-11-20T14:05:00Z");
    await db.collection("enquiries").insertMany([
      { name: "Legacy One", email: "legacy.one@example.org", phone: "4105550201", message: "First", createdAt: oldAt },
      { _id: new mongoose.Types.ObjectId(Math.floor(new Date("2026-11-02T09:00:00Z").getTime() / 1000)), name: "Legacy Two", email: "legacy.two@example.org", phone: "4105550202", message: "No createdAt" },
    ]);
    const dry = await importLegacyEnquiries();
    assert.equal(dry.copied, 2);
    assert.equal(await Appointment.countDocuments({ legacyEnquiryId: { $exists: true } }), 0, "dry run changes nothing");
    const applied = await importLegacyEnquiries({ apply: true });
    assert.equal(applied.copied, 2);
    assert.equal((await importLegacyEnquiries({ apply: true })).copied, 0, "repeatable: nothing copied twice");
    const one = (await adminApi("GET", "/appointments?q=legacy.one")).data.items[0];
    assert.equal(new Date(one.submittedAt).toISOString(), oldAt.toISOString());
    assert.equal(one.confirmationEmail.status, "not_tracked");
    const two = (await adminApi("GET", "/appointments?q=legacy.two")).data.items[0];
    assert.equal(new Date(two.submittedAt).toISOString(), "2026-11-02T09:00:00.000Z");
    assert.equal(await db.collection("enquiries").countDocuments(), 2, "originals kept");
    assert.equal(memoryOutbox.length, 0, "no emails");
  });
});
