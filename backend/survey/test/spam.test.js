// Spam protection and the Spam section: server-side checks on new submissions (honeypot,
// signed form token + security question, fill time, replay, repeated/automated patterns),
// classification (never discarding anything), emails, admin actions, Trash interplay and the
// classification of the old imported enquiries. Emails use the memory transport (never sent).
import { formProof, startTestServer } from "./helpers.js";
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Appointment, { TRASH_RETENTION_MS } from "../../models/appointment.models.js";
import { AuditLog } from "../models/index.js";
import { memoryOutbox, setTestSendHook } from "../services/mailer.js";
import { purgeExpiredTrash, runAppointmentMaintenance, todayIn } from "../services/appointments.js";
import { checkFormToken, classify, classifyHistorical, issueFormToken, looksLikeGibberish, SIGNALS, SPAM_SCORE } from "../services/spamGuard.js";
import { classifyExistingBookings, importLegacyEnquiries } from "../scripts/import-enquiries.js";

let t;
let admin;
let ipSeq = 0;
const nextIp = () => `203.0.113.${(ipSeq += 1) % 250}`;
const inDays = (n) => {
  const [y, m, d] = todayIn().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
let seq = 0;
const person = (extra = {}) => {
  seq += 1;
  return { name: `Jordan Rivers ${String.fromCharCode(65 + (seq % 26))}`, email: `jordan${seq}@example.org`, phone: `410-555-${String(2000 + seq).slice(-4)}`, service: "Family Counseling", date: inDays(7), message: "We'd like a family session.", ...extra };
};
// A visitor using the website form: valid token fetched a minute ago, right answer, own IP.
const post = (path, body, { ip = nextIp() } = {}) => t.api("POST", path, { body, headers: { "X-Forwarded-For": ip } });
const book = (body, opts) => post("/api/appointment", { ...formProof("book"), ...body }, opts);
const direct = (body, opts) => post("/api/appointment", body, opts); // bypasses the frontend
const adminApi = (method, path, body) => t.api(method, `/api/survey/admin${path}`, { token: admin, body });
const doc = (email) => Appointment.findOne({ email }).lean();
const customerEmails = (to) => memoryOutbox.filter((m) => m.to === to);
const teamEmails = () => memoryOutbox.filter((m) => m.to === process.env.ADMIN_EMAIL);
const GIBBERISH = "xKqWmPzrTbYvLa";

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
});

