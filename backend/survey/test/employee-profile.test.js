// Employee portal → My Profile: own profile only (from the server-side session), validation,
// photos stored in GridFS (not base64), metadata stripped, file types checked by content.
import { CLIENT_ID, COMPANY_DOMAIN } from "./use-employee-env.js";
import { startTestServer } from "./helpers.js";
import { startFakeGoogle } from "./fake-google.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import mongoose from "mongoose";
import { EMPLOYEE_OAUTH_COOKIE, EMPLOYEE_SESSION_COOKIE } from "../config.js";
import { AuditLog, EmployeeAccount } from "../models/index.js";
import { resetGoogleKeyCache } from "../lib/googleOidc.js";

let t;
let google;
const REDIRECT_URI = "https://employee.site.test/api/survey/employee/auth/google/callback";

before(async () => {
  google = await startFakeGoogle({ clientId: CLIENT_ID, clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET, redirectUri: REDIRECT_URI });
  process.env.GOOGLE_OAUTH_TEST_BASE = google.base;
  resetGoogleKeyCache();
  t = await startTestServer();
});
after(async () => {
  await t?.close();
  await google?.close();
});

// ---------------------------------------------------------------- helpers

const cookieValue = (res, name) => {
  for (const c of res.headers.getSetCookie()) if (c.startsWith(`${name}=`)) return decodeURIComponent(c.slice(name.length + 1).split(";")[0]);
  return null;
};

let seq = 0;
const staff = (extra = {}) => {
  seq += 1;
  return { sub: `profile-sub-${seq}`, email: `member${seq}@${COMPANY_DOMAIN}`, email_verified: true, hd: COMPANY_DOMAIN, name: `Riley Member${seq}`, given_name: "Riley", family_name: `Member${seq}`, ...extra };
};

async function signIn(claims) {
  const start = await fetch(`${t.base}/api/survey/employee/auth/google/start`, { redirect: "manual" });
  const to = new URL(start.headers.get("location"));
  const code = google.issueCode({ challenge: to.searchParams.get("code_challenge"), nonce: to.searchParams.get("nonce"), claims });
  const cb = await fetch(`${t.base}/api/survey/employee/auth/google/callback?code=${code}&state=${encodeURIComponent(to.searchParams.get("state"))}`, {
    redirect: "manual",
    headers: { Cookie: `${EMPLOYEE_OAUTH_COOKIE}=${encodeURIComponent(cookieValue(start, EMPLOYEE_OAUTH_COOKIE))}` },
  });
  const cookie = `${EMPLOYEE_SESSION_COOKIE}=${encodeURIComponent(cookieValue(cb, EMPLOYEE_SESSION_COOKIE))}`;
  const me = await (await fetch(`${t.base}/api/survey/employee/me`, { headers: { Cookie: cookie } })).json();
  return { cookie, csrf: me.csrfToken, me, location: cb.headers.get("location") };
}

async function emp(method, path, { cookie, csrf, body, form } = {}) {
  const res = await fetch(`${t.base}/api/survey/employee${path}`, {
    method,
    headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { "X-CSRF-Token": csrf } : {}) },
    body: form || (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const type = res.headers.get("content-type") || "";
  const data = type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
  return { status: res.status, data, headers: res.headers };
}

const photoForm = (bytes, type = "image/png", filename = "photo.png") => {
  const f = new FormData();
  f.append("photo", new Blob([bytes], { type }), filename);
  return f;
};

// A real 2×2 PNG with a text chunk holding "secret-location" (must be removed).
function png({ secret = "secret-location" } = {}) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0);
  ihdr.writeUInt32BE(2, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.from([0, 255, 0, 0, 0, 0, 255, 0, 0, 0, 0, 255, 255, 255, 255]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("tEXt", Buffer.from(`Comment\0${secret}`, "latin1")),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// A small baseline JPEG with an EXIF (APP1) segment holding "GPS-SECRET" (must be removed).
function jpeg() {
  // A genuine 4×4 baseline JPEG (generated with Pillow).
  const minimal = Buffer.from(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAEAAQDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDxyiiivqT5w//Z",
    "base64"
  );
  const payload = Buffer.from("Exif\0\0GPS-SECRET-51.5074N", "latin1");
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), Buffer.from([0, payload.length + 2]), payload]);
  return Buffer.concat([minimal.subarray(0, 2), app1, minimal.subarray(2)]);
}

