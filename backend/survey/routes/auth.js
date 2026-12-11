// Super Admin sign-in, sessions, password re-authentication and two-factor sign-in.
//
// Credentials: ONLY the ADMIN_EMAIL / ADMIN_PASS environment variables (lib/envAdmin.js),
// checked on the server in constant time. Nothing is seeded; MongoDB keeps a password-free
// profile for that email (created at first sign-in) for sessions, lockout, 2FA and audit.
//
// Sessions: an HttpOnly, SameSite=Strict, Secure cookie set by the API (never returned in
// a response body, never readable by page scripts) plus a server-side AdminSession record
// (idle + absolute expiry, revocable, tied to the current credentials). State-changing
// requests also need the per-session CSRF token (X-CSRF-Token header).

import express from "express";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { z } from "zod";
import { config } from "../config.js";
import { AdminSession, AdminUser } from "../models/index.js";
import { ah, badRequest, parse } from "../lib/http.js";
import { decrypt, encrypt } from "../lib/crypto.js";
import { checkEnvCredentials, checkEnvPassword, credentialTag, envAdmin, ENV_MANAGED_PASSWORD, warnIfMisconfigured } from "../lib/envAdmin.js";
import { isSuperAdmin, permissionsFor } from "../lib/permissions.js";
import { hashRecoveryCode, newRecoveryCodes, newTotpSecret, otpauthUri, verifyTotp } from "../lib/totp.js";
import { loginLimiter } from "../middleware/rateLimits.js";
import { adminCsrfValid, clearSessionCookie, csrfTokenFor, presentedAdminSession, requireAdmin, setSessionCookie, stepUpHash } from "../middleware/auth.js";
import { audit, requestMeta } from "../services/audit.js";

const router = express.Router();

const TWO_FACTOR_CHALLENGE_MINUTES = 5;
const AUTH_FIELDS = "+failedLoginCount +lockedUntil +totpSecretEnc +totpLastStep +recoveryCodeHashes";
const GENERIC = { ok: false, message: "Email or password is incorrect." };
const NOT_CONFIGURED = { ok: false, code: "ADMIN_NOT_CONFIGURED", message: "Admin sign-in is not available on this server yet." };

function lockedResponse(res) {
  return res.status(423).json({
    ok: false,
    message: `This account is temporarily locked after repeated failed attempts. Try again in ${config.lockoutMinutes} minutes.`,
  });
}

const isLocked = (user) => user.lockedUntil && user.lockedUntil > new Date();

// Wrong passwords and wrong two-factor codes share one counter; reaching the limit
// locks the account and ends all of its sessions.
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

// The password-free profile for the environment's admin email: created on first sign-in,
// always the single super_admin role, active. No password (or hash of it) is stored.
async function envAdminProfile(email) {
  return AdminUser.findOneAndUpdate(
    { email },
    {
      $set: { role: "super_admin", active: true, mustChangePassword: false, passwordHash: ENV_MANAGED_PASSWORD },
      $setOnInsert: { email, name: "Super Admin" },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).select(AUTH_FIELDS);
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
    credentialsManagedBy: "server",
  };
}

async function startSession(user, req, res) {
  await AdminUser.updateOne({ _id: user._id }, { $set: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() } });
  const tokenId = crypto.randomBytes(18).toString("base64url");
  const expiresAt = new Date(Date.now() + config.sessionHours * 3600_000);
  const session = await AdminSession.create({ user: user._id, tokenId, expiresAt, lastSeenAt: new Date(), credentialTag: credentialTag(), ...requestMeta(req) });
  const token = jwt.sign({ sub: String(user._id), jti: tokenId }, config.jwtSecret, {
    algorithm: "HS256",
    expiresIn: `${config.sessionHours}h`,
    audience: "dove-survey-admin",
    issuer: "dove-survey",
  });
  setSessionCookie(res, token, expiresAt);
  await audit(req, "auth.login", { actor: user, details: { twoFactor: !!user.totpEnabled } });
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

router.post(
  "/login",
  loginLimiter,
  ah(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body || {});
    if (!warnIfMisconfigured()) {
      await audit(req, "auth.login_failed", { details: { reason: "not_configured" } });
      return res.status(503).json(NOT_CONFIGURED);
    }

    const check = checkEnvCredentials(email, password);
    // Lockout and 2FA live on the admin's profile; it only matters when the email is right.
    const existing = check.emailOk ? await AdminUser.findOne({ email: check.env.email }).select(AUTH_FIELDS) : null;
    if (existing && isLocked(existing)) {
      await audit(req, "auth.login_blocked", { actor: existing, details: { reason: "locked" } });
      return lockedResponse(res);
    }
    if (!check.ok) {
      if (existing) await recordFailure(existing);
      await audit(req, "auth.login_failed", { actor: existing || undefined, details: { reason: "bad_credentials" } });
      return res.status(401).json(GENERIC);
    }

    const user = await envAdminProfile(check.env.email);
    if (user.totpEnabled) {
      // Credentials are right; a session is only created after the second factor.
      const challenge = jwt.sign({ sub: String(user._id), purpose: "2fa", ct: credentialTag() }, config.jwtSecret, {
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
    if (!warnIfMisconfigured()) return res.status(503).json(NOT_CONFIGURED);
    let payload;
    try {
      payload = jwt.verify(challenge, config.jwtSecret, { algorithms: ["HS256"], audience: "dove-survey-2fa", issuer: "dove-survey" });
    } catch {
      return res.status(401).json({ ok: false, code: "CHALLENGE_EXPIRED", message: "That took too long. Please sign in again." });
    }
    const user = await AdminUser.findById(payload.sub).select(AUTH_FIELDS);
    // The credentials must not have changed since the password step.
    if (!user || user.email !== envAdmin().email || payload.ct !== credentialTag() || !user.active || !isSuperAdmin(user) || !user.totpEnabled) {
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
  loginLimiter,
  requireAdmin,
  ah(async (req, res) => {
    const { password } = parse(z.object({ password: z.string().min(1, "Enter your password.").max(200) }), req.body || {});
    const user = await AdminUser.findById(req.admin._id).select(AUTH_FIELDS);
    if (isLocked(user)) return lockedResponse(res);
    if (!checkEnvPassword(password)) {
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

// ---------------------------------------------------------------- two-factor sign-in

async function requirePassword(req, password) {
  const user = await AdminUser.findById(req.admin._id).select(AUTH_FIELDS);
  if (!checkEnvPassword(password)) {
    await recordFailure(user);
    throw badRequest("That password is incorrect.", { password: "Incorrect password." });
  }
  return user;
}

// Step 1: a new secret (kept pending until confirmed with a code).
router.post(
  "/2fa/setup",
  requireAdmin,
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
  ah(async (req, res) => {
    if (config.require2fa) throw badRequest("Two-factor sign-in is required for the Super Admin on this server.");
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