describe("classification rules", () => {
  test("no single signal can put an enquiry in Spam", () => {
    for (const [code, def] of Object.entries(SIGNALS)) {
      assert.ok(def.weight < SPAM_SCORE, `${code} alone must stay below the spam score`);
      assert.notEqual(classify([{ code }]).status, "spam");
    }
    assert.equal(classify([]).status, "ok");
    assert.equal(classify([{ code: "token_missing" }]).status, "ok", "a direct call / outdated page alone is fine");
    assert.equal(classify([{ code: "honeypot" }]).status, "review");
    assert.equal(classify([{ code: "honeypot" }, { code: "token_missing" }]).status, "spam");
    assert.equal(classify([{ code: "gibberish" }, { code: "pattern_burst" }]).status, "spam");
    assert.equal(classify([{ code: "honeypot" }, { code: "honeypot" }]).score, 3, "a signal counts once");
    const c = classify([{ code: "too_fast", detail: "0.4 s after the form loaded" }]);
    assert.match(c.reasons[0].label, /faster than a person.*0\.4 s/);
  });

  test("random-character messages are recognised; ordinary words and names are not", () => {
    for (const s of ["xKqWmPzrTbYv", "aBcDeFgHiJkLmNoP", "QwErTyUiOp"]) assert.ok(looksLikeGibberish(s), s);
    for (const s of ["Hello", "Appointment", "iPhone", "McDonald", "OK", "Please call me back", "JoAnn", "", "I need help ASAP", "PTSD", "abcdefghijk"]) assert.ok(!looksLikeGibberish(s), s);
  });

  test("form tokens: signature, form, age, fill time and the security answer are checked on the server", () => {
    const now = new Date();
    const { token, challenge } = issueFormToken({ form: "book", now: new Date(now - 60_000) });
    const answer = challenge.op === "+" ? challenge.a + challenge.b : challenge.a - challenge.b;
    assert.deepEqual(checkFormToken(token, String(answer), { form: "book", now }).signals, []);
    assert.ok(checkFormToken(token, String(answer), { now }).nonce);
    const codes = (...a) => checkFormToken(...a).signals.map((s) => s.code);
    assert.deepEqual(codes(undefined, "3", { now }), ["token_missing"]);
    assert.deepEqual(codes(token, String(answer + 1), { now }), ["challenge_failed"]);
    assert.deepEqual(codes(token, "", { now }), ["challenge_failed"]);
    assert.deepEqual(codes(token, String(answer), { form: "enquiry", now }), ["token_invalid"], "issued for the other form");
    const [payload, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(payload, "base64url")), a: 1, b: 1, o: "+" })).toString("base64url");
    assert.deepEqual(codes(`${forged}.${sig}`, "2", { now }), ["token_invalid"], "edited payload");
    assert.deepEqual(codes("garbage", "1", { now }), ["token_invalid"]);
    const fresh = issueFormToken({ now: new Date(now - 800) });
    const fa = fresh.challenge.op === "+" ? fresh.challenge.a + fresh.challenge.b : fresh.challenge.a - fresh.challenge.b;
    assert.deepEqual(codes(fresh.token, String(fa), { now }), ["too_fast"]);
    const old = issueFormToken({ now: new Date(now - 13 * 3600_000) });
    const oa = old.challenge.op === "+" ? old.challenge.a + old.challenge.b : old.challenge.a - old.challenge.b;
    assert.deepEqual(codes(old.token, String(oa), { now }), ["token_expired"]);
  });

  test("GET /api/appointment/form-token returns a question and a token, never cached", async () => {
    const res = await t.api("GET", "/api/appointment/form-token?form=enquiry");
    assert.equal(res.status, 200);
    assert.match(res.headers.get("cache-control"), /no-store/);
    assert.ok(res.data.token && Number.isInteger(res.data.challenge.a) && ["+", "-"].includes(res.data.challenge.op));
    assert.equal(res.data.challenge.answer, undefined, "the answer isn't sent");
    assert.equal(checkFormToken(res.data.token, "x", { form: "enquiry", now: new Date(Date.now() + 5000) }).signals[0].code, "challenge_failed");
  });
});