const photoFiles = () => mongoose.connection.db.collection("survey_employee_photos.files");

// ---------------------------------------------------------------- tests

describe("My Profile access", () => {
  test("profile APIs need an employee session; changes need the CSRF token", async () => {
    for (const [m, p] of [["GET", "/profile"], ["PUT", "/profile"], ["POST", "/profile/photo"], ["DELETE", "/profile/photo"], ["GET", "/profile/photo"]]) {
      assert.equal((await emp(m, p, { body: m === "PUT" ? {} : undefined })).status, 401, `${m} ${p}`);
    }
    const s = await signIn(staff());
    assert.equal((await emp("PUT", "/profile", { cookie: s.cookie, body: { firstName: "A", lastName: "B" } })).data.code, "CSRF_REJECTED");
    assert.equal((await emp("POST", "/profile/photo", { cookie: s.cookie, form: photoForm(png()) })).data.code, "CSRF_REJECTED");
  });

  test("sign-in redirects with a one-time greeting flag and no identity in the URL", async () => {
    const who = staff();
    const s = await signIn(who);
    assert.equal(s.location, "https://employee.site.test/?signed_in=1");
    assert.ok(!s.location.includes(who.email) && !s.location.includes("Riley"));
  });
});

describe("profile data", () => {
  test("starts from the verified Google identity; the company email is read-only", async () => {
    const who = staff();
    const s = await signIn(who);
    const { profile } = (await emp("GET", "/profile", s)).data;
    assert.equal(profile.firstName, "Riley");
    assert.equal(profile.lastName, who.family_name);
    assert.equal(profile.email, who.email);
    assert.equal(profile.emailVerified, true);
    assert.equal(profile.photoUrl, null);
    assert.equal(profile.dateOfBirth, "");
  });

  test("saved changes persist after sign-out and sign-in; date of birth is encrypted at rest", async () => {
    const who = staff();
    const s = await signIn(who);
    const body = { firstName: "Jordan", lastName: "Avery-Lee", dateOfBirth: "1990-04-12", designation: "Clinical Supervisor", about: "Ten years in community mental health.", linkedinUrl: "https://www.linkedin.com/in/jordan-avery" };
    const saved = await emp("PUT", "/profile", { ...s, body });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    assert.equal(saved.data.profile.displayName, "Jordan Avery-Lee");
    assert.ok(await AuditLog.exists({ action: "employee.profile_updated" }));
    await emp("POST", "/auth/logout", s);
    const again = await signIn(who);
    const { profile } = (await emp("GET", "/profile", again)).data;
    for (const [k, v] of Object.entries(body)) assert.equal(profile[k], v, k);
    assert.equal(again.me.employee.displayName, "Jordan Avery-Lee", "header uses the profile name");
    assert.equal(again.me.employee.name, who.name, "the verified Google name is kept");
    const raw = await EmployeeAccount.findOne({ googleSub: who.sub }).select("+profileDobEnc").lean();
    assert.ok(raw.profileDobEnc.startsWith("v1:") && !JSON.stringify(raw).includes("1990-04-12"));
    assert.equal(raw.profile.firstName, "Jordan", "Google names don't overwrite the employee's edits");
  });

  test("invalid values are refused with field messages; nothing is saved", async () => {
    const s = await signIn(staff());
    const ok = { firstName: "Sam", lastName: "Lee" };
    const cases = [
      [{ linkedinUrl: "http://www.linkedin.com/in/sam" }, "linkedinUrl"],
      [{ linkedinUrl: "https://linkedin.com.evil.example/in/sam" }, "linkedinUrl"],
      [{ linkedinUrl: "javascript:alert(1)" }, "linkedinUrl"],
      [{ linkedinUrl: "https://www.example.com/in/sam" }, "linkedinUrl"],
      [{ dateOfBirth: "2999-01-01" }, "dateOfBirth"],
      [{ dateOfBirth: "2001-02-30" }, "dateOfBirth"],
      [{ dateOfBirth: "12/04/1990" }, "dateOfBirth"],
      [{ dateOfBirth: new Date().toISOString().slice(0, 10) }, "dateOfBirth"],
      [{ firstName: "" }, "firstName"],
      [{ lastName: "<script>" }, "lastName"],
      [{ about: "x".repeat(1001) }, "about"],
    ];
    for (const [patch, field] of cases) {
      const r = await emp("PUT", "/profile", { ...s, body: { ...ok, ...patch } });
      assert.equal(r.status, 400, JSON.stringify(patch));
      assert.ok(r.data.errors?.[field], `${field}: ${JSON.stringify(r.data)}`);
    }
    for (const accepted of ["https://linkedin.com/in/sam-lee-123", "https://uk.linkedin.com/in/sam/", "https://www.linkedin.com/company/dove-health"]) {
      assert.equal((await emp("PUT", "/profile", { ...s, body: { ...ok, linkedinUrl: accepted } })).status, 200, accepted);
    }
  });

  test("the company email, Google identity and record id can't be changed", async () => {
    const who = staff();
    const s = await signIn(who);
    const before = await EmployeeAccount.findOne({ googleSub: who.sub }).select("+emailEnc").lean();
    for (const extra of [{ email: `boss@${COMPANY_DOMAIN}` }, { googleSub: "someone-else" }, { _id: "000000000000000000000000" }, { employee: "x" }, { name: "Admin" }, { domain: "gmail.com" }]) {
      const r = await emp("PUT", "/profile", { ...s, body: { firstName: "Sam", lastName: "Lee", ...extra } });
      assert.equal(r.status, 400, JSON.stringify(extra));
    }
    const after = await EmployeeAccount.findOne({ googleSub: who.sub }).select("+emailEnc").lean();
    assert.equal(after.emailEnc, before.emailEnc);
    assert.equal(after.name, before.name);
    assert.equal(after.googleSub, who.sub);
  });
});

