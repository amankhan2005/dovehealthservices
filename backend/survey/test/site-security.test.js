// Existing Dove Health website API: management endpoints are protected,
// public endpoints keep working, and private files are not served.
//
// Upload tests run in a temporary working directory (use-temp-cwd.js), so no
// file in the repository is created, changed or deleted.
import { TEMP_CWD } from "./use-temp-cwd.js";
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import Contact from "../../models/contact.models.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(here, "../..");
const ADMIN = { "x-admin-user": "site-admin-test", "x-admin-pass": "site-admin-pass-test-123" };
const WRONG = { "x-admin-user": "site-admin-test", "x-admin-pass": "wrong-password" };
const OID = "0123456789abcdef01234567";
// 1×1 transparent PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

let t;
before(async () => {
  t = await startTestServer();
});
after(async () => {
  await t?.close();
  fs.rmSync(TEMP_CWD, { recursive: true, force: true });
});

const waitFor = async (fn, ms = 3000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 50));
  }
  return null;
};

const PROTECTED = [
  ["GET", "/api/contact"],
  ["GET", `/api/contact/${OID}`],
  ["PATCH", `/api/contact/${OID}/status`],
  ["DELETE", `/api/contact/${OID}`],
  ["POST", "/api/hero/upload"],
  ["DELETE", "/api/hero/delete"],
  ["PUT", "/api/hero/text"],
  ["PUT", "/api/map"],
  ["POST", "/api/settings/update"],
  ["GET", "/api/dashboard/summary"],
];

const tempUploads = (sub) => fs.readdirSync(path.join(TEMP_CWD, "uploads", sub));

describe("public website endpoints still work", () => {
  test("GET /api/settings, /api/hero and /api/map stay public", async () => {
    assert.equal((await t.api("GET", "/api/settings")).status, 200);
    for (const p of ["/api/hero", "/api/map"]) {
      const res = await t.api("GET", p);
      assert.ok(res.status !== 401 && res.status !== 403, `${p} → ${res.status}`);
    }
  });

  test("public contact submission is accepted and stored (no email: Resend key empty)", async () => {
    const body = { firstName: "Jamie", lastName: "Rivera", email: "jamie.rivera@example.org", phone: "410-555-0199", message: "Please call me about OMHC services." };
    const res = await t.api("POST", "/api/contact", { body });
    assert.equal(res.status, 202);
    const saved = await waitFor(() => Contact.findOne({ email: "jamie.rivera@example.org" }).lean());
    assert.ok(saved, "contact was not stored");
  });

  test("enquiry, appointment and request forms keep their original validation", async () => {
    for (const p of ["/api/enquiry", "/api/appointment", "/api/request/create"]) {
      assert.equal((await t.api("POST", p, { body: {} })).status, 400, p);
    }
  });

  test("the site logo is still served (read-only)", async () => {
    const logo = fs.readdirSync(path.join(backendDir, "uploads", "settings")).find((f) => f.startsWith("logo-"));
    assert.equal((await t.api("GET", `/uploads/settings/${logo}`)).status, 200);
  });
});

describe("management endpoints require admin credentials", () => {
  test("no credentials → 401 on every management route", async () => {
    for (const [method, p] of PROTECTED) {
      const res = await t.api(method, p, { body: method === "GET" ? undefined : {} });
      assert.equal(res.status, 401, `${method} ${p} → ${res.status}`);
    }
  });

  test("wrong credentials → 403 on every management route", async () => {
    for (const [method, p] of PROTECTED) {
      const res = await t.api(method, p, { headers: WRONG, body: method === "GET" ? undefined : {} });
      assert.equal(res.status, 403, `${method} ${p} → ${res.status}`);
    }
  });

  test("unauthenticated uploads are rejected before anything is written to disk", async () => {
    for (const [url, field] of [["/api/hero/upload", "images"], ["/api/settings/update", "logo"]]) {
      const form = new FormData();
      form.append(field, new Blob([PNG], { type: "image/png" }), "x.png");
      const res = await fetch(`${t.base}${url}`, { method: "POST", body: form });
      assert.equal(res.status, 401, url);
    }
    assert.deepEqual(tempUploads("hero"), []);
    assert.deepEqual(tempUploads("settings"), []);
  });

  test("contact data never appears without credentials, and is managed with them", async () => {
    for (const p of ["/api/contact", "/api/dashboard/summary", "/api/settings", "/api/hero", "/api/map"]) {
      const res = await t.api("GET", p);
      assert.ok(!JSON.stringify(res.data).includes("jamie.rivera@example.org"), `${p} leaked a contact`);
    }
    const list = await t.api("GET", "/api/contact", { headers: ADMIN });
    assert.equal(list.status, 200);
    const contact = list.data.contacts.find((c) => c.email === "jamie.rivera@example.org");
    assert.ok(contact);
    assert.equal((await t.api("GET", `/api/contact/${contact._id}`, { headers: ADMIN })).status, 200);
    assert.equal((await t.api("PATCH", `/api/contact/${contact._id}/status`, { headers: ADMIN, body: { status: "replied" } })).status, 200);
    assert.equal((await t.api("DELETE", `/api/contact/${contact._id}`, { headers: ADMIN })).status, 200);
  });

  test("admins can still upload and delete hero images (temporary folder)", async () => {
    const form = new FormData();
    form.append("images", new Blob([PNG], { type: "image/png" }), "banner.png");
    const res = await fetch(`${t.base}/api/hero/upload`, { method: "POST", headers: ADMIN, body: form });
    assert.equal(res.status, 200);
    const created = tempUploads("hero");
    assert.equal(created.length, 1);
    const del = await t.api("DELETE", "/api/hero/delete", { headers: ADMIN, body: { filename: created[0] } });
    assert.equal(del.status, 200);
    assert.deepEqual(tempUploads("hero"), []);
  });

  test("hero delete rejects any name that could leave the hero folder", async () => {
    for (const filename of ["../settings/logo.png", "../../app.js", "/etc/hosts", "..\\..\\app.js", "hero_x/../../y", "app.js"]) {
      const res = await t.api("DELETE", "/api/hero/delete", { headers: ADMIN, body: { filename } });
      assert.equal(res.status, 400, filename);
    }
  });

  test("admins can still update the map", async () => {
    const res = await t.api("PUT", "/api/map", { headers: ADMIN, body: { mapAddress: "2101 St Paul St, Baltimore, MD 21218" } });
    assert.ok(res.status < 400, `PUT /api/map → ${res.status}`);
  });
});

