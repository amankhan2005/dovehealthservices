// Appointment enquiries: the public "Book an Appointment" form's records, shown to the Super
// Admin only (masked in lists, audited when opened or when their status changes).
import { formProof, startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import Appointment from "../../models/appointment.models.js";
import { AuditLog } from "../models/index.js";
import { todayIn } from "../services/appointments.js";

// Preferred dates relative to today (the form refuses past dates).
const inDays = (n) => {
  const [y, m, d] = todayIn().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

let t;
let admin;
const book = (body) => t.api("POST", "/api/appointment", { body: { ...formProof("book"), ...body } });
const list = (qs = "") => t.api("GET", `/api/survey/admin/appointments${qs}`, { token: admin });

before(async () => {
  t = await startTestServer();
  admin = await t.signInAdmin();
  // Real submissions through the public form (no email is sent: RESEND_API_KEY is empty in tests).
  for (const [name, email, phone, service, date] of [
    ["Jordan Avery", "jordan.avery@example.org", "410-555-0101", "OMHC Services", inDays(30)],
    ["Morgan Lee", "morgan.lee@example.org", "410-555-0102", "PRP Program", inDays(35)],
    ["Riley Chen", "riley.chen@example.org", "443-555-0103", "Family Counseling", inDays(3)],
  ]) {
    const res = await book({ name, email, phone, service, date, message: `Hello from ${name}` });
    assert.equal(res.status, 201, JSON.stringify(res.data));
  }
  // A booking saved before statuses existed (no status field).
  await Appointment.collection.insertOne({ name: "Legacy Booker", email: "legacy.booker@example.org", phone: "4105550199", service: "Personal Counseling", date: "2026-11-02", message: "Old request", createdAt: new Date("2026-11-01T10:00:00Z"), updatedAt: new Date("2026-11-01T10:00:00Z") });
});
after(async () => t?.close());

describe("appointment enquiries are private", () => {
  test("there is no public way to read enquiries", async () => {
    assert.equal((await t.api("GET", "/api/appointment")).status, 404);
    const id = (await Appointment.findOne({}).lean())._id;
    assert.equal((await t.api("GET", `/api/appointment/${id}`)).status, 404);
  });

  test("the admin endpoints need a signed-in Super Admin, and the CSRF token for changes", async () => {
    const id = (await Appointment.findOne({}).lean())._id;
    for (const [method, path] of [["GET", "/admin/appointments"], ["GET", `/admin/appointments/${id}`], ["PATCH", `/admin/appointments/${id}/status`]]) {
      assert.equal((await t.api(method, `/api/survey${path}`, { body: method === "GET" ? undefined : { status: "contacted" } })).status, 401, `${method} ${path}`);
    }
    const noCsrf = await t.api("PATCH", `/api/survey/admin/appointments/${id}/status`, { token: { ...admin, csrf: "" }, headers: { "X-CSRF-Token": "" }, body: { status: "contacted" } });
    assert.equal(noCsrf.data.code, "CSRF_REJECTED");
  });
});

describe("listing, search and filters", () => {
  test("lists real submissions newest first, with masked contact details and status counts", async () => {
    const res = await list();
    assert.equal(res.status, 200);
    assert.equal(res.data.total, 4);
    assert.deepEqual(res.data.items.map((a) => a.name), ["Riley Chen", "Morgan Lee", "Jordan Avery", "Legacy Booker"]);
    const jordan = res.data.items.find((a) => a.name === "Jordan Avery");
    assert.equal(jordan.email, "jor***@example.org");
    assert.match(jordan.phone, /\*\*\*.*0101$/);
    assert.equal(jordan.service, "OMHC Services");
    assert.equal(jordan.preferredDate, inDays(30));
    assert.equal(jordan.status, "new");
    const raw = JSON.stringify(res.data);
    for (const full of ["jordan.avery@example.org", "410-555-0101", "Hello from"]) assert.ok(!raw.includes(full), `list leaked ${full}`);
    assert.equal(res.data.counts.new, 4, "the legacy record counts as new");
    assert.equal(res.data.counts.all, 4);
    assert.deepEqual(res.data.services, ["Family Counseling", "OMHC Services", "PRP Program", "Personal Counseling"]);
  });

  test("search covers name, email, phone and service; filters narrow by service, status and date", async () => {
    assert.deepEqual((await list("?q=morgan")).data.items.map((a) => a.name), ["Morgan Lee"]);
    assert.deepEqual((await list("?q=riley.chen@")).data.items.map((a) => a.name), ["Riley Chen"]);
    assert.deepEqual((await list("?q=555-0102")).data.items.map((a) => a.name), ["Morgan Lee"]);
    assert.deepEqual((await list("?service=PRP%20Program")).data.items.map((a) => a.name), ["Morgan Lee"]);
    assert.equal((await list("?status=new")).data.total, 4);
    assert.equal((await list("?status=scheduled")).data.total, 0);
    assert.deepEqual((await list("?to=2026-11-30")).data.items.map((a) => a.name), ["Legacy Booker"]);
    assert.equal((await list("?from=2099-01-01")).data.total, 0);
    assert.equal((await list("?q[$ne]=x")).status, 400, "operator injection refused");
    assert.equal((await list("?status=confirmed")).status, 400);
  });
});

describe("detail and status", () => {
  test("opening an enquiry shows full details and is audit-logged", async () => {
    const id = (await list("?q=jordan")).data.items[0].id;
    const res = await t.api("GET", `/api/survey/admin/appointments/${id}`, { token: admin });
    assert.equal(res.status, 200);
    assert.equal(res.data.appointment.email, "jordan.avery@example.org");
    assert.equal(res.data.appointment.phone, "410-555-0101");
    assert.equal(res.data.appointment.message, "Hello from Jordan Avery");
    assert.ok(await AuditLog.exists({ action: "appointment.viewed", targetId: id }));
    assert.equal((await t.api("GET", "/api/survey/admin/appointments/0123456789abcdef01234567", { token: admin })).status, 404);
    assert.equal((await t.api("GET", "/api/survey/admin/appointments/not-an-id", { token: admin })).status, 404);
  });

  test("status changes are saved, counted and audit-logged with before and after", async () => {
    const id = (await list("?q=morgan")).data.items[0].id;
    const res = await t.api("PATCH", `/api/survey/admin/appointments/${id}/status`, { token: admin, body: { status: "contacted" } });
    assert.equal(res.status, 200);
    assert.equal(res.data.appointment.status, "contacted");
    assert.ok(res.data.appointment.statusUpdatedAt);
    assert.ok(await AuditLog.exists({ action: "appointment.status_changed", targetId: id, "details.from": "new", "details.to": "contacted" }));
    const counts = (await list()).data.counts;
    assert.equal(counts.new, 3);
    assert.equal(counts.contacted, 1);
    assert.deepEqual((await list("?status=contacted")).data.items.map((a) => a.name), ["Morgan Lee"]);
    assert.equal((await t.api("PATCH", `/api/survey/admin/appointments/${id}/status`, { token: admin, body: { status: "confirmed" } })).status, 400);
    assert.equal((await t.api("PATCH", "/api/survey/admin/appointments/0123456789abcdef01234567/status", { token: admin, body: { status: "contacted" } })).status, 404);
  });

  test("a legacy record (no status) shows as new and can be updated", async () => {
    const id = (await list("?q=legacy")).data.items[0].id;
    assert.equal((await list("?q=legacy")).data.items[0].status, "new");
    const res = await t.api("PATCH", `/api/survey/admin/appointments/${id}/status`, { token: admin, body: { status: "cancelled" } });
    assert.equal(res.data.appointment.status, "cancelled");
    assert.ok(await AuditLog.exists({ action: "appointment.status_changed", targetId: id, "details.from": "new", "details.to": "cancelled" }));
  });

  test("the public booking form still works, and new bookings start as new", async () => {
    assert.equal((await book({ name: "Casey Park", email: "casey.park@example.org", phone: "410-555-0177", service: "PRP Program", date: inDays(60), message: "Afternoons please" })).status, 201);
    assert.equal((await book({ name: "No Phone" })).status, 400, "required fields still enforced");
    const doc = await Appointment.findOne({ email: "casey.park@example.org" }).lean();
    assert.equal(doc.status, "new");
  });
});
