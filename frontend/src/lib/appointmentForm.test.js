import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, clean, newIdempotencyKey, prettyDate, todayIn, validateField, validateForm } from "./appointmentForm.js";

const today = todayIn();
const good = { name: "Jordan Avery", email: "jordan@example.org", phone: "410-555-0101", service: "OMHC Services", date: addDays(today, 7), time: "morning", message: "" };

test("an empty form has a message for every required field", () => {
  assert.deepEqual(Object.keys(validateForm({})).sort(), ["date", "email", "name", "phone", "service"]);
});

test("whitespace-only values count as empty", () => {
  const e = validateForm({ name: "   ", email: " ", phone: "\t", service: " ", date: " " });
  assert.equal(e.name, "Please enter your full name.");
  assert.equal(e.email, "Please enter your email address.");
  assert.equal(e.phone, "Please enter your phone number.");
  assert.equal(e.service, "Please choose a service.");
  assert.equal(e.date, "Please choose your preferred appointment date.");
});

test("a complete, valid form passes", () => {
  assert.deepEqual(validateForm(good), {});
});

test("field rules match the server", () => {
  const bad = [
    ["email", "jordan@"],
    ["email", "jordan example.org"],
    ["phone", "12345"],
    ["phone", "410-555-01x1"],
    ["service", "Select Service"],
    ["date", addDays(today, -1)],
    ["date", "2026-02-30"],
    ["date", addDays(today, 400)],
    ["time", "midnight"],
    ["name", "J"],
    ["name", "<b>Jo</b>"],
    ["message", "x".repeat(2001)],
  ];
  for (const [field, value] of bad) assert.ok(validateField(field, { ...good, [field]: value }), `${field}=${value}`);
  for (const [field, value] of [["phone", "+44 20 7946 0958"], ["phone", "(410) 555-0199"], ["name", "José Ñúñez-O'Hara"], ["date", today], ["time", ""]]) {
    assert.equal(validateField(field, { ...good, [field]: value }), "", `${field}=${value}`);
  }
});

test("'today' is the practice's date (New York), not UTC", () => {
  assert.equal(todayIn("America/New_York", new Date("2026-12-14T03:00:00Z")), "2026-12-13");
  assert.equal(validateField("date", { date: "2026-12-13" }, { now: new Date("2026-12-14T03:00:00Z") }), "");
});

test("values are trimmed before sending; email lower-cased", () => {
  assert.deepEqual(clean({ name: "  Avery   Quinn ", email: " A@B.ORG ", phone: " 410 555 0101 ", service: "PRP Program", date: "2027-01-02", time: "", message: " hi \r\n there " }), {
    name: "Avery Quinn",
    email: "a@b.org",
    phone: "410 555 0101",
    service: "PRP Program",
    date: "2027-01-02",
    time: "",
    message: "hi \n there",
  });
});

test("idempotency keys are unique and accepted by the server's format", () => {
  const a = newIdempotencyKey();
  assert.notEqual(a, newIdempotencyKey());
  assert.match(a, /^[A-Za-z0-9_-]{16,80}$/);
});

test("requested dates are shown as the calendar date chosen", () => {
  assert.equal(prettyDate("2026-12-23"), "Wednesday, December 23, 2026");
});
