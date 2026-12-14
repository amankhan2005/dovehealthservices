// Admin Panel sign-in, sessions, passwords, re-authentication and two-factor sign-in.
//
// Credentials: each person's own MongoDB account (models/AdminUser.js) — bcrypt hash only
// (lib/passwords.js). No environment variable is ever checked here: ADMIN_PASS belongs to the
// website content tool only, and the Super Admin's first, temporary password is set by the
// one-time seed script (npm run seed:super-admin → services/adminAccounts.js).
//
// Sign-in throttling: services/loginThrottle.js (per IP + account, per account, per IP).
//
// Sessions: an HttpOnly, SameSite=Strict, Secure cookie set by the API (never returned in
// a response body, never readable by page scripts) plus a server-side AdminSession record
// (idle + absolute expiry, revocable, tied to the account's current password hash).
// State-changing requests also need the per-session CSRF token (X-CSRF-Token header).
//
// Temporary passwords (new Admin / Manager accounts, resets): sign-in works until they expire,
// but the session can only change the password (requirePasswordCurrent) until it is replaced.

import express from "express";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { z } from "zod";
import { config } from "../config.js";
import { AdminSession, AdminUser } from "../models/index.js";
import { AUTH_VERSION } from "../models/AdminUser.js";
import { ah, badRequest, parse } from "../lib/http.js";
import { decrypt, encrypt } from "../lib/crypto.js";
import { normaliseEmail } from "../lib/envAdmin.js";
import { burnPasswordCheck, hashPassword, PASSWORD_MAX, verifyPassword } from "../lib/passwords.js";
import { permissionsFor } from "../lib/permissions.js";
import { hashRecoveryCode, newRecoveryCodes, newTotpSecret, otpauthUri, verifyTotp } from "../lib/totp.js";
import { forgotPasswordLimiter, loginLimiter, passwordChangeLimiter, reauthLimiter, resetLinkLimiter } from "../middleware/rateLimits.js";
import { adminCsrfValid, clearSessionCookie, csrfTokenFor, presentedAdminSession, requireAdmin, requirePasswordCurrent, setSessionCookie, stepUpHash } from "../middleware/auth.js";
import { accessProblem, GENERIC_LOGIN_ERROR, newPasswordProblems, revokeSessions, sessionTag, statusFields } from "../services/adminAccounts.js";
import { clearLoginFailures, clearLoginThrottle, loginBlocked, recordLoginFailure, THROTTLED_MESSAGE } from "../services/loginThrottle.js";
import { audit, requestMeta } from "../services/audit.js";
import { consumeReset, findReset, requestPasswordReset, RESET_MINUTES } from "../services/passwordReset.js";

const router = express.Router();

const TWO_FACTOR_CHALLENGE_MINUTES = 5;
const AUTH_FIELDS = "+passwordHash +failedLoginCount +lockedUntil +totpSecretEnc +totpLastStep +recoveryCodeHashes";
const GENERIC = { ok: false, message: GENERIC_LOGIN_ERROR };

function lockedResponse(res) {
  return res.status(423).json({
    ok: false,
    message: `This account is temporarily locked after repeated failed attempts. Try again in ${config.lockoutMinutes} minutes.`,
  });
}

const isLocked = (user) => user.lockedUntil && user.lockedUntil > new Date();

// Sign-in blocked by the throttle (or an account lock): one generic answer for every case,
// known or unknown email, so it never reveals whether an account exists.
function throttledResponse(res, retryAfterSeconds = config.lockoutMinutes * 60) {
  res.set("Retry-After", String(retryAfterSeconds));
  return res.status(429).json({ ok: false, code: "SIGN_IN_THROTTLED", message: THROTTLED_MESSAGE });
}

