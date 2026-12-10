// Notification emails from the public website forms (Book an Appointment, Get in Touch,
// nurse service request, careers) treat everything a visitor types as text: HTML and
// script-like input is escaped in the email, the email's own formatting is kept, and
// the visitor's content is stored and shown in full.
//
// No email leaves this machine: the Resend SDK is pointed at a local capture server
// (RESEND_BASE_URL), the key is a dummy, and any fetch to a non-local host fails the test.
import { TEMP_CWD } from "./use-temp-cwd.js";
import { startTestServer } from "./helpers.js";
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import Appointment from "../../models/appointment.models.js";
import Enquiry from "../../models/Enquiry.models.js";
import { escapeHtml, escapeMultiline } from "../../utils/escapeHtml.js";

// ---- local mail capture (stands in for api.resend.com) ----
const sent = [];
let capture;
const realFetch = globalThis.fetch;

// Visitor input, deliberately hostile, plus legitimate characters that must survive.
const NAME = `<script>alert("x")</script> O'Brien & Sons`;
const PHONE = `<img src=x onerror=alert(1)>410-555-0142`;
const SERVICE = `<b>PRP Program</b>`;
const DATE = `"><svg onload=alert(1)>`;
const MESSAGE = `Line one <a href="https://evil.example/login">click here</a>\nLine two & "quotes" — café 😊`;
const EMAIL = "visitor@example.invalid";

const NAME_ESC = "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; O&#39;Brien &amp; Sons";
const MESSAGE_ESC = "Line one &lt;a href=&quot;https://evil.example/login&quot;&gt;click here&lt;/a&gt;<br>Line two &amp; &quot;quotes&quot; — café 😊";

// Markup that must never come from visitor input.
function assertNoInjectedMarkup(html, label) {
  for (const bad of ["<script", "<img", "<svg", "<a ", "<b>PRP"]) {
    assert.ok(!html.includes(bad), `${label}: contains raw "${bad}"`);
  }
}

let t;
before(async () => {
  capture = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      sent.push({ path: req.url, ...JSON.parse(body || "{}") });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ id: `captured_${sent.length}` }));
    });
  });
  await new Promise((r) => capture.listen(0, "127.0.0.1", r));
  globalThis.fetch = (url, opts) => {
    const host = new URL(String(url instanceof Request ? url.url : url)).hostname;
    if (host !== "127.0.0.1" && host !== "localhost") throw new Error(`Blocked network call to ${host} during tests`);
    return realFetch(url, opts);
  };
  // helpers.js sets RESEND_API_KEY="" (mailer disabled); enable it against the capture server only.
  process.env.RESEND_BASE_URL = `http://127.0.0.1:${capture.address().port}`;
  process.env.RESEND_API_KEY = "re_dummy_local_capture_only";
  t = await startTestServer();
});
after(async () => {
  globalThis.fetch = realFetch;
  process.env.RESEND_API_KEY = "";
  await t?.close();
  await new Promise((r) => capture.close(r));
});
beforeEach(() => sent.splice(0));

const to = (addr) => sent.find((m) => [].concat(m.to).includes(addr));