describe("private files", () => {
  test("job-application résumés are not served (read-only check)", async () => {
    const rootPdfs = fs.readdirSync(path.join(backendDir, "uploads")).filter((f) => f.endsWith(".pdf"));
    const resumes = fs.readdirSync(path.join(backendDir, "uploads", "resumes"));
    assert.ok(rootPdfs.length + resumes.length > 0);
    for (const f of [...rootPdfs.map((x) => `/uploads/${x}`), ...resumes.map((x) => `/uploads/resumes/${x}`)]) {
      assert.equal((await t.api("GET", f)).status, 404, f);
    }
  });
});

describe("employee area access (password verified on the server)", () => {
  test("the correct password returns the employee forms", async () => {
    const res = await t.api("POST", "/api/employee/access", { body: { password: "employee-portal-test-pass" } });
    assert.equal(res.status, 200);
    assert.equal(res.data.forms.length, 7);
    assert.ok(res.data.forms.every((f) => f.title && f.url.startsWith("https://")));
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  test("wrong or missing passwords get no forms", async () => {
    const wrong = await t.api("POST", "/api/employee/access", { body: { password: "doveHealthCare@2026" } });
    assert.equal(wrong.status, 401);
    assert.ok(!wrong.data.forms);
    assert.equal((await t.api("POST", "/api/employee/access", { body: {} })).status, 400);
    assert.equal((await t.api("POST", "/api/employee/access", { body: { password: ["x"] } })).status, 400);
    assert.equal((await t.api("GET", "/api/employee/access")).status, 404);
  });

  test("the employee area fails closed when no password is configured", async () => {
    const saved = process.env.EMPLOYEE_PORTAL_PASSWORD;
    delete process.env.EMPLOYEE_PORTAL_PASSWORD;
    try {
      const res = await t.api("POST", "/api/employee/access", { body: { password: "" + saved } });
      assert.equal(res.status, 503);
      assert.ok(!res.data.forms);
    } finally {
      process.env.EMPLOYEE_PORTAL_PASSWORD = saved;
    }
  });

  test("repeated wrong passwords are blocked, and stay blocked even for the right one", async () => {
    let blocked = false;
    for (let i = 0; i < 8 && !blocked; i += 1) {
      const res = await t.api("POST", "/api/employee/access", { body: { password: `guess-${i}` } });
      blocked = res.status === 429;
    }
    assert.ok(blocked, "no 429 after repeated failures");
    const right = await t.api("POST", "/api/employee/access", { body: { password: "employee-portal-test-pass" } });
    assert.equal(right.status, 429);
  });
});

describe("dependencies", () => {
  test("Mongoose 8 runs on the patched MongoDB driver (>= 6.22.0)", () => {
    const req = createRequire(path.join(backendDir, "package.json"));
    const mongoosePkg = req("mongoose/package.json");
    const driver = createRequire(req.resolve("mongoose"))("mongodb/package.json");
    assert.equal(mongoosePkg.version.split(".")[0], "8");
    const [maj, min] = driver.version.split(".").map(Number);
    assert.ok(maj === 6 && min >= 22, `driver ${driver.version}`);
  });
});