// Wrong passwords given by someone who already passed a step (two-factor codes after the right
// password; the current password when signed in: re-authentication, password change) share one
// counter per account; reaching the limit locks the account and ends all of its sessions.
// Wrong passwords at the sign-in form are counted by services/loginThrottle.js instead, which
// never ends the real user's sessions.
async function recordFailure(user) {
  const failed = (user.failedLoginCount || 0) + 1;
  const update = { failedLoginCount: failed };
  let locked = false;
  if (failed >= config.maxLoginAttempts) {
    update.lockedUntil = new Date(Date.now() + config.lockoutMinutes * 60_000);
    update.failedLoginCount = 0;
    locked = true;
  }
  await AdminUser.updateOne({ _id: user._id }, { $set: update });
  if (locked) await AdminSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  return locked;
}

// Session policy the dashboard shows and acts on. (Named twoFactorPolicy, not
// twoFactorRequired: that name means "enter your code now" in the login response.)
function policy(user) {
  return {
    twoFactorPolicy: config.require2fa,
    twoFactorSetupRequired: config.require2fa && !user.totpEnabled,
    reauthMinutes: config.reauthMinutes,
    sessionIdleMinutes: config.sessionIdleMinutes,
    sessionHours: config.sessionHours,
    passwordChangeRequired: !!user.mustChangePassword,
  };
}

async function startSession(user, req, res, { event = "auth.login" } = {}) {
  await AdminUser.updateOne({ _id: user._id }, { $set: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() } });
  const tokenId = crypto.randomBytes(18).toString("base64url");
  const expiresAt = new Date(Date.now() + config.sessionHours * 3600_000);
  const session = await AdminSession.create({ user: user._id, tokenId, expiresAt, lastSeenAt: new Date(), credentialTag: sessionTag(user), ...requestMeta(req) });
  const token = jwt.sign({ sub: String(user._id), jti: tokenId }, config.jwtSecret, {
    algorithm: "HS256",
    expiresIn: `${config.sessionHours}h`,
    audience: "dove-survey-admin",
    issuer: "dove-survey",
  });
  setSessionCookie(res, token, expiresAt);
  await audit(req, event, { actor: user, details: { twoFactor: !!user.totpEnabled, role: user.role, temporaryPassword: !!user.mustChangePassword } });
  // No session token in the body: only the CSRF token, which is useless without the cookie.
  return res.json({
    ok: true,
    user: user.toSafeJSON(),
    permissions: permissionsFor(user),
    csrfToken: csrfTokenFor(session),
    sessionExpiresAt: expiresAt,
    ...policy(user),
  });
}

// Checks a 6-digit authenticator code, or a one-time recovery code (consumed on use).
async function checkSecondFactor(user, code) {
  const value = String(code || "").trim();
  if (/^\d{6}$/.test(value)) {
    const step = verifyTotp(decrypt(user.totpSecretEnc), value, { lastStep: user.totpLastStep ?? -1 });
    if (step === null) return { ok: false };
    // Atomic: the same code can't be used twice, even by parallel requests.
    const res = await AdminUser.updateOne({ _id: user._id, totpLastStep: { $lt: step } }, { $set: { totpLastStep: step } });
    return { ok: res.modifiedCount === 1, method: "totp" };
  }
  const hash = hashRecoveryCode(value);
  const res = await AdminUser.updateOne({ _id: user._id, recoveryCodeHashes: hash }, { $pull: { recoveryCodeHashes: hash } });
  return { ok: res.modifiedCount === 1, method: "recovery_code" };
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter your email.").max(254),
  password: z.string().min(1, "Enter your password.").max(200),
});

// Refusal after a correct password (disabled account, expired temporary password…).
function refuse(res, problem) {
  return res.status(problem.status).json(problem.code ? { ok: false, code: problem.code, message: problem.message } : GENERIC);
}

