// Admin Panel accounts: the one-time Super Admin seed, removal of an old Super Admin record,
// sign-in eligibility, session fingerprints, and Super Admin provisioning of Admin / Manager
// accounts from employees.

import crypto from "node:crypto";
import { config } from "../config.js";
import { AdminPasswordReset, AdminSession, AdminUser, AuditLog, EmployeeAccount } from "../models/index.js";
import { ASSIGNABLE_ROLES, AUTH_VERSION, ROLES } from "../models/AdminUser.js";
import { decrypt } from "../lib/crypto.js";
import { parseEmail } from "../lib/employeeIdentity.js";
import { EMAIL_RE, isWebsiteToolPassword, normaliseEmail } from "../lib/envAdmin.js";
import { conflict, escapeHtml, HttpError, notFound } from "../lib/http.js";
import { generateTemporaryPassword, hashPassword, isPasswordHash, passwordPolicyErrors, verifyPassword } from "../lib/passwords.js";
import { maskEmail } from "../lib/mask.js";
import { ROLE_LABELS } from "../lib/permissions.js";
import { EmailError, sendEmail } from "./mailer.js";
import { audit } from "./audit.js";
import { clearLoginThrottle } from "./loginThrottle.js";

// Marks the one Super Admin account; unique, so there can never be two. (The value predates the
// seed script and is kept so that existing records still match.)
export const BOOTSTRAP_KEY = "env-super-admin";
// Where the Super Admin's current temporary password came from (AdminUser.tempPasswordSource).
export const SEED_SOURCE = "seed-script";
export const CLI_SOURCE = "cli";
const NO_PASSWORD = "!no-password";
const SENDING_STALE_MS = 2 * 60_000;

// The legacy `active` flag is kept in step with status for older deployments (rollback).
export const statusFields = (status) => ({ status, active: status !== "disabled" });

// Fingerprint of the account's current password hash, stored with each session. Any change of
// password (self-service, temporary password, CLI reset) ends every existing session.
export function sessionTag(user) {
  return crypto.createHmac("sha256", config.jwtSecret).update(`admin-session\n${user._id}\n${user.passwordHash || ""}`).digest("base64url").slice(0, 32);
}

export function revokeSessions(userId, { except } = {}) {
  const filter = { user: userId, revokedAt: null, ...(except ? { _id: { $ne: except } } : {}) };
  return AdminSession.updateMany(filter, { $set: { revokedAt: new Date(), reauthTokenHash: null, reauthUntil: null } });
}

// ---------------------------------------------------------------- sign-in eligibility

const refuse = (status, code, message) => ({ status, code, message });
export const GENERIC_LOGIN_ERROR = "Email or password is incorrect.";

// Why this account can't use the Admin Panel right now (null = it can). Checked after the
// password at sign-in, and on every request with a session. Only `generic` problems are
// indistinguishable from a wrong password; the others are shown once the password was right.
export async function accessProblem(user, now = new Date()) {
  if (!user || user.authVersion !== AUTH_VERSION || !ROLES.includes(user.role)) return refuse(401, "", GENERIC_LOGIN_ERROR);
  if (user.status === "disabled") return refuse(403, "ACCOUNT_DISABLED", "This account is disabled. Contact a Super Admin.");
  if (user.mustChangePassword && !(user.tempPasswordExpiresAt && user.tempPasswordExpiresAt > now)) {
    return refuse(401, "TEMP_PASSWORD_EXPIRED", "Your temporary password has expired. Ask a Super Admin to send you a new one.");
  }
  if (user.status === "pending" && !user.mustChangePassword) return refuse(401, "", GENERIC_LOGIN_ERROR);
  // An account made from an employee ends when that employee's portal access is switched off.
  if (user.employee) {
    const employee = await EmployeeAccount.findById(user.employee).select("active").lean();
    if (!employee?.active) return refuse(403, "ACCOUNT_DISABLED", "This account is disabled. Contact a Super Admin.");
  }
  return null;
}

// ---------------------------------------------------------------- passwords

// Policy check for a new password, plus one rule for Super Admins: never the website content
// tool's ADMIN_PASS, so the two credentials stay independent. (Only for Super Admins: for
// anyone else the answer would tell them whether a guess is the website tool's password.)
export function newPasswordProblems(password, user) {
  const policy = passwordPolicyErrors(password, { email: user.email, name: user.name });
  if (policy) return policy;
  if (user.role === "super_admin" && isWebsiteToolPassword(password)) {
    return { newPassword: "Don't reuse the website content tool's password (ADMIN_PASS): the Admin Panel needs its own." };
  }
  return null;
}

