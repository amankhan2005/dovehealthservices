import "./helpers.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { maskEmail, maskPhone, normalisePhone } from "../lib/mask.js";
import { decrypt, emailIndex, encrypt, hashToken, newToken } from "../lib/crypto.js";
import { toCsv } from "../services/exports.js";
import { verifySvixSignature } from "../routes/webhooks.js";
import { extractThemes } from "../lib/themes.js";
import { validateAnswers, ratingSummary } from "../services/responses.js";
import { retryDelayMs } from "../services/campaigns.js";
import { permissionsFor } from "../lib/permissions.js";

test("email masking matches the proposal format", () => {
  assert.equal(maskEmail("abcdefh@gmail.com"), "abc***@gmail.com");
  assert.equal(maskEmail("ab@x.org"), "a***@x.org");
  assert.equal(maskEmail("jane@x.org"), "ja***@x.org");
  assert.equal(maskEmail(""), "");
});

test("phone masking matches the proposal format", () => {
  assert.equal(maskPhone("(410) 555-1234"), "+1 (***) ***-1234");
  assert.equal(maskPhone("+14105551234"), "+1 (***) ***-1234");
  assert.equal(normalisePhone("410-555-1234"), "+14105551234");
});

test("field encryption round-trips and is non-deterministic", () => {
  const a = encrypt("person@example.com");
  const b = encrypt("person@example.com");
  assert.notEqual(a, b);
  assert.ok(!a.includes("person"));
  assert.equal(decrypt(a), "person@example.com");
  assert.throws(() => decrypt(a.replace(/.$/, (c) => (c === "A" ? "B" : "A"))));
  assert.equal(emailIndex("Person@Example.com "), emailIndex("person@example.com"));
});

test("invitation tokens are long, random and stored as hashes", () => {
  const t = newToken();
  assert.ok(t.length >= 43);
  assert.notEqual(t, newToken());
  assert.match(hashToken(t), /^[a-f0-9]{64}$/);
});

test("CSV escapes quotes/newlines and neutralises formulas", () => {
  const csv = toCsv(["a", "b"], [["=SUM(A1)", 'say "hi"\nthere'], ["-5", "+cmd"]]);
  assert.ok(csv.includes(`'=SUM(A1)`));
  assert.ok(csv.includes(`"say ""hi""\nthere"`));
  assert.ok(csv.includes("-5,"));
  assert.ok(csv.includes("'+cmd"));
});

test("Svix webhook signatures are verified", () => {
  const secret = `whsec_${crypto.randomBytes(24).toString("base64")}`;
  const body = JSON.stringify({ type: "email.delivered" });
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.createHmac("sha256", Buffer.from(secret.slice(6), "base64")).update(`msg_1.${ts}.${body}`).digest("base64");
  assert.equal(verifySvixSignature({ id: "msg_1", timestamp: ts, signature: `v1,${sig}`, body, secret }), true);
  assert.equal(verifySvixSignature({ id: "msg_1", timestamp: ts, signature: `v1,${sig}`, body: body + " ", secret }), false);
  assert.equal(verifySvixSignature({ id: "msg_1", timestamp: "1000", signature: `v1,${sig}`, body, secret }), false);
});

test("answer validation enforces types, ranges, options and required fields", () => {
  const qs = [
    { _id: "r1", type: "rating", required: true, category: "A", prompt: "R", version: 1 },
    { _id: "s1", type: "single_choice", required: true, category: "A", prompt: "S", version: 1, options: [{ value: "yes", label: "Yes" }] },
    { _id: "m1", type: "multi_choice", required: false, category: "B", prompt: "M", version: 1, options: [{ value: "x", label: "X" }, { value: "y", label: "Y" }] },
    { _id: "t1", type: "text", required: false, category: "B", prompt: "T", version: 1 },
  ];
  let r = validateAnswers(qs, { r1: 6, s1: "no", m1: ["x", "z"] });
  assert.deepEqual(Object.keys(r.errors).sort(), ["m1", "r1", "s1"]);
  r = validateAnswers(qs, {});
  assert.deepEqual(Object.keys(r.errors).sort(), ["r1", "s1"]);
  r = validateAnswers(qs, { r1: 4, s1: "yes", m1: ["x", "x", "y"], t1: "  hello\u0000 " });
  assert.deepEqual(r.errors, {});
  assert.deepEqual(r.answers.find((a) => a.type === "multi_choice").value, ["x", "y"]);
  assert.equal(r.answers.find((a) => a.type === "text").value, "hello");
  assert.deepEqual(ratingSummary([{ type: "rating", value: 4 }, { type: "rating", value: 3 }]), { ratingAverage: 3.5, ratingCount: 2 });
});

test("themes match on word starts only", () => {
  const out = extractThemes([{ text: "I can relate to this", rating: 4 }, { text: "Staff were late again", rating: 2 }]);
  const scheduling = out.themes.find((t) => t.name === "Scheduling & time");
  assert.equal(scheduling.mentions, 1);
  assert.equal(scheduling.averageRating, 2);
});

test("retry backoff grows; Super Admin is the only role with permissions", () => {
  assert.ok(retryDelayMs(2) > retryDelayMs(1));
  const all = permissionsFor({ role: "super_admin" });
  for (const p of ["contacts:reveal", "users:manage", "audit:read", "reports:export", "campaigns:manage"]) assert.ok(all.includes(p), p);
  // Accounts with a retired role get nothing, whatever their old contact-access flag says.
  assert.deepEqual(permissionsFor({ role: "viewer", contactAccess: true }), []);
  assert.deepEqual(permissionsFor({ role: "hr_admin", contactAccess: true }), []);
  assert.deepEqual(permissionsFor(null), []);
});