router.post(
  "/login",
  loginLimiter,
  ah(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body || {});
    const who = { email: normaliseEmail(email), ip: req.ip };
    // Blocked keys aren't checked or counted (no password work, same answer for any email).
    const blocked = await loginBlocked(who);
    if (blocked) {
      await audit(req, "auth.login_throttled", { details: { scope: blocked.scope } });
      return throttledResponse(res, blocked.retryAfterSeconds);
    }
    const user = await AdminUser.findOne({ email: who.email, authVersion: AUTH_VERSION }).select(AUTH_FIELDS);
    if (!user) {
      // Same work and the same answer as a wrong password: no hint which emails have accounts.
      await burnPasswordCheck(password);
      await recordLoginFailure(who);
      await audit(req, "auth.login_failed", { details: { reason: "bad_credentials" } });
      return res.status(401).json(GENERIC);
    }
    if (isLocked(user)) {
      // Locked after wrong two-factor codes or re-authentication: the same generic answer.
      await audit(req, "auth.login_blocked", { actor: user, details: { reason: "locked" } });
      return throttledResponse(res, Math.ceil((user.lockedUntil - Date.now()) / 1000));
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      const lockedNow = await recordLoginFailure(who);
      await audit(req, "auth.login_failed", { actor: user, details: { reason: "bad_credentials" } });
      if (lockedNow.length) await audit(req, "auth.login_throttle_started", { actor: user, details: { scopes: lockedNow } });
      return res.status(401).json(GENERIC);
    }
    await clearLoginFailures(who);
    // The password is right: now say why the account can't be used, if it can't.
    const problem = await accessProblem(user);
    if (problem) {
      await audit(req, "auth.login_refused", { actor: user, details: { reason: problem.code || "not_allowed" } });
      return refuse(res, problem);
    }

    if (user.totpEnabled) {
      // Credentials are right; a session is only created after the second factor.
      const challenge = jwt.sign({ sub: String(user._id), purpose: "2fa", ct: sessionTag(user) }, config.jwtSecret, {
        algorithm: "HS256",
        expiresIn: `${TWO_FACTOR_CHALLENGE_MINUTES}m`,
        audience: "dove-survey-2fa",
        issuer: "dove-survey",
      });
      return res.json({ ok: true, twoFactorRequired: true, challenge });
    }
    return startSession(user, req, res);
  })
);

router.post(
  "/login/2fa",
  loginLimiter,
  ah(async (req, res) => {
    const { challenge, code } = parse(z.object({ challenge: z.string().max(2000), code: z.string().trim().min(6).max(20) }), req.body || {});
    let payload;
    try {
      payload = jwt.verify(challenge, config.jwtSecret, { algorithms: ["HS256"], audience: "dove-survey-2fa", issuer: "dove-survey" });
    } catch {
      return res.status(401).json({ ok: false, code: "CHALLENGE_EXPIRED", message: "That took too long. Please sign in again." });
    }
    const user = await AdminUser.findById(payload.sub).select(AUTH_FIELDS);
    // The password must not have changed since the password step, and the account must still be allowed in.
    if (!user || payload.ct !== sessionTag(user) || !user.totpEnabled || (await accessProblem(user))) {
      return res.status(401).json({ ok: false, code: "CHALLENGE_EXPIRED", message: "Please sign in again." });
    }
    if (isLocked(user)) return lockedResponse(res);

    const result = await checkSecondFactor(user, code);
    if (!result.ok) {
      const locked = await recordFailure(user);
      await audit(req, "auth.login_failed", { actor: user, details: { reason: "bad_2fa_code" } });
      return locked ? lockedResponse(res) : res.status(401).json({ ok: false, message: "That code isn't valid. Try the current code from your app." });
    }
    if (result.method === "recovery_code") await audit(req, "auth.recovery_code_used", { actor: user });
    return startSession(user, req, res);
  })
);

