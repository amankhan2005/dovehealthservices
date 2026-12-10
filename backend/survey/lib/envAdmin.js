// The Super Admin's sign-in credentials come ONLY from the server environment:
//
//   ADMIN_EMAIL  sign-in email (also the main website's notification inbox)
//   ADMIN_PASS   sign-in password (also the website content tool's x-admin-pass)
//
// They are read at request time, compared in constant time, and never sent to the browser,
// written to the database, logged or included in error messages. MongoDB keeps only a
// password-free profile for that email (created automatically at first sign-in), which
// anchors sessions, lockout, two-factor sign-in and the audit log.

import crypto from "node:crypto";
import { config } from "../config.js";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Stored in place of a password hash: never a valid bcrypt hash, so it can't match anything.
export const ENV_MANAGED_PASSWORD = "!env-managed: ADMIN_PASS";

export const normaliseEmail = (value) => String(value || "").trim().toLowerCase();

export function envAdmin() {
  const email = normaliseEmail(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_PASS || "";
  const problems = [];
  if (!email) problems.push("ADMIN_EMAIL is not set");
  else if (!EMAIL_RE.test(email)) problems.push("ADMIN_EMAIL is not a valid email address");
  if (!password) problems.push("ADMIN_PASS is not set");
  else if (password.length < config.minPasswordLength) problems.push(`ADMIN_PASS must be at least ${config.minPasswordLength} characters`);
  return { email, password, ok: problems.length === 0, problems };
}

// Constant-time comparison of two strings of any length (hash first, then compare).
export function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a ?? "")).digest();
  const hb = crypto.createHash("sha256").update(String(b ?? "")).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Both values are always compared, so timing doesn't reveal which one was wrong.
export function checkEnvCredentials(email, password) {
  const env = envAdmin();
  if (!env.ok) return { configured: false, emailOk: false, ok: false, env };
  const emailOk = safeEqual(normaliseEmail(email), env.email);
  const passwordOk = safeEqual(String(password ?? ""), env.password);
  return { configured: true, emailOk, ok: emailOk && passwordOk, env };
}

export function checkEnvPassword(password) {
  const env = envAdmin();
  return env.ok && safeEqual(String(password ?? ""), env.password);
}

// A one-way fingerprint of the current credentials, stored with each session: changing
// ADMIN_EMAIL or ADMIN_PASS in Render ends every existing session.
export function credentialTag() {
  const env = envAdmin();
  if (!env.ok) return null;
  return crypto.createHmac("sha256", config.jwtSecret).update(`admin-credentials\n${env.email}\n${env.password}`).digest("base64url").slice(0, 32);
}

// Server-side configuration error, logged once per distinct problem: names only, never values.
let lastWarning = "";
export function warnIfMisconfigured() {
  const env = envAdmin();
  const warning = env.ok ? "" : env.problems.join("; ");
  if (warning && warning !== lastWarning) {
    console.error(`[survey] Super Admin sign-in is disabled: ${warning}. Set ADMIN_EMAIL and ADMIN_PASS in the server environment.`);
  }
  lastWarning = warning;
  return env.ok;
}