// ---------------------------------------------------------------- the Super Admin

// The one Super Admin is created once, directly in MongoDB, with `npm run seed:super-admin`
// (scripts/seed-super-admin.js → seedSuperAdmin). Nothing is created from the environment.

export class SeedError extends Error {}

// A password nobody can sign in with: none at all (the placeholder a rollback to the ENV-based
// version leaves), or the website content tool's ADMIN_PASS.
async function superAdminNeedsPassword(user) {
  if (!isPasswordHash(user.passwordHash)) return "no_password";
  if (process.env.ADMIN_PASS && (await verifyPassword(process.env.ADMIN_PASS, user.passwordHash))) return "website_tool_password";
  return null;
}

export function existingSuperAdmin() {
  return AdminUser.findOne({ authVersion: AUTH_VERSION, role: "super_admin" }).select("email status mustChangePassword tempPasswordExpiresAt").lean();
}

// Older Super Admin records (the previous, env-based version's profile: no authVersion, no
// password). They can't sign in and are never reused: not by the seed script, not when an
// employee is given an account. npm run survey:remove-old-super-admin deletes one.
export function olderSuperAdminRecords() {
  return AdminUser.find({ role: "super_admin", authVersion: { $ne: AUTH_VERSION } }).select("email").lean();
}

// Checks the seed input without changing anything. Returns a message, or null.
export async function seedProblem({ email, name, password }) {
  const clean = seedIdentity({ email, name });
  if (!EMAIL_RE.test(clean.email) || clean.email.length > 254) return "Enter a valid email address.";
  const taken = await AdminUser.findOne({ email: clean.email }).select("role authVersion").lean();
  if (taken && taken.authVersion === AUTH_VERSION) return `${clean.email} already has ${taken.role === "admin" ? "an Admin" : `a ${ROLE_LABELS[taken.role] || taken.role}`} account. Use a different email for the Super Admin.`;
  // Records from earlier versions are never reused or upgraded: the new Super Admin is always a
  // fresh account, with nothing carried over (no 2FA, history or id).
  if (taken && taken.role === "super_admin") return `${clean.email} belongs to the previous version's Super Admin record, which is never reused. Use a different email, or delete that record first with npm run survey:remove-old-super-admin.`;
  if (taken) return `${clean.email} belongs to an Admin Panel record from an earlier version, which is never reused. Use a different email for the Super Admin.`;
  if (password !== undefined) {
    const problem = newPasswordProblems(password, { role: "super_admin", ...clean });
    if (problem) return problem.newPassword;
  }
  return null;
}

function seedIdentity({ email, name }) {
  return { email: normaliseEmail(email), name: String(name || "").trim().replace(/\s+/g, " ").slice(0, 120) || "Super Admin" };
}

// Creates the Admin Panel's Super Admin: always a NEW account (never an older record reused or
// upgraded). Idempotent: once a Super Admin exists, nothing is changed — not its password,
// two-factor set-up or history — whatever email is given, and two runs at the same moment still
// make only one (bootstrapKey is unique). The email must not belong to any existing record. The
// password must meet the policy and must not be the website tool's ADMIN_PASS. Only its bcrypt
// hash is stored, as a TEMPORARY password: valid for tempPasswordHours, and it must be changed at
// the first sign-in. Two-factor sign-in starts off. Permissions come from the role
// (lib/permissions.js).
export async function seedSuperAdmin({ email, name, password }) {
  const existing = await existingSuperAdmin();
  if (existing) return { action: "exists", email: existing.email, status: existing.status };
  const problem = await seedProblem({ email, name, password });
  if (problem) throw new SeedError(`${problem} Nothing was changed.`);
  const clean = seedIdentity({ email, name });

  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.adminAccounts.tempPasswordHours * 3600_000);
  const fields = {
    ...statusFields("pending"),
    role: "super_admin",
    authVersion: AUTH_VERSION,
    bootstrapKey: BOOTSTRAP_KEY,
    passwordHash: await hashPassword(password),
    mustChangePassword: true,
    tempPasswordExpiresAt: expiresAt,
    tempPasswordSource: SEED_SOURCE,
    passwordChangedAt: now,
    activatedAt: null,
    failedLoginCount: 0,
    lockedUntil: null,
  };
  let user;
  try {
    user = await AdminUser.create({ name: clean.name, email: clean.email, ...fields });
  } catch (err) {
    if (err?.code !== 11000) throw err;
    const raced = await existingSuperAdmin();
    if (raced) return { action: "exists", email: raced.email, status: raced.status };
    throw new SeedError(`${clean.email} already belongs to another Admin Panel record. Nothing was changed.`);
  }
  await clearLoginThrottle(clean.email);
  await AuditLog.create({ action: "auth.super_admin_seeded", actor: user._id, actorEmail: "cli", targetType: "admin_user", targetId: String(user._id), details: { mode: "created" } });
  return { action: "created", email: user.email, status: user.status, expiresAt, id: String(user._id) };
}