// Sign-out. Always clears the session cookie (same name and attributes it was set with),
// even if the session already ended — previously an ended session got a plain 401 and the
// stale cookie stayed. A session that is still on record is revoked on the server, which
// needs its CSRF token, so another site can't sign an admin out.
router.post(
  "/logout",
  ah(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const session = await presentedAdminSession(req);
    if (session && !adminCsrfValid(req, session)) {
      return res.status(403).json({ ok: false, code: "CSRF_REJECTED", message: "This request was blocked. Please reload the page and try again." });
    }
    if (session) {
      await AdminSession.updateOne({ _id: session._id }, { $set: { revokedAt: new Date(), reauthTokenHash: null, reauthUntil: null } });
      const user = await AdminUser.findById(session.user);
      await audit(req, "auth.logout", { actor: user || undefined });
    }
    clearSessionCookie(res);
    res.json({ ok: true, signedOut: true });
  })
);

router.get(
  "/me",
  requireAdmin,
  ah(async (req, res) => {
    res.json({
      ok: true,
      user: req.admin.toSafeJSON(),
      permissions: req.permissions,
      csrfToken: csrfTokenFor(req.adminSession),
      sessionExpiresAt: req.adminSession.expiresAt,
      ...policy(req.admin),
    });
  })
);

// Re-enter the password before each sensitive action (contact reveal/export, campaigns…).
router.post(
  "/reauth",
  requireAdmin,
  requirePasswordCurrent,
  reauthLimiter,
  ah(async (req, res) => {
    const { password } = parse(z.object({ password: z.string().min(1, "Enter your password.").max(200) }), req.body || {});
    const user = await AdminUser.findById(req.admin._id).select(AUTH_FIELDS);
    if (isLocked(user)) return lockedResponse(res);
    if (!(await verifyPassword(password, user.passwordHash))) {
      const locked = await recordFailure(user);
      await audit(req, "auth.reauth_failed");
      if (locked) {
        clearSessionCookie(res);
        return lockedResponse(res);
      }
      throw badRequest("That password is incorrect.", { password: "Incorrect password." });
    }
    await AdminUser.updateOne({ _id: user._id }, { $set: { failedLoginCount: 0 } });
    // Single-use: valid for the next sensitive request only, within a short window.
    const reauthToken = crypto.randomBytes(32).toString("base64url");
    const reauthUntil = new Date(Date.now() + config.reauthMinutes * 60_000);
    await AdminSession.updateOne({ _id: req.adminSession._id }, { $set: { reauthTokenHash: stepUpHash(reauthToken), reauthUntil } });
    await audit(req, "auth.reauthenticated");
    res.json({ ok: true, reauthToken, reauthUntil });
  })
);

// ---------------------------------------------------------------- change password

// Every signed-in user changes their OWN password here: the mandatory first-login change of a
// temporary password, and the Change Password panel. Needs the current (or temporary)
// password; wrong attempts count towards the account lockout. Afterwards every session of the
// account ends, including this one, which is replaced by a new session (new cookie).
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: z.string().min(1, "Enter a new password.").max(PASSWORD_MAX + 72),
  confirmPassword: z.string().max(PASSWORD_MAX + 72),
});

