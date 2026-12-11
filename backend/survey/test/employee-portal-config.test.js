// Employee portal when it is NOT configured (no Google client / domain set): it stays
// closed while everything else keeps working. Plus unit tests for the email parser and
// the calendar-day cool-down arithmetic.
import "./use-no-employee-portal.js";
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { employeePortalProblems } from "../config.js";
import { checkCompanyIdentity, parseEmail } from "../lib/employeeIdentity.js";
import { localDate, startOfDayPlus } from "../lib/zonedTime.js";

let t;
before(async () => {
  t = await startTestServer();
});
after(async () => t?.close());

describe("employee portal without configuration", () => {
  test("it reports why it's off and refuses every employee endpoint", async () => {
    const problems = employeePortalProblems();
    for (const v of ["EMPLOYEE_PORTAL_URL", "GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET", "EMPLOYEE_ALLOWED_EMAIL_DOMAINS"]) {
      assert.ok(problems.some((p) => p.includes(v)), v);
    }
    assert.deepEqual((await t.api("GET", "/api/survey/employee/config")).data, { ok: true, enabled: false, workspaceRequired: true });
    assert.equal((await t.api("GET", "/api/survey/employee/me")).data.code, "EMPLOYEE_PORTAL_DISABLED");
    assert.equal((await t.api("GET", "/api/survey/employee/forms")).status, 503);
    const start = await fetch(`${t.base}/api/survey/employee/auth/google/start`, { redirect: "manual" });
    assert.equal(start.status, 303);
    assert.equal(start.headers.get("location"), "/?error=unavailable");
  });

  test("the rest of the survey API is unaffected", async () => {
    assert.equal((await t.api("GET", "/api/survey/public/surveys/client")).status, 200);
    assert.equal((await t.api("GET", "/api/survey/public/surveys/employee")).status, 404, "never public");
    const admin = await t.signInAdmin();
    const overview = await t.api("GET", "/api/survey/admin/employee-portal/overview", { token: admin });
    assert.equal(overview.data.config.enabled, false);
    assert.ok(overview.data.config.problems.length >= 4);
    assert.equal((await t.api("GET", "/api/survey/admin/employee-portal/forms", { token: admin })).data.forms[0].key, "employee-feedback");
  });
});

describe("company email parsing", () => {
  const opts = { allowedDomains: ["dovehealthservices.com"], requireWorkspace: true };
  const ok = (email, hd = "dovehealthservices.com") => checkCompanyIdentity({ email, email_verified: true, hd }, opts);

  test("accepts exactly the company domain, normalised", () => {
    assert.deepEqual(ok("Jane.Doe@DoveHealthServices.com", "dovehealthservices.com"), { ok: true, email: "jane.doe@dovehealthservices.com", domain: "dovehealthservices.com" });
    assert.equal(ok("  a@dovehealthservices.com ").ok, true);
  });

  test("refuses everything else", () => {
    for (const email of [
      "jane@gmail.com",
      "jane@dovehealthservices.co",
      "jane@dovehealthservices.com.au",
      "jane@mail.dovehealthservices.com",
      "jane@xdovehealthservices.com",
      "jane@dovehealthservices.com.",
      "jane@dovehealthservices..com",
      "jane@-dovehealthservices.com",
      "jane@dovehealthservices.com@evil.com",
      "jane@dоvehealthservices.com",
      "Kate@dovehealthservices.com",
      "jane@dovehealth​services.com",
      ".jane@dovehealthservices.com",
      "ja..ne@dovehealthservices.com",
      "",
    ]) {
      assert.equal(ok(email).ok, false, email);
    }
    assert.equal(parseEmail(null), null);
    assert.equal(parseEmail({ toString: () => "a@dovehealthservices.com" }), null);
    assert.equal(checkCompanyIdentity({ email: "jane@dovehealthservices.com", email_verified: false, hd: "dovehealthservices.com" }, opts).reason, "email_not_verified");
    assert.equal(checkCompanyIdentity({ email: "jane@dovehealthservices.com", email_verified: true }, opts).reason, "not_workspace_account");
    assert.equal(checkCompanyIdentity({ email: "jane@dovehealthservices.com", email_verified: true }, { ...opts, requireWorkspace: false }).ok, true);
  });
});

describe("calendar-day cool-down arithmetic", () => {
  const tz = "America/New_York";
  test("15 days from any time on 11 December opens at midnight on 26 December", () => {
    for (const iso of ["2026-12-11T05:00:00Z", "2026-12-11T15:00:00Z", "2026-12-12T04:59:59Z"]) {
      const next = startOfDayPlus(new Date(iso), 15, tz);
      assert.equal(next.toISOString(), "2026-12-26T05:00:00.000Z", iso);
      assert.equal(localDate(next, tz), "2026-12-26");
    }
  });

  test("daylight-saving changes don't shift the boundary off midnight", () => {
    // Clocks go forward 8 March 2026 and back 1 November 2026 in New York.
    assert.equal(startOfDayPlus(new Date("2026-03-01T17:00:00Z"), 15, tz).toISOString(), "2026-03-16T04:00:00.000Z");
    assert.equal(startOfDayPlus(new Date("2026-10-20T17:00:00Z"), 15, tz).toISOString(), "2026-11-04T05:00:00.000Z");
    assert.equal(startOfDayPlus(new Date("2026-12-26T05:00:00Z"), -14, tz).toISOString(), "2026-12-12T05:00:00.000Z");
  });
});