// ---------------------------------------------------------------- removing an old Super Admin

// For npm run survey:remove-old-super-admin. Never used by the API.
export class RemovalError extends Error {}

// Every Super Admin record, of any version, with what removing it would affect. Read-only.
export async function superAdminRecords() {
  const now = new Date();
  const users = await AdminUser.find({ role: "super_admin" }).select("email status active authVersion totpEnabled createdAt lastLoginAt").sort({ createdAt: 1 }).lean();
  return Promise.all(
    users.map(async (u) => ({
      id: String(u._id),
      email: u.email,
      kind: u.authVersion === AUTH_VERSION ? "current" : "previous",
      status: u.authVersion === AUTH_VERSION ? u.status : "can't sign in",
      twoFactor: !!u.totpEnabled,
      createdAt: u.createdAt || null,
      lastLoginAt: u.lastLoginAt || null,
      openSessions: await AdminSession.countDocuments({ user: u._id, revokedAt: null, expiresAt: { $gt: now } }),
      unusedResetLinks: await AdminPasswordReset.countDocuments({ user: u._id, usedAt: null }),
    }))
  );
}

// Permanently deletes ONE Super Admin record, chosen by its exact email (and, from the command,
// the id that was listed, so a record that changed in between is never hit):
//   - its sessions end (kept, marked revoked: anyone signed in as it is signed out at once);
//   - its unused password-reset links are deleted (one-time credentials);
//   - its sign-in throttle entries are deleted;
//   - the account record is deleted — with its password hash, encrypted 2FA secret and recovery
//     codes, so its authenticator-app entry stops working for good.
// Nothing else changes: the audit history (which names the account by id and email) and every
// record that refers to it (createdBy, updatedBy …) are kept as they are; one audit entry is added.
// Other accounts, and every other collection, are untouched.
export async function removeSuperAdmin({ email, expectedId } = {}) {
  const clean = normaliseEmail(email);
  const user = await AdminUser.findOne({ email: clean, role: "super_admin" }).select("email authVersion totpEnabled").lean();
  if (!user || (expectedId && String(user._id) !== String(expectedId))) {
    throw new RemovalError(`No Super Admin record with the email ${clean || "(empty)"}. Nothing was changed.`);
  }
  const sessions = await revokeSessions(user._id);
  const resets = await AdminPasswordReset.deleteMany({ user: user._id, usedAt: null });
  const throttle = await clearLoginThrottle(user.email);
  const removed = await AdminUser.deleteOne({ _id: user._id, email: user.email, role: "super_admin" });
  if (removed.deletedCount !== 1) throw new RemovalError("The record changed while it was being removed. Nothing more was changed; run the command again.");
  const result = {
    email: user.email,
    kind: user.authVersion === AUTH_VERSION ? "current" : "previous",
    twoFactorWasOn: !!user.totpEnabled,
    sessionsEnded: sessions.modifiedCount,
    resetLinksRemoved: resets.deletedCount,
    throttleEntriesRemoved: throttle.deletedCount,
  };
  await AuditLog.create({
    action: "admin_user.super_admin_removed",
    actorEmail: "cli",
    targetType: "admin_user",
    targetId: String(user._id),
    details: { email: maskEmail(user.email), kind: result.kind, twoFactorWasOn: result.twoFactorWasOn, sessionsEnded: result.sessionsEnded, resetLinksRemoved: result.resetLinksRemoved, throttleEntriesRemoved: result.throttleEntriesRemoved },
  });
  return result;
}

