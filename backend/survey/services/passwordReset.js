// Self-service "Forgot password" for Admin Panel accounts.
//
// Request (POST /auth/forgot-password): the API always gives the same answer, whether or not the
// email has an account, and does the work only AFTER answering, so neither the response nor its
// timing reveals which emails exist. For an active account it emails a single-use link valid for
// 15 minutes; earlier unused links stop working. Only the token's SHA-256 hash is stored.
// The token travels in the link's #fragment, so it never reaches server or proxy logs.
//
// Reset (POST /auth/reset-password): the token is consumed atomically (single use), the password
// policy applies, every session of the account ends, and lockout is cleared. Two-factor sign-in,
// if on, is still required at the next sign-in.

import crypto from "node:crypto";
import { config } from "../config.js";
import { AdminPasswordReset, AdminUser, EmployeeAccount } from "../models/index.js";
import { AUTH_VERSION, ROLES } from "../models/AdminUser.js";
import { hashToken } from "../lib/crypto.js";
import { escapeHtml } from "../lib/http.js";
import { adminLoginUrl } from "./adminAccounts.js";
import { audit } from "./audit.js";
import { sendEmail } from "./mailer.js";

export const RESET_MINUTES = 15;
const MAX_REQUESTS_PER_HOUR = 3;

export function resetPageUrl() {
  try {
    return `${new URL(adminLoginUrl()).origin}/admin/reset-password`;
  } catch {
    return "/admin/reset-password";
  }
}

// Accounts that may reset their own password: active, current role, employee (if linked) active.
// Invited accounts that never signed in use their invitation; disabled ones get nothing.
async function eligible(user) {
  if (!user || user.authVersion !== AUTH_VERSION || !ROLES.includes(user.role) || user.status !== "active") return false;
  if (user.employee) {
    const e = await EmployeeAccount.findById(user.employee).select("active").lean();
    if (!e?.active) return false;
  }
  return true;
}

function resetEmail({ name, link }) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const subject = "Reset your Dove Health Admin Panel password";
  const text = [
    `Hi ${first},`,
    "",
    "Someone (hopefully you) asked to reset the password for your Dove Health Admin Panel account.",
    "",
    `Choose a new password here (the link works once, for ${RESET_MINUTES} minutes):`,
    link,
    "",
    "If you didn't ask for this, ignore this email: your password stays the same.",
    "— Dove Health",
  ].join("\n");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:#f6f4ef;font-family:Arial,Helvetica,sans-serif;color:#0f2540;">
<div style="max-width:560px;margin:0 auto;padding:32px 20px;"><div style="background:#ffffff;border:1px solid #e3e0d9;border-radius:12px;padding:28px;">
<h1 style="margin:0 0 12px;font-size:20px;color:#0b4077;">${escapeHtml(subject)}</h1>
<p style="font-size:15px;line-height:1.55;">Hi ${escapeHtml(first)},</p>
<p style="font-size:15px;line-height:1.55;">Someone (hopefully you) asked to reset the password for your Dove Health Admin Panel account.</p>
<p style="margin:20px 0;"><a href="${escapeHtml(link)}" style="background:#0b4077;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;display:inline-block;">Choose a new password</a></p>
<p style="font-size:14px;line-height:1.55;color:#5b6878;">The link works once and expires in ${RESET_MINUTES} minutes. If you didn't ask for this, ignore this email: your password stays the same.</p>
</div></div></body></html>`;
  return { subject, html, text };
}

async function processRequest(email, meta) {
  const req = { ip: meta.ip, headers: { "user-agent": meta.userAgent } };
  const user = await AdminUser.findOne({ email, authVersion: AUTH_VERSION });
  if (!(await eligible(user))) {
    // No actor and no address recorded: the request may be for someone who isn't a user.
    await audit(req, "auth.password_reset_requested", { details: { outcome: "ignored" } });
    return;
  }
  const since = new Date(Date.now() - 3600_000);
  if ((await AdminPasswordReset.countDocuments({ user: user._id, createdAt: { $gte: since } })) >= MAX_REQUESTS_PER_HOUR) {
    await audit(req, "auth.password_reset_requested", { actor: user, details: { outcome: "throttled" } });
    return;
  }
  // Only the newest link works. Older ones are closed (not deleted, so they still count above).
  await AdminPasswordReset.updateMany({ user: user._id, usedAt: null }, { $set: { usedAt: new Date() } });
  const token = crypto.randomBytes(32).toString("base64url");
  const reset = await AdminPasswordReset.create({ user: user._id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000), ip: meta.ip });

  const transport = config.adminAccounts.emailTransport;
  if (transport === "log") {
    // Never print the link: it is a credential. Nothing is sent in log mode.
    await AdminPasswordReset.deleteOne({ _id: reset._id });
    console.log("[admin] Password reset requested, but email delivery is in log mode: nothing was sent.");
    await audit(req, "auth.password_reset_requested", { actor: user, details: { outcome: "not_sent_log_mode" } });
    return;
  }
  try {
    await sendEmail({ ...resetEmail({ name: user.name, link: `${resetPageUrl()}#token=${token}` }), to: user.email, transport, from: config.adminAccounts.emailFrom, replyTo: "", tags: [{ name: "type", value: "admin_password_reset" }] });
  } catch (err) {
    await AdminPasswordReset.deleteOne({ _id: reset._id });
    console.error("[admin] Password reset email failed:", String(err?.message || err).slice(0, 200));
    await audit(req, "auth.password_reset_requested", { actor: user, details: { outcome: "email_failed" } });
    return;
  }
  await audit(req, "auth.password_reset_requested", { actor: user, details: { outcome: "sent", expiresAt: reset.expiresAt } });
}

// Background jobs, so tests can wait for them. Production never awaits them.
const jobs = new Set();
export function waitForResetJobs() {
  return Promise.all([...jobs]);
}

// Returns immediately; the lookup and email happen afterwards.
export function requestPasswordReset(email, meta) {
  const job = new Promise((resolve) => setImmediate(resolve))
    .then(() => processRequest(email, meta))
    .catch((err) => console.error("[admin] Password reset request failed:", String(err?.message || err).slice(0, 200)))
    .finally(() => jobs.delete(job));
  jobs.add(job);
}

// The unused, unexpired reset for this token (and its account), or null.
export async function findReset(token) {
  if (typeof token !== "string" || token.length < 20 || token.length > 200) return null;
  const reset = await AdminPasswordReset.findOne({ tokenHash: hashToken(token), usedAt: null, expiresAt: { $gt: new Date() } }).lean();
  if (!reset) return null;
  const user = await AdminUser.findById(reset.user).select("+passwordHash");
  if (!(await eligible(user))) return null;
  return { reset, user };
}

// Atomically marks the token used; false if it was used (or expired) meanwhile.
export async function consumeReset(reset) {
  const res = await AdminPasswordReset.updateOne({ _id: reset._id, usedAt: null, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } });
  if (res.modifiedCount !== 1) return false;
  await AdminPasswordReset.updateMany({ user: reset.user, usedAt: null }, { $set: { usedAt: new Date() } });
  return true;
}