router.post(
  "/change-password",
  requireAdmin,
  passwordChangeLimiter,
  ah(async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = parse(changePasswordSchema, req.body || {});
    const user = await AdminUser.findById(req.admin._id).select(AUTH_FIELDS);
    if (isLocked(user)) return lockedResponse(res);
    if (!(await verifyPassword(currentPassword, user.passwordHash))) {
      const locked = await recordFailure(user);
      await audit(req, "auth.password_change_failed", { details: { reason: "bad_current_password" } });
      if (locked) {
        clearSessionCookie(res);
        return lockedResponse(res);
      }
      throw badRequest("Your current password is incorrect.", { currentPassword: user.mustChangePassword ? "The temporary password is incorrect." : "Incorrect password." });
    }
    const policyErrors = newPasswordProblems(newPassword, user);
    if (policyErrors) throw badRequest("Choose a stronger password.", policyErrors);
    if (newPassword !== confirmPassword) throw badRequest("The new passwords don't match.", { confirmPassword: "Doesn't match the new password." });
    if (await verifyPassword(newPassword, user.passwordHash)) {
      throw badRequest("Choose a password you aren't using now.", { newPassword: "This is your current password." });
    }

    const firstLogin = user.status === "pending";
    const wasTemporary = !!user.mustChangePassword;
    const now = new Date();
    const passwordHash = await hashPassword(newPassword);
    await AdminUser.updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash,
          passwordChangedAt: now,
          mustChangePassword: false,
          tempPasswordExpiresAt: null,
          failedLoginCount: 0,
          lockedUntil: null,
          ...(firstLogin ? { ...statusFields("active"), activatedAt: now } : {}),
        },
      }
    );
    await revokeSessions(user._id);
    await audit(req, "auth.password_changed", { details: { temporaryPasswordReplaced: wasTemporary, activated: firstLogin } });
    const fresh = await AdminUser.findById(user._id).select(AUTH_FIELDS);
    return startSession(fresh, req, res, { event: "auth.session_renewed" });
  })
);

// ---------------------------------------------------------------- forgot password

// Same answer for every well-formed email, sent before anything is looked up (the lookup and
// the email happen afterwards: services/passwordReset.js).
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  ah(async (req, res) => {
    const { email } = parse(z.object({ email: z.string().trim().toLowerCase().email("Enter your email.").max(254) }), req.body || {});
    requestPasswordReset(normaliseEmail(email), requestMeta(req));
    res.json({ ok: true, message: `If that email belongs to an active Admin Panel account, we've sent it a link to reset the password. The link expires in ${RESET_MINUTES} minutes.` });
  })
);

const tokenSchema = z.string().trim().min(20).max(200);
const LINK_INVALID = { ok: false, code: "RESET_LINK_INVALID", message: "This reset link has expired or was already used. Request a new one." };

// Lets the reset page say "expired" before the person types a new password. Doesn't consume it.
router.post(
  "/reset-password/check",
  resetLinkLimiter,
  ah(async (req, res) => {
    // A truncated or mangled link is just an unusable link.
    const parsed = tokenSchema.safeParse(req.body?.token);
    const found = parsed.success ? await findReset(parsed.data) : null;
    if (!found) return res.status(400).json(LINK_INVALID);
    res.json({ ok: true, expiresAt: found.reset.expiresAt });
  })
);

router.post(
  "/reset-password",
  resetLinkLimiter,
  ah(async (req, res) => {
    const { token, newPassword, confirmPassword } = parse(
      z.object({ token: tokenSchema, newPassword: z.string().min(1, "Enter a new password.").max(PASSWORD_MAX + 72), confirmPassword: z.string().max(PASSWORD_MAX + 72) }),
      req.body || {}
    );
    const found = await findReset(token);
    if (!found) {
      await audit(req, "auth.password_reset_failed", { details: { reason: "invalid_or_expired_link" } });
      return res.status(400).json(LINK_INVALID);
    }
    const { reset, user } = found;
    // A rejected password leaves the link usable for another try (until it expires).
    const policyErrors = newPasswordProblems(newPassword, user);
    if (policyErrors) throw badRequest("Choose a stronger password.", policyErrors);
    if (newPassword !== confirmPassword) throw badRequest("The new passwords don't match.", { confirmPassword: "Doesn't match the new password." });
    if (await verifyPassword(newPassword, user.passwordHash)) throw badRequest("Choose a password you aren't using now.", { newPassword: "This is your current password." });
    const passwordHash = await hashPassword(newPassword);
    if (!(await consumeReset(reset))) return res.status(400).json(LINK_INVALID);
    await AdminUser.updateOne(
      { _id: user._id },
      { $set: { passwordHash, passwordChangedAt: new Date(), mustChangePassword: false, tempPasswordExpiresAt: null, failedLoginCount: 0, lockedUntil: null } }
    );
    await revokeSessions(user._id);
    // Owning the mailbox proves who they are: lift any sign-in block on the account.
    await clearLoginThrottle(user.email);
    await audit(req, "auth.password_reset_completed", { actor: user });
    // No session is started: the person signs in with the new password (and 2FA, if on).
    res.json({ ok: true, message: "Your password has been changed. Sign in with your new password." });
  })
);