// Gives the Super Admin a new TEMPORARY password (the break-glass CLI): valid for
// tempPasswordHours, must be changed at the next sign-in, ends every session. Keeps the
// account's id, status, two-factor set-up and history.
export async function armSuperAdmin(user, password, { source }) {
  const now = new Date();
  await AdminUser.updateOne(
    { _id: user._id },
    {
      $set: {
        ...statusFields(user.activatedAt ? "active" : "pending"),
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        tempPasswordExpiresAt: new Date(now.getTime() + config.adminAccounts.tempPasswordHours * 3600_000),
        tempPasswordSource: source,
        passwordChangedAt: now,
        failedLoginCount: 0,
        lockedUntil: null,
      },
    }
  );
  await revokeSessions(user._id);
  await clearLoginThrottle(user.email);
}

// Start-up check (initSurvey). Creates nothing and reads no Admin Panel credential from the
// environment; never logs a value.
//   - No Super Admin yet → a warning naming the one-time seed command.
//   - The Super Admin's password is the website tool's ADMIN_PASS → switched off at once (its
//     sessions end), so the two credentials can never open the same door.
//   - No usable password (after a rollback to the ENV-based version) → an error naming the
//     break-glass command.
export async function checkSuperAdmin({ log = console } = {}) {
  const user = await AdminUser.findOne({ authVersion: AUTH_VERSION, role: "super_admin" }).select("+passwordHash").lean();
  if (!user) {
    (log.warn || log.log).call(log, "[admin] No Super Admin account exists yet. Create it once from a shell on the server: npm run seed:super-admin");
    return { superAdmin: false };
  }
  const problem = await superAdminNeedsPassword(user);
  if (problem === "website_tool_password") {
    await AdminUser.updateOne({ _id: user._id }, { $set: { passwordHash: NO_PASSWORD, mustChangePassword: false, tempPasswordExpiresAt: null } });
    await revokeSessions(user._id);
    await AuditLog.create({ action: "auth.super_admin_password_disabled", actor: user._id, actorEmail: "system", targetType: "admin_user", targetId: String(user._id), details: { reason: "website_tool_password" } });
    log.error("[admin] The Super Admin's password was the website content tool's ADMIN_PASS, so it has been switched off. Set a new one from a shell: npm run survey:reset-admin-password -- --email <Super Admin email>");
  } else if (problem === "no_password") {
    log.error("[admin] The Super Admin account has no usable password (for example after a rollback). Set one from a shell: npm run survey:reset-admin-password -- --email <Super Admin email>");
  }
  return { superAdmin: true, problem };
}

// ---------------------------------------------------------------- invitations

export function adminLoginUrl() {
  if (config.adminAccounts.loginUrl) return config.adminAccounts.loginUrl;
  try {
    return `${new URL(config.publicUrl).origin}/admin/login`;
  } catch {
    return "/admin/login";
  }
}

