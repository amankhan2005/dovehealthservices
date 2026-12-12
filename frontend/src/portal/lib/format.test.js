import { test } from "node:test";
import assert from "node:assert/strict";
import { fmtCalendarDate, fmtInstantIn, timeLeft } from "./format.js";

test("a requested appointment date is a calendar date, never shifted through UTC", () => {
  assert.equal(fmtCalendarDate("2026-12-23"), "Wed, Dec 23, 2026");
  assert.equal(fmtCalendarDate("2026-01-01"), "Thu, Jan 1, 2026");
  assert.equal(fmtCalendarDate(""), "—");
  assert.equal(fmtCalendarDate("not a date"), "not a date");
});

test("the received instant is shown in the organisation's time zone, not UTC or the browser's", () => {
  // 11 Dec 2026, 11:30 pm in Baltimore = 12 Dec 04:30 UTC. Must still read 11 Dec (ET).
  const received = "2026-12-12T04:30:00.000Z";
  assert.match(fmtInstantIn(received, "America/New_York"), /^Dec 11, 2026, 11:30\s?PM EST$/);
  // Summer time uses EDT.
  assert.match(fmtInstantIn("2026-07-04T16:00:00.000Z", "America/New_York"), /^Jul 4, 2026, 12:00\s?PM EDT$/);
  assert.equal(fmtInstantIn(null), "—");
  assert.equal(fmtInstantIn("garbage"), "—");
});

test("time left until permanent deletion", () => {
  const now = Date.parse("2026-12-13T12:00:00Z");
  assert.equal(timeLeft("2026-12-20T12:00:00Z", now), "7 days left");
  assert.equal(timeLeft("2026-12-20T11:00:00Z", now), "6 days 23 hr left");
  assert.equal(timeLeft("2026-12-13T14:30:00Z", now), "2 hr 30 min left");
  assert.equal(timeLeft("2026-12-13T12:00:20Z", now), "1 min left");
  assert.equal(timeLeft("2026-12-13T11:00:00Z", now), "Due for removal");
});