describe("new submissions", () => {
  test("a normal booking from the website form is Active and gets its confirmation email", async () => {
    const p = person();
    const res = await book(p);
    assert.equal(res.status, 201);
    const a = await doc(p.email);
    assert.equal(a.spam.status, "ok");
    assert.equal(a.spam.source, "auto");
    assert.equal(a.confirmationEmail.status, "sent");
    assert.equal(customerEmails(p.email).length, 1);
    assert.equal(teamEmails().length, 1);
    assert.equal(res.data.confirmationEmail, "sent");
  });

  test("direct API call without the form token, otherwise normal: still Active and emailed (not blocked)", async () => {
    const p = person();
    const res = await direct(p);
    assert.equal(res.status, 201);
    const a = await doc(p.email);
    assert.equal(a.spam.status, "ok");
    assert.deepEqual(a.spam.reasons.map((r) => r.code), ["token_missing"]);
    assert.equal(customerEmails(p.email).length, 1);
  });

  test("direct API calls are still fully validated: invalid → 400, nothing saved", async () => {
    const before = await Appointment.countDocuments();
    const res = await direct({ name: "x", email: "bad", phone: "1", website: "spam.example" });
    assert.equal(res.status, 400);
    assert.equal(await Appointment.countDocuments(), before);
  });

  test("honeypot filled (website form otherwise normal): saved, Needs review, no customer email, team told to review", async () => {
    const p = person();
    const res = await book({ ...p, website: "http://spam.example" });
    assert.equal(res.status, 201, "answered like any other request");
    assert.equal(res.data.confirmationEmail, null);
    const a = await doc(p.email);
    assert.equal(a.spam.status, "review");
    assert.equal(a.confirmationEmail.status, "held");
    assert.equal(customerEmails(p.email).length, 0);
    assert.match(teamEmails()[0].subject, /^\[Needs review\]/);
    const list = await adminApi("GET", "/appointments?flag=review");
    assert.ok(list.data.items.some((i) => i.id === String(a._id) && i.spam.status === "review"));
  });

  test("honeypot + direct API call: Spam, nothing emailed to anyone, kept for the admins", async () => {
    const p = person();
    const res = await direct({ ...p, website: "seo-offer" });
    assert.equal(res.status, 201);
    const a = await doc(p.email);
    assert.equal(a.spam.status, "spam");
    assert.deepEqual(a.spam.reasons.map((r) => r.code).sort(), ["honeypot", "token_missing"]);
    assert.equal(a.confirmationEmail.status, "held");
    assert.equal(memoryOutbox.length, 0);
    const active = await adminApi("GET", `/appointments?q=${encodeURIComponent(p.email)}`);
    assert.equal(active.data.items.length, 0, "not in Active");
    const spam = await adminApi("GET", `/appointments?view=spam&q=${encodeURIComponent(p.email)}`);
    assert.equal(spam.data.items.length, 1);
    assert.equal(spam.data.items[0].spam.source, "auto");
    assert.ok(spam.data.items[0].spam.reasons.some((r) => /anti-bot field/.test(r)));
    assert.equal(spam.data.items[0].messagePreview, p.message);
  });

  test("suspiciously fast: alone → Needs review; fast + wrong answer → Spam", async () => {
    const p2 = person();
    await post("/api/appointment", { ...p2, ...formProof("book", { issuedMsAgo: 500 }) });
    assert.equal((await doc(p2.email)).spam.status, "review");
    const p3 = person();
    await post("/api/appointment", { ...p3, ...formProof("book", { issuedMsAgo: 500 }), captchaAnswer: "999" });
    const a3 = await doc(p3.email);
    assert.equal(a3.spam.status, "spam");
    assert.deepEqual(a3.spam.reasons.map((r) => r.code).sort(), ["challenge_failed", "too_fast"]);
  });

  test("a forged token or a reused token is caught", async () => {
    const p = person();
    await direct({ ...p, formToken: "eyJ2IjoxfQ.forged", captchaAnswer: "4" });
    assert.deepEqual((await doc(p.email)).spam.reasons.map((r) => r.code), ["token_invalid"]);
    const proof = formProof("book");
    const a = person();
    const b = person();
    await post("/api/appointment", { ...a, ...proof });
    await post("/api/appointment", { ...b, ...proof });
    assert.equal((await doc(a.email)).spam.status, "ok");
    const second = await doc(b.email);
    assert.ok(second.spam.reasons.some((r) => r.code === "token_reused"));
    assert.equal(second.spam.status, "review");
  });

  test("the automated pattern seen in August (random text, same email with another identity) → Spam", async () => {
    const shared = "victim@example.net";
    await direct(person({ email: shared, name: "Alex Moore", phone: "410-555-3001", message: GIBBERISH }));
    await direct(person({ email: shared, name: "Sam Hill", phone: "410-555-3002", message: "pQrStUvWxYzAb" }));
    const both = await Appointment.find({ email: shared }).sort({ createdAt: 1 }).lean();
    assert.equal(both.length, 2, "both saved");
    assert.equal(both[0].spam.status, "review", "first one: random text + no token = uncertain");
    assert.equal(both[1].spam.status, "spam");
    assert.ok(both[1].spam.reasons.some((r) => r.code === "identity_mismatch"));
    assert.equal(customerEmails(shared).length, 0, "the address owner gets no emails");
  });

  test("genuine repeat requests and shared family emails are not spam", async () => {
    const p = person({ message: "First request." });
    await book(p);
    await book({ ...p, service: "PRP Program", message: "Also interested in PRP." });
    for (const a of await Appointment.find({ email: p.email }).lean()) assert.equal(a.spam.status, "ok");
    // Two family members, one inbox, same phone.
    const fam = person();
    await book(fam);
    await book({ ...fam, name: "Robin Rivers", message: "For my son." });
    for (const a of await Appointment.find({ email: fam.email }).lean()) assert.equal(a.spam.status, "ok");
    // Two people sharing an inbox with different phones, sent from the website form: still ok.
    const pair = person();
    await book(pair);
    await book({ ...pair, name: "Chris Vale", phone: "410-555-9911", message: "Separate request." });
    for (const a of await Appointment.find({ email: pair.email }).lean()) assert.equal(a.spam.status, "ok", "mismatch alone is weak");
  });

  test("many submissions from one network: weak on its own, with direct calls it needs review", async () => {
    const ip = "198.51.100.77";
    const viaForm = [];
    for (let i = 0; i < 5; i++) {
      const p = person();
      viaForm.push(p.email);
      await book(p, { ip });
    }
    const last = await doc(viaForm[4]);
    assert.ok(last.spam.reasons.some((r) => r.code === "network_burst"));
    assert.equal(last.spam.status, "ok", "from the real form: still fine");
    const p = person();
    await direct(p, { ip });
    assert.equal((await doc(p.email)).spam.status, "review");
  });

  test("duplicate submissions are still saved once (idempotency key)", async () => {
    const p = person();
    const key = "spam-dup-key-123456789";
    const proof = formProof("book");
    const r = await Promise.all([1, 2, 3].map(() => post("/api/appointment", { ...p, ...proof, idempotencyKey: key })));
    assert.equal(r.filter((x) => x.status === 201).length, 1);
    assert.equal(await Appointment.countDocuments({ email: p.email }), 1);
    assert.equal(customerEmails(p.email).length, 1);
  });

  test("the request can't set its own classification or email state", async () => {
    const p = person();
    await direct({ ...p, website: "x", spam: { status: "ok" }, formNonce: "abc", clientHash: "zzz", confirmationEmail: { status: "sent" } });
    const a = await doc(p.email);
    assert.equal(a.spam.status, "spam");
    assert.notEqual(a.formNonce, "abc");
    assert.notEqual(a.clientHash, "zzz");
    assert.equal(a.confirmationEmail.status, "held");
  });

  test("the home page enquiry form gets the same protection", async () => {
    const ok = { name: "Lee Park", email: "lee.park@example.org", phone: "410-555-4400", message: "Do you accept Medicaid?" };
    assert.equal((await post("/api/enquiry", { ...ok, ...formProof("enquiry") })).status, 201);
    assert.equal((await doc(ok.email)).spam.status, "ok");
    const bot = { name: "Max Bot", email: "maxbot@example.org", phone: "410-555-4401", message: GIBBERISH };
    await post("/api/enquiry", { ...bot, website: "x" });
    assert.equal((await doc(bot.email)).spam.status, "spam");
    // A token for the booking page doesn't count on the enquiry form.
    const swap = { name: "Kai Doe", email: "kai@example.org", phone: "410-555-4402", message: "Hello there" };
    await post("/api/enquiry", { ...swap, ...formProof("book") });
    assert.ok((await doc(swap.email)).spam.reasons.some((r) => r.code === "token_invalid"));
  });
});