describe("profile photo", () => {
  test("a PNG is stored in GridFS (not base64), metadata removed, served only to its owner", async () => {
    const who = staff();
    const s = await signIn(who);
    const up = await emp("POST", "/profile/photo", { ...s, form: photoForm(png()) });
    assert.equal(up.status, 201, JSON.stringify(up.data));
    assert.match(up.data.profile.photoUrl, /^\/api\/survey\/employee\/profile\/photo\?v=\d+$/);
    const got = await emp("GET", "/profile/photo", s);
    assert.equal(got.status, 200);
    assert.equal(got.headers.get("content-type"), "image/png");
    assert.equal(got.headers.get("x-content-type-options"), "nosniff");
    assert.equal(got.headers.get("cache-control"), "no-store");
    assert.ok(got.data.subarray(0, 8).equals(png().subarray(0, 8)), "still a PNG");
    assert.ok(!got.data.includes(Buffer.from("secret-location")), "text metadata removed");
    assert.ok(got.data.includes(Buffer.from("IDAT")), "image data kept");
    const doc = await EmployeeAccount.findOne({ googleSub: who.sub }).lean();
    assert.ok(doc.profile.photo.fileId);
    assert.ok(!JSON.stringify(doc).includes("data:image") && JSON.stringify(doc).length < 5000, "no image data in the account document");
    assert.equal(await photoFiles().countDocuments({ "metadata.employee": doc._id }), 1);
    assert.equal((await emp("GET", "/me", s)).data.employee.photoUrl, up.data.profile.photoUrl, "shown in the header");
  });

  test("JPEG EXIF (e.g. GPS) is stripped; replacing a photo deletes the old file", async () => {
    const who = staff();
    const s = await signIn(who);
    assert.equal((await emp("POST", "/profile/photo", { ...s, form: photoForm(png()) })).status, 201);
    const second = await emp("POST", "/profile/photo", { ...s, form: photoForm(jpeg(), "image/jpeg", "me.jpg") });
    assert.equal(second.status, 201, JSON.stringify(second.data));
    const got = await emp("GET", "/profile/photo", s);
    assert.equal(got.headers.get("content-type"), "image/jpeg");
    assert.ok(got.data[0] === 0xff && got.data[1] === 0xd8);
    assert.ok(!got.data.includes(Buffer.from("GPS-SECRET")), "EXIF removed");
    const doc = await EmployeeAccount.findOne({ googleSub: who.sub }).lean();
    assert.equal(await photoFiles().countDocuments({ "metadata.employee": doc._id }), 1, "only the current photo is kept");
    assert.equal((await emp("DELETE", "/profile/photo", s)).data.profile.photoUrl, null);
    assert.equal(await photoFiles().countDocuments({ "metadata.employee": doc._id }), 0);
    assert.equal((await emp("GET", "/profile/photo", s)).status, 404);
  });

  test("files are checked by content and size, not by the name or type the browser claims", async () => {
    const s = await signIn(staff());
    const rejects = [
      [Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>"), "image/svg+xml", "a.svg", 400],
      [Buffer.from("<html><script>alert(1)</script></html>"), "image/png", "fake.png", 400],
      [Buffer.from("GIF89a....................."), "image/gif", "a.gif", 400],
      [Buffer.concat([png().subarray(0, 40)]), "image/png", "truncated.png", 400],
      [Buffer.alloc(2 * 1024 * 1024 + 10, 1), "image/png", "huge.png", 413],
    ];
    for (const [bytes, type, name, status] of rejects) {
      const r = await emp("POST", "/profile/photo", { ...s, form: photoForm(bytes, type, name) });
      assert.equal(r.status, status, name);
    }
    const twoFiles = new FormData();
    twoFiles.append("photo", new Blob([png()], { type: "image/png" }), "a.png");
    twoFiles.append("photo", new Blob([png()], { type: "image/png" }), "b.png");
    assert.equal((await emp("POST", "/profile/photo", { ...s, form: twoFiles })).status, 400);
    assert.equal((await emp("GET", "/profile", s)).data.profile.photoUrl, null, "nothing was stored");
  });
});

describe("profile isolation", () => {
  test("an employee only ever sees and changes their own profile and photo", async () => {
    const a = await signIn(staff({ given_name: "Alex", family_name: "Owner" }));
    const b = await signIn(staff({ given_name: "Blair", family_name: "Other" }));
    await emp("PUT", "/profile", { ...a, body: { firstName: "Alex", lastName: "Owner", designation: "Therapist", dateOfBirth: "1985-01-01" } });
    await emp("POST", "/profile/photo", { ...a, form: photoForm(png()) });
    const bView = (await emp("GET", "/profile", b)).data.profile;
    assert.equal(bView.firstName, "Blair");
    assert.ok(!JSON.stringify(bView).includes("Therapist") && !JSON.stringify(bView).includes("1985"));
    assert.equal((await emp("GET", "/profile/photo", b)).status, 404, "B can't fetch A's photo");
    await emp("PUT", "/profile", { ...b, body: { firstName: "Blair", lastName: "Other", designation: "Nurse" } });
    assert.equal((await emp("GET", "/profile", a)).data.profile.designation, "Therapist", "A unchanged");
    // There is no route that takes an employee id.
    const aId = String((await EmployeeAccount.findOne({ "profile.firstName": "Alex" }).lean())._id);
    for (const p of [`/profile/${aId}`, `/profile/photo/${aId}`, `/profiles/${aId}`]) {
      assert.equal((await emp("GET", p, b)).status, 404, p);
    }
    // Super Admin and public routes don't expose profiles either.
    assert.equal((await fetch(`${t.base}/api/survey/admin/employee-portal/employees`)).status, 401);
    assert.equal((await fetch(`${t.base}/api/survey/public/surveys/client`)).status, 200);
  });
});