function invitationEmail({ kind, name, email, role, password, expiresAt, loginUrl }) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const roleLabel = ROLE_LABELS[role] || role;
  const expires = new Date(expiresAt).toLocaleString("en-US", { timeZone: config.appointments.timeZone, dateStyle: "long", timeStyle: "short" });
  const subject = kind === "reset" ? "Your Dove Health Admin Panel password was reset" : "Your Dove Health Admin Panel account";
  const intro =
    kind === "reset"
      ? "A Super Admin has reset your Dove Health Admin Panel password. Use the temporary password below to sign in."
      : `A Super Admin has given you ${roleLabel} access to the Dove Health Admin Panel.`;
  const steps = [
    `Open ${loginUrl}`,
    `Sign in with your company email (${email}) and the temporary password.`,
    "Choose your own password when asked. You can't use the Admin Panel until you do.",
  ];
  const text = [
    `Hi ${first},`,
    "",
    intro,
    "",
    `Login email: ${email}`,
    `Temporary password: ${password}`,
    `Role: ${roleLabel}`,
    `Sign-in page: ${loginUrl}`,
    "",
    `The temporary password works once and expires on ${expires} (${config.appointments.timeZone}). After that, ask a Super Admin to send a new one.`,
    "",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    "If you weren't expecting this email, don't sign in, and tell your Super Admin.",
    "— Dove Health",
  ].join("\n");
  const row = (label, value, mono = false) =>
    `<tr><td style="padding:6px 0;color:#5b6878;font-size:14px;width:150px;">${escapeHtml(label)}</td><td style="padding:6px 0;color:#0f2540;font-size:15px;${mono ? "font-family:Menlo,Consolas,monospace;font-weight:700;letter-spacing:0.04em;" : ""}">${escapeHtml(value)}</td></tr>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:#f6f4ef;font-family:Arial,Helvetica,sans-serif;color:#0f2540;">
<div style="max-width:560px;margin:0 auto;padding:32px 20px;">
<div style="background:#ffffff;border:1px solid #e3e0d9;border-radius:12px;padding:28px;">
<h1 style="margin:0 0 12px;font-size:20px;color:#0b4077;">${escapeHtml(subject)}</h1>
<p style="font-size:15px;line-height:1.55;">Hi ${escapeHtml(first)},</p>
<p style="font-size:15px;line-height:1.55;">${escapeHtml(intro)}</p>
<table role="presentation" style="border-collapse:collapse;margin:16px 0;">${row("Login email", email)}${row("Temporary password", password, true)}${row("Role", roleLabel)}</table>
<p style="margin:20px 0;"><a href="${escapeHtml(loginUrl)}" style="background:#0b4077;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;display:inline-block;">Open the Admin Panel</a></p>
<ol style="font-size:14px;line-height:1.6;padding-left:20px;">${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>
<p style="font-size:14px;line-height:1.55;color:#5b6878;">The temporary password works once and expires on ${escapeHtml(expires)} (${escapeHtml(config.appointments.timeZone)}). After that, ask a Super Admin to send a new one.</p>
<p style="font-size:13px;line-height:1.55;color:#5b6878;">If you weren't expecting this email, don't sign in, and tell your Super Admin.</p>
</div></div></body></html>`;
  return { subject, html, text };
}

// Generates a new temporary password and emails it. The password is stored (as a hash) only
// after the email was accepted for delivery, so an invitation that fails leaves no usable
// password behind; a reset that fails leaves the current password unchanged. Never returns,
// logs or stores the password itself.
export async function sendTemporaryPassword(account, { kind, req } = {}) {
  const now = new Date();
  const claimed = await AdminUser.findOneAndUpdate(
    {
      _id: account._id,
      authVersion: AUTH_VERSION,
      status: { $ne: "disabled" },
      $or: [{ "invitation.status": { $ne: "sending" } }, { "invitation.lastAttemptAt": { $lt: new Date(now.getTime() - SENDING_STALE_MS) } }],
    },
    { $set: { "invitation.status": "sending", "invitation.kind": kind, "invitation.lastAttemptAt": now }, $inc: { "invitation.attempts": 1 } },
    { new: true }
  );
  if (!claimed) {
    const fresh = await AdminUser.findById(account._id).lean();
    if (!fresh) throw notFound("Account not found.");
    if (fresh.status === "disabled") throw conflict("This account is disabled. Reactivate it first.");
    throw conflict("An email for this account is being sent right now. Refresh in a moment.");
  }

  const password = generateTemporaryPassword();
  const expiresAt = new Date(now.getTime() + config.adminAccounts.tempPasswordHours * 3600_000);
  const transport = config.adminAccounts.emailTransport;
  try {
    if (transport === "log") {
      throw new EmailError("Email delivery is turned off on this server (log mode), so the temporary password can't be sent. Configure email delivery, then retry.", { retryable: false });
    }
    const message = invitationEmail({ kind, name: claimed.name, email: claimed.email, role: claimed.role, password, expiresAt, loginUrl: adminLoginUrl() });
    await sendEmail({ ...message, to: claimed.email, transport, from: config.adminAccounts.emailFrom, replyTo: "", tags: [{ name: "type", value: `admin_${kind}` }] });
  } catch (err) {
    const error = String(err?.message || "The email could not be sent.").slice(0, 300);
    await AdminUser.updateOne({ _id: claimed._id }, { $set: { "invitation.status": "failed", "invitation.lastError": error } });
    await audit(req, "admin_user.invitation_failed", { targetType: "admin_user", targetId: claimed._id, details: { kind, email: claimed.email } });
    return { sent: false, error };
  }

  await AdminUser.updateOne(
    { _id: claimed._id },
    {
      $set: {
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        tempPasswordExpiresAt: expiresAt,
        failedLoginCount: 0,
        lockedUntil: null,
        "invitation.status": "sent",
        "invitation.sentAt": new Date(),
        "invitation.lastError": "",
      },
    }
  );
  // The new password hash already ends every session (sessionTag); revoke them explicitly too.
  await revokeSessions(claimed._id);
  // A fresh temporary password from a Super Admin also lifts any sign-in block on the account.
  await clearLoginThrottle(claimed.email);
  await audit(req, kind === "reset" ? "admin_user.password_reset" : "admin_user.invitation_sent", { targetType: "admin_user", targetId: claimed._id, details: { email: claimed.email, expiresAt } });
  return { sent: true, expiresAt };
}

