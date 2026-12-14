// The Admin Panel and the website content tool's environment credentials.
//
// The Admin Panel reads no credential from the environment: its first Super Admin is created
// once, directly in MongoDB, with `npm run seed:super-admin` (scripts/seed-super-admin.js),
// and every account signs in with a bcrypt hash stored there.
//
// ADMIN_USER / ADMIN_PASS belong to the website content tool only (x-admin-user / x-admin-pass:
// middleware/authEnv.js). The Admin Panel never signs anyone in with them and never stores them.
// ADMIN_PASS is read here for one purpose: to refuse it as a Super Admin password (seed script,
// password change, reset), so the two credentials stay independent. Values are never logged,
// returned or stored. (ADMIN_EMAIL is the website's notification inbox; the Admin Panel doesn't
// use it.)

import crypto from "node:crypto";

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const normaliseEmail = (value) => String(value || "").trim().toLowerCase();

// Constant-time comparison of two strings of any length.
function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a ?? "")).digest();
  const hb = crypto.createHash("sha256").update(String(b ?? "")).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// True when `password` is the website content tool's ADMIN_PASS.
export function isWebsiteToolPassword(password) {
  const site = process.env.ADMIN_PASS || "";
  return !!site && !!password && safeEqual(password, site);
}