describe("Spam section and admin actions", () => {
  test("lists and counts: Spam is separate from Active (and dashboard counts) and from Trash", async () => {
    const res = await adminApi("GET", "/appointments");
    const spam = await adminApi("GET", "/appointments?view=spam");
    const spamIds = new Set(spam.data.items.map((i) => i.id));
    assert.ok(spam.data.counts.spam >= 1);
    assert.equal(spam.data.counts.spam, await Appointment.countDocuments({ deletedAt: null, "spam.status": "spam" }));
    assert.ok(!res.data.items.some((i) => spamIds.has(i.id)));
    assert.equal(res.data.counts.all, await Appointment.countDocuments({ deletedAt: null, "spam.status": { $ne: "spam" } }), "status counts exclude spam");
    assert.equal(res.data.counts.review, await Appointment.countDocuments({ deletedAt: null, "spam.status": "review" }));
    const overview = await adminApi("GET", "/appointments?status=new");
    assert.equal(overview.data.counts.new, await Appointment.countDocuments({ deletedAt: null, "spam.status": { $ne: "spam" }, status: "new" }));
  });

  test("mark as spam → Spam (audit-logged, email held); Not spam → back to Active, same data and received time, email sent once", async () => {
    // A booking whose email failed, so it is still unsent.
    setTestSendHook(() => {
      throw new Error("provider down");
    });
    const p = person();
    await book(p);
    setTestSendHook(null);
    const before = await doc(p.email);
    assert.equal(before.confirmationEmail.status, "failed");
    const id = String(before._id);

    const marked = await adminApi("POST", `/appointments/${id}/spam`, { note: "Advertising" });
    assert.equal(marked.status, 200);
    let a = await doc(p.email);
    assert.equal(a.spam.status, "spam");
    assert.equal(a.spam.source, "admin");
    assert.equal(a.confirmationEmail.status, "held");
    assert.ok(a.spam.reasons.some((r) => /Advertising/.test(r.label)));
    assert.ok(await AuditLog.exists({ action: "appointment.marked_spam", targetId: before._id }));
    assert.equal((await adminApi("POST", `/appointments/${id}/spam`)).status, 409, "already spam");
    assert.equal((await adminApi("POST", `/appointments/${id}/confirmation-email`)).status, 409, "no retry while in Spam");
    assert.equal((await adminApi("GET", `/appointments?view=spam&q=${encodeURIComponent(p.email)}`)).data.items[0].spam.source, "admin");

    memoryOutbox.length = 0;
    const back = await adminApi("POST", `/appointments/${id}/not-spam`);
    assert.equal(back.status, 200);
    a = await doc(p.email);
    assert.equal(a.spam.status, "ok");
    assert.equal(a.spam.source, "admin");
    assert.equal(+a.createdAt, +before.createdAt, "received time unchanged");
    for (const k of ["name", "email", "phone", "service", "date", "message", "status"]) assert.equal(a[k], before[k], k);
    assert.equal(a.confirmationEmail.status, "sent");
    assert.equal(customerEmails(p.email).length, 1);
    assert.ok(await AuditLog.exists({ action: "appointment.marked_not_spam", targetId: before._id }));

    // Toggling again never re-sends.
    await adminApi("POST", `/appointments/${id}/spam`);
    assert.equal((await doc(p.email)).confirmationEmail.status, "sent", "a sent email stays sent");
    await adminApi("POST", `/appointments/${id}/not-spam`);
    assert.equal(customerEmails(p.email).length, 1, "no duplicate email");
    assert.equal((await adminApi("POST", `/appointments/${id}/not-spam`)).status, 409);
  });

  test("Needs review → Not spam sends the held email once", async () => {
    const p = person();
    await book({ ...p, website: "filled" });
    assert.equal(customerEmails(p.email).length, 0);
    const id = String((await doc(p.email))._id);
    await Promise.all([adminApi("POST", `/appointments/${id}/not-spam`), adminApi("POST", `/appointments/${id}/not-spam`)]);
    assert.equal(customerEmails(p.email).length, 1);
    assert.equal((await doc(p.email)).spam.status, "ok");
  });

  test("Spam → Trash → restore returns it to Spam; 7-day retention applies; spam itself is never removed automatically", async () => {
    const p = person();
    await direct({ ...p, website: "x" });
    const a = await doc(p.email);
    const id = String(a._id);
    // Spam is kept indefinitely: maintenance far in the future doesn't touch it.
    await runAppointmentMaintenance(new Date(Date.now() + 90 * 86_400_000));
    assert.ok(await Appointment.exists({ _id: a._id }));

    assert.equal((await adminApi("DELETE", `/appointments/${id}`)).status, 200);
    const trashed = await doc(p.email);
    assert.equal(trashed.purgeAt - trashed.deletedAt, TRASH_RETENTION_MS);
    assert.equal(trashed.spam.status, "spam", "classification kept");
    assert.equal((await adminApi("GET", `/appointments?view=spam&q=${encodeURIComponent(p.email)}`)).data.items.length, 0, "not in Spam while in Trash");
    const trashList = await adminApi("GET", `/appointments?view=trash&q=${encodeURIComponent(p.email)}`);
    assert.equal(trashList.data.items[0].spam.status, "spam");
    assert.equal((await adminApi("POST", `/appointments/${id}/not-spam`)).status, 409, "restore from Trash first");
    assert.equal((await adminApi("POST", `/appointments/${id}/spam`)).status, 409);

    await adminApi("POST", `/appointments/${id}/restore`);
    assert.equal((await adminApi("GET", `/appointments?view=spam&q=${encodeURIComponent(p.email)}`)).data.items.length, 1, "back in Spam");
    const restored = await doc(p.email);
    assert.equal(restored.purgeAt, null);
    assert.equal(await purgeExpiredTrash(new Date(trashed.purgeAt.getTime() + 1000)), 0, "the earlier deletion can't remove it");

    // Trash again, then the 7 days pass.
    await adminApi("DELETE", `/appointments/${id}`);
    const again = await doc(p.email);
    assert.equal(await purgeExpiredTrash(new Date(again.purgeAt.getTime() - 1000)), 0, "not early");
    assert.equal(await purgeExpiredTrash(again.purgeAt), 1);
    assert.equal(await Appointment.exists({ _id: a._id }), null);
  });

  test("permanent deletion of spam only through Trash and the password check", async () => {
    const p = person();
    await direct({ ...p, website: "x" });
    const id = String((await doc(p.email))._id);
    assert.equal((await adminApi("DELETE", `/appointments/${id}/permanent`)).status, 409, "not from Spam directly");
    await adminApi("DELETE", `/appointments/${id}`);
    const noStepUp = await t.api("DELETE", `/api/survey/admin/appointments/${id}/permanent`, { token: { ...admin, reauthPassword: null } });
    assert.equal(noStepUp.status, 403);
    assert.equal(noStepUp.data.code, "REAUTH_REQUIRED");
    assert.equal((await adminApi("DELETE", `/appointments/${id}/permanent`)).status, 200);
    assert.equal(await Appointment.countDocuments({ email: p.email }), 0);
  });

  test("spam actions need an admin session and CSRF; customers have no access", async () => {
    const id = String((await Appointment.findOne({}).lean())._id);
    for (const path of [`/appointments/${id}/spam`, `/appointments/${id}/not-spam`]) {
      assert.equal((await t.api("POST", `/api/survey/admin${path}`, { body: {} })).status, 401);
      assert.equal((await t.api("POST", `/api/survey/admin${path}`, { token: { ...admin, csrf: "" }, headers: { "X-CSRF-Token": "" }, body: {} })).status, 403);
    }
    assert.equal((await t.api("GET", "/api/survey/admin/appointments?view=spam")).status, 401);
    for (const path of [`/api/appointment/${id}/spam`, `/api/appointment/${id}/not-spam`, `/api/enquiry/${id}/spam`]) {
      assert.equal((await t.api("POST", path, { body: {} })).status, 404, path);
    }
  });
});