// ---------------------------------------------------------------- two-factor sign-in

async function requirePassword(req, password) {
  const user = await AdminUser.findById(req.admin._id).select(AUTH_FIELDS);
  if (!(await verifyPassword(password, user.passwordHash))) {
    await recordFailure(user);
    throw badRequest("That password is incorrect.", { password: "Incorrect password." });
  }
  return user;
}

// Step 1: a new secret (kept pending until confirmed with a code).
router.post(
  "/2fa/setup",
  requireAdmin,
  requirePasswordCurrent,
  ah(async (req, res) => {
    const { password } = parse(z.object({ password: z.string().max(200) }), req.body || {});
    const user = await requirePassword(req, password);
    const secret = newTotpSecret();
    await AdminUser.updateOne({ _id: user._id }, { $set: { totpPendingEnc: encrypt(secret) } });
    res.json({ ok: true, secret, otpauthUri: otpauthUri({ secret, account: user.email }) });
  })
);

// Step 2: confirm with a code from the app → enabled; recovery codes shown once.
router.post(
  "/2fa/enable",
  requireAdmin,
  requirePasswordCurrent,
  ah(async (req, res) => {
    const { code } = parse(z.object({ code: z.string().trim().max(20) }), req.body || {});
    const user = await AdminUser.findById(req.admin._id).select("+totpPendingEnc");
    if (!user.totpPendingEnc) throw badRequest("Start the set-up again.");
    const step = verifyTotp(decrypt(user.totpPendingEnc), code);
    if (step === null) throw badRequest("That code isn't valid. Check the time on your phone and try the current code.", { code: "Invalid code." });
    const recoveryCodes = newRecoveryCodes();
    await AdminUser.updateOne(
      { _id: user._id },
      {
        $set: {
          totpEnabled: true,
          totpEnabledAt: new Date(),
          totpSecretEnc: user.totpPendingEnc,
          totpPendingEnc: null,
          totpLastStep: step,
          recoveryCodeHashes: recoveryCodes.map(hashRecoveryCode),
        },
      }
    );
    // Other sessions were signed in with the password alone: end them.
    await AdminSession.updateMany({ user: user._id, _id: { $ne: req.adminSession._id }, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await audit(req, "auth.2fa_enabled");
    const fresh = await AdminUser.findById(user._id);
    res.json({ ok: true, recoveryCodes, user: fresh.toSafeJSON() });
  })
);

router.post(
  "/2fa/disable",
  requireAdmin,
  requirePasswordCurrent,
  ah(async (req, res) => {
    if (config.require2fa) throw badRequest("Two-factor sign-in is required for every admin account on this server.");
    const { password, code } = parse(z.object({ password: z.string().max(200), code: z.string().trim().max(20) }), req.body || {});
    const user = await requirePassword(req, password);
    if (!user.totpEnabled) throw badRequest("Two-factor sign-in is not turned on.");
    const result = await checkSecondFactor(user, code);
    if (!result.ok) {
      await recordFailure(user);
      throw badRequest("That code isn't valid.", { code: "Invalid code." });
    }
    await AdminUser.updateOne(
      { _id: user._id },
      { $set: { totpEnabled: false, totpEnabledAt: null, totpSecretEnc: null, totpPendingEnc: null, totpLastStep: -1, recoveryCodeHashes: [] } }
    );
    await audit(req, "auth.2fa_disabled");
    const fresh = await AdminUser.findById(user._id);
    res.json({ ok: true, user: fresh.toSafeJSON() });
  })
);

export default router;