// ---------------------------------------------------------------- employees → accounts

// The employee's verified company email (from their Google sign-in), or an error. Only
// addresses on EMPLOYEE_ALLOWED_EMAIL_DOMAINS qualify: never a customer or a public address.
export async function employeeIdentity(employeeId) {
  const employee = await EmployeeAccount.findById(employeeId).select("+emailEnc name profile active domain").lean();
  if (!employee) throw notFound("Employee not found.");
  if (!employee.active) throw conflict("This employee's portal access is switched off. Switch it on in Employee portal first.");
  const parsed = parseEmail(decrypt(employee.emailEnc));
  const allowed = config.employee.allowedDomains;
  if (!parsed || !allowed.length || !allowed.includes(parsed.domain)) {
    throw new HttpError(409, "This employee's email isn't on an approved company domain (EMPLOYEE_ALLOWED_EMAIL_DOMAINS), so it can't be used for an admin account.");
  }
  const profileName = [employee.profile?.firstName, employee.profile?.lastName].filter(Boolean).join(" ").trim();
  return { employee, email: parsed.email, name: (profileName || employee.name || parsed.email).slice(0, 120) };
}

// Super Admin: create (or re-provision a pre-migration Admin-era record for — never the previous
// version's Super Admin record) an Admin / Manager account for an employee and send the invitation. Never creates a second account for the same
// employee or email.
export async function provisionFromEmployee({ employeeId, role, req }) {
  if (!ASSIGNABLE_ROLES.includes(role)) throw new HttpError(400, "Choose Admin or Manager.");
  const { employee, email, name } = await employeeIdentity(employeeId);

  const byEmployee = await AdminUser.findOne({ employee: employee._id }).lean();
  if (byEmployee) throw conflict("This employee already has an admin account. Change its role instead.");
  const byEmail = await AdminUser.findOne({ email }).lean();
  if (byEmail && byEmail.authVersion === AUTH_VERSION) {
    throw conflict(byEmail.role === "super_admin" ? "This email belongs to the Super Admin account." : "An admin account with this email already exists.");
  }
  // The previous version's Super Admin record is never reused, not even as an Admin / Manager.
  if (byEmail && byEmail.role === "super_admin") {
    throw conflict("This email belongs to the previous version's Super Admin record, which is never reused. It can be deleted from a shell with npm run survey:remove-old-super-admin.");
  }

  const fields = {
    name,
    role,
    ...statusFields("pending"),
    authVersion: AUTH_VERSION,
    employee: employee._id,
    passwordHash: NO_PASSWORD,
    mustChangePassword: false,
    tempPasswordExpiresAt: null,
    invitation: { status: "none", kind: "", attempts: 0, lastAttemptAt: null, sentAt: null, lastError: "" },
    activatedAt: null,
    createdBy: req.admin._id,
    roleChangedAt: new Date(),
    roleChangedBy: req.admin._id,
    disabledAt: null,
    failedLoginCount: 0,
    lockedUntil: null,
    // A fresh account: nothing carried over from a pre-migration record with this email.
    totpEnabled: false,
    totpEnabledAt: null,
    totpSecretEnc: null,
    totpPendingEnc: null,
    totpLastStep: -1,
    recoveryCodeHashes: [],
  };
  let account;
  if (byEmail) {
    account = await AdminUser.findOneAndUpdate({ _id: byEmail._id, authVersion: { $ne: AUTH_VERSION } }, { $set: fields }, { new: true });
    if (!account) throw conflict("An admin account with this email already exists.");
    await revokeSessions(account._id);
  } else {
    account = await AdminUser.create({ email, ...fields });
  }
  await audit(req, "admin_user.created", { targetType: "admin_user", targetId: account._id, details: { email, role, employee: String(employee._id), replacedLegacyRecord: !!byEmail } });
  const invitation = await sendTemporaryPassword(account, { kind: "invite", req });
  return { account: await AdminUser.findById(account._id), invitation };
}
