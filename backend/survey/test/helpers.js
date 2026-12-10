// Shared test harness: in-memory MongoDB + the real Express app on a random port.
import crypto from "node:crypto";

process.env.NODE_ENV = "test";
process.env.SURVEY_JWT_SECRET = crypto.randomBytes(48).toString("hex");
process.env.SURVEY_DATA_ENCRYPTION_KEY = crypto.randomBytes(32).toString("base64");
process.env.SURVEY_DATA_HASH_KEY = crypto.randomBytes(32).toString("base64");
process.env.SURVEY_EMAIL_TRANSPORT = "memory";
process.env.SURVEY_SCHEDULER_ENABLED = "false";
process.env.SURVEY_PUBLIC_URL = "https://site.test/survey";
process.env.RESEND_WEBHOOK_SECRET = `whsec_${crypto.randomBytes(24).toString("base64")}`;
process.env.SURVEY_MAX_LOGIN_ATTEMPTS = "5";
// Existing website settings, set explicitly so tests never pick up real values:
// an empty Resend key guarantees the website's mailer cannot send anything.
process.env.RESEND_API_KEY = "";
process.env.ADMIN_USER = "site-admin-test";
process.env.ADMIN_PASS = "site-admin-pass-test-123";
process.env.ADMIN_EMAIL = "admin@test.invalid";
process.env.RECEIVER_EMAIL = "receiver@test.invalid";
process.env.EMPLOYEE_PORTAL_PASSWORD = "employee-portal-test-pass";
process.env.EMPLOYEE_ACCESS_MAX_FAILS = "5";

const { MongoMemoryServer } = await import("mongodb-memory-server-core");
const { default: mongoose } = await import("mongoose");
const { createApp } = await import("../../app.js");
const { initSurvey } = await import("../index.js");

export async function startTestServer() {
  const mongo = await MongoMemoryServer.create(
    process.env.MONGOMS_SYSTEM_BINARY ? {} : { binary: { version: "8.2.6" } }
  );
  await mongoose.connect(mongo.getUri());
  await initSurvey({ scheduler: false });
  // Make sure unique indexes exist before tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  async function api(method, path, { token, body, headers = {}, raw } = {}) {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined && !raw ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const type = res.headers.get("content-type") || "";
    const data = type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers };
  }

  async function close() {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongo.stop();
  }

  return { base, api, close, mongoUri: mongo.getUri() };
}