describe("old enquiries: import with classification", () => {
  test("all records imported once, spam → Spam, genuine → Active, uncertain → Needs review; dates kept; no emails", async () => {
    const db = mongoose.connection.db;
    await db.collection("enquiries").deleteMany({});
    const base = new Date("2026-08-03T09:00:00Z");
    const at = (min) => new Date(base.getTime() + min * 60_000);
    const random = ["aBcDeFgHiJkL", "QwErTyUiOpAs", "zXcVbNmAsDfG", "PoIuYtReWqLk", "MnBvCxZlKjHg"];
    const bot = random.map((m, i) => ({ name: `Bot Person${i}`, email: `harvested${i}@example.net`, phone: `41055560${i}0`, message: m, createdAt: at(i * 7) }));
    // The automated bookings sent seconds later with the same addresses (other identities).
    await Appointment.collection.insertMany(bot.map((b, i) => ({ name: `Other Name${i}`, email: b.email, phone: `41055570${i}0`, service: "", date: "2026-08-20", message: random[(i + 1) % 5], status: "new", createdAt: at(i * 7 + 1), updatedAt: at(i * 7 + 1) })));
    const genuine = [
      { name: "Maria Lopez", email: "maria.l@example.org", phone: "4105550101", message: "Do you offer counseling for teens?", createdAt: new Date("2026-02-16T12:35:00Z") },
      { name: "Tom Becker", email: "tom.b@example.org", phone: "4105550102", message: "Please call me about PRP.", createdAt: new Date("2026-07-06T15:00:00Z") },
    ];
    const lone = { name: "Lone Visitor", email: "lone@example.org", phone: "4105550103", message: "kJhGfDsAqWeR", createdAt: new Date("2026-07-31T10:00:00Z") };
    const noCreated = { _id: new mongoose.Types.ObjectId(Math.floor(new Date("2026-09-04T17:40:00Z") / 1000)), name: "No Date", email: "nodate@example.org", phone: "4105550104", message: "Hello, I need an appointment." };
    await db.collection("enquiries").insertMany([...bot, ...genuine, lone, noCreated]);
    const total = bot.length + genuine.length + 2;

    const dry = await importLegacyEnquiries();
    assert.equal(dry.found, total);
    assert.equal(dry.copied, total);
    assert.deepEqual(dry.classification, { spam: 5, review: 1, genuine: 3 });
    assert.equal(await Appointment.countDocuments({ legacyEnquiryId: { $exists: true } }), 0, "dry run changes nothing");

    const applied = await importLegacyEnquiries({ apply: true });
    assert.equal(applied.copied, total);
    assert.equal((await importLegacyEnquiries({ apply: true })).copied, 0, "never copied twice");
    assert.equal(await Appointment.countDocuments({ legacyEnquiryId: { $exists: true } }), total, "no duplicates");
    assert.equal(await db.collection("enquiries").countDocuments(), total, "originals kept");
    assert.equal(memoryOutbox.length, 0, "no emails");

    for (const b of bot) {
      const a = await Appointment.findOne({ legacyEnquiryId: { $exists: true }, email: b.email }).lean();
      assert.equal(a.spam.status, "spam", b.email);
      assert.equal(+a.createdAt, +b.createdAt, "received time preserved");
      assert.equal(a.message, b.message, "message preserved");
      assert.ok(a.spam.reasons.some((r) => r.code === "gibberish") && a.spam.reasons.some((r) => r.code === "pattern_burst"));
    }
    for (const g of genuine) {
      const a = await Appointment.findOne({ email: g.email }).lean();
      assert.equal(a.spam.status, "ok");
      assert.equal(+a.createdAt, +g.createdAt);
      assert.equal(a.date, "", "no requested date invented");
    }
    assert.equal((await Appointment.findOne({ email: lone.email }).lean()).spam.status, "review", "one weak signal: review, not spam");
    assert.equal(+(await Appointment.findOne({ email: noCreated.email }).lean()).createdAt, +noCreated._id.getTimestamp(), "id time used when createdAt is missing");

    const spamView = await adminApi("GET", "/appointments?view=spam&q=harvested");
    assert.equal(spamView.data.items.length, 5);
    assert.ok(spamView.data.items.every((i) => i.legacyImport && i.confirmationEmail.status === "not_tracked"));
    const activeView = await adminApi("GET", "/appointments?q=maria.l");
    assert.equal(activeView.data.items.length, 1);
    // Not spam on an imported record sends no email (it was never tracked).
    const loneId = String((await Appointment.findOne({ email: lone.email }).lean())._id);
    await adminApi("POST", `/appointments/${loneId}/not-spam`);
    assert.equal(memoryOutbox.length, 0);

    // Older bookings without a classification (the automated ones inserted above): dry run, then apply.
    const dryB = await classifyExistingBookings();
    assert.ok(dryB.classification.spam >= 5, JSON.stringify(dryB.classification));
    assert.equal(await Appointment.countDocuments({ email: /harvested/, legacyEnquiryId: { $exists: false }, "spam.status": { $exists: true } }), 0, "dry run changes nothing");
    const appliedB = await classifyExistingBookings({ apply: true });
    assert.equal(appliedB.updated, dryB.checked);
    assert.equal(await Appointment.countDocuments({ email: /harvested/, legacyEnquiryId: { $exists: false }, "spam.status": "spam" }), 5);
    assert.equal((await classifyExistingBookings({ apply: true })).checked, 0, "never reclassifies");
  });

  test("historical classification never uses one signal alone and treats shared inboxes fairly", () => {
    const now = new Date("2026-08-01T00:00:00Z");
    const c = classifyHistorical([
      { key: "a", name: "Ann", email: "x@example.org", phone: "1", message: "Hi", received: now },
      { key: "b", name: "Ben", email: "x@example.org", phone: "2", message: "Hello", received: new Date(+now + 60_000) },
    ]);
    assert.equal(c.get("a").status, "ok", "identity mismatch alone is weak");
    assert.equal(c.get("b").status, "ok");
  });
});