describe("escape helpers", () => {
  test("escapeHtml escapes the five HTML characters and handles missing or odd values", () => {
    assert.equal(escapeHtml(`<a href="x" title='y'>&</a>`), "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
    assert.equal(escapeHtml(undefined), "");
    assert.equal(escapeHtml(null), "");
    assert.equal(escapeHtml(42), "42");
    assert.equal(escapeHtml(["<b>", "x"]), "&lt;b&gt;,x");
    assert.equal(escapeHtml("Plain text — café 😊"), "Plain text — café 😊");
    assert.equal(escapeHtml("&amp;"), "&amp;amp;", "already-escaped text is shown literally, not decoded");
  });

  test("escapeMultiline keeps line breaks as <br> after escaping", () => {
    assert.equal(escapeMultiline("a <b>\r\nb\nc\rd"), "a &lt;b&gt;<br>b<br>c<br>d");
    assert.equal(escapeMultiline(undefined), "");
  });
});

describe("Book an Appointment emails", () => {
  test("hostile input is escaped in both emails; the template's formatting is kept", async () => {
    const res = await t.api("POST", "/api/appointment", { body: { name: NAME, email: EMAIL, phone: PHONE, service: SERVICE, date: DATE, message: MESSAGE } });
    assert.equal(res.status, 200);
    const admin = to("admin@test.invalid");
    const visitor = to(EMAIL);
    assert.ok(admin && visitor, "both emails reach the (local) mailer");
    assertNoInjectedMarkup(admin.html, "admin email");
    assertNoInjectedMarkup(visitor.html, "visitor email");
    assert.ok(admin.html.includes("<h2>New Appointment Request</h2>"), "template heading still HTML");
    assert.ok(admin.html.includes(`<p>Name: ${NAME_ESC}</p>`));
    assert.ok(admin.html.includes("<p>Phone: &lt;img src=x onerror=alert(1)&gt;410-555-0142</p>"));
    assert.ok(admin.html.includes("<p>Service: &lt;b&gt;PRP Program&lt;/b&gt;</p>"));
    assert.ok(admin.html.includes("<p>Date: &quot;&gt;&lt;svg onload=alert(1)&gt;</p>"));
    assert.ok(admin.html.includes(`<p>Message: ${MESSAGE_ESC}</p>`), "message escaped, line break kept");
    assert.ok(visitor.html.includes(`<h2>Dear ${NAME_ESC}</h2>`));
    assert.equal(admin.subject, "New Appointment Booked");
  });

  test("the visitor's content is stored exactly as typed, and plain input reads naturally", async () => {
    const saved = await Appointment.findOne({ email: EMAIL }).lean();
    assert.equal(saved.name, NAME);
    assert.equal(saved.message, MESSAGE);
    assert.equal((await t.api("POST", "/api/appointment", { body: { name: "Jordan Avery", email: "jordan@example.invalid", phone: "410-555-0101", service: "OMHC Services", date: "2027-01-15", message: "Mornings work best." } })).status, 200);
    const html = to("admin@test.invalid").html;
    for (const s of ["<p>Name: Jordan Avery</p>", "<p>Service: OMHC Services</p>", "<p>Date: 2027-01-15</p>", "<p>Message: Mornings work best.</p>"]) assert.ok(html.includes(s), s);
  });
});

describe("Get in Touch (enquiry) emails", () => {
  test("hostile input is escaped in both emails; formatting and content are kept", async () => {
    const res = await t.api("POST", "/api/enquiry", { body: { name: NAME, email: EMAIL, phone: PHONE, message: MESSAGE } });
    assert.equal(res.status, 200);
    const admin = to("admin@test.invalid");
    const visitor = to(EMAIL);
    assertNoInjectedMarkup(admin.html, "admin email");
    assertNoInjectedMarkup(visitor.html, "visitor email");
    assert.ok(admin.html.includes("<h2>New Enquiry Received</h2>"));
    assert.ok(admin.html.includes(`<p><b>Name:</b> ${NAME_ESC}</p>`), "label bold tags kept, value escaped");
    assert.ok(admin.html.includes(`<p><b>Message:</b> ${MESSAGE_ESC}</p>`));
    assert.ok(visitor.html.includes(`<p>Dear ${NAME_ESC},</p>`));
    const saved = await Enquiry.findOne({ email: EMAIL }).lean();
    assert.equal(saved.message, MESSAGE, "stored unchanged");
  });
});

describe("other public forms with the same pattern", () => {
  test("nurse service request emails escape visitor input", async () => {
    const res = await t.api("POST", "/api/request/create", { body: { name: NAME, email: EMAIL, phone: PHONE, location: `<iframe src="https://evil.example">` } });
    assert.equal(res.status, 201);
    const admin = to("receiver@test.invalid");
    assertNoInjectedMarkup(admin.html, "admin email");
    assert.ok(!admin.html.includes("<iframe"));
    assert.ok(admin.html.includes(`<p><b>Name:</b> ${NAME_ESC}</p>`));
    assert.ok(admin.html.includes("<p><b>Location:</b> &lt;iframe src=&quot;https://evil.example&quot;&gt;</p>"));
    assert.ok(to(EMAIL).html.includes(`<h3>Dear ${NAME_ESC},</h3>`));
    // Without an email address the admin email still says N/A.
    await t.api("POST", "/api/request/create", { body: { name: "Sam", phone: "410-555-0100", location: "Towson" } });
    assert.ok(sent.at(-1).html.includes("<p><b>Email:</b> N/A</p>"));
  });

  test("career application emails escape visitor input and still attach the resume", async () => {
    const form = new FormData();
    for (const [k, v] of Object.entries({ name: NAME, email: EMAIL, phone: PHONE, location: "Baltimore", availability: "<u>Weekends</u>", experience: MESSAGE })) form.append(k, v);
    form.append("resume", new Blob(["%PDF-1.4 test"], { type: "application/pdf" }), "resume.pdf");
    const res = await fetch(`${t.base}/api/career/apply`, { method: "POST", body: form });
    assert.equal(res.status, 201, await res.text());
    const admin = to("receiver@test.invalid");
    assertNoInjectedMarkup(admin.html, "admin email");
    assert.ok(!admin.html.includes("<u>Weekends"));
    assert.ok(admin.html.includes(`<td>${NAME_ESC}</td>`));
    assert.ok(admin.html.includes(`<td>${MESSAGE_ESC}</td>`));
    assert.equal(admin.attachments?.[0]?.filename, "resume.pdf");
    assert.ok(to(EMAIL).html.includes(`<p>Dear <b>${NAME_ESC}</b>,</p>`));
    assert.ok(fs.readdirSync(path.join(TEMP_CWD, "uploads")).some((f) => f.endsWith(".pdf")), "upload went to the temp folder");
  });
});
