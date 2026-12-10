// Super Admin sign-in, sessions, password re-authentication and two-factor sign-in.
//
// Sessions: an HttpOnly, SameSite=Strict, Secure cookie set by the API (never
// returned in a response body, never readable by page scripts) plus a server-side
// AdminSession record (idle + absolute expiry, revocable). State-changing requests
// also need the per-session CSRF token (X-CSRF-Token header).

import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { z } from "zod";
import { config } from "../config.js";
import { AdminSession, AdminUser } from "../models/index.js";
import { ah, badRequest, parse } from "../lib/http.js";
import { decrypt, encrypt } from "../lib/crypto.js";
import { isSuperAdmin, permissionsFor } from "../lib/permissions.js";
import { hashRecoveryCode, newRecoveryCodes, newTotpSecret, otpauthUri, verifyTotp } from "../lib/totp.js";
import { loginLimiter } from "../middleware/rateLimits.js";
import { clearSessionCookie, csrfTokenFor, requireAdmin, setSessionCookie, stepUpHash } from "../middleware/auth.js";
import { audit, requestMeta } from "../services/audit.js";

const router = express.Router();

export const BCRYPT_ROUNDS = 12;
// Used to keep timing similar when the email is unknown.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), BCRYPT_ROUNDS);
const TWO_FACTOR_CHALLENGE_MINUTES = 5;
const AUTH_FIELDS = "+passwordHash +failedLoginCount +lockedUntil +totpSecretEnc +totpLastStep +recoveryCodeHashes";

export function passwordProblems(password, email = "") {
  const problems = [];
  if (typeof password !== "string" || password.length < config.minPasswordLength) {
    problems.push(`Use at least ${config.minPasswordLength} characters.`);
  }
  if (password && password.length > 128) problems.push("Use at most 128 characters.");
  if (!/[A-Za-z]/.test(password || "") || !/\d/.test(password || "")) problems.push("Include at least one letter and one number.");
  if (email && password && password.toLowerCase().includes(email.split("@")[0].toLowerCase())) {
    problems.push("Don't include your email name in the password.");
  }
  return problems;
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

function lockedResponse(res) {
  return res.status(423).json({
    ok: false,
    message: `This account is temporarily locked after repeated failed attempts. Try again in ${config.lockoutMinutes} minutes or ask another Super Admin.`,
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

// Session policy the dashboard shows and acts on. (Named twoFactorPolicy, not
// twoFactorRequired: that name means "enter your code now" in the login response.)
function policy(user) {
  return {
    twoFactorPolicy: config.require2fa,
    twoFactorSetupRequired: config.require2fa && !user.totpEnabled,
    reauthMinutes: config.reauthMinutes,
    sessionIdleMinutes: config.sessionIdleMinutes,
    sessionHours: config.sessionHours,
  };
}

async function startSession(user, req, res) {
  await AdminUser.updateOne({ _id: user._id }, { $set: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() } });
  const tokenId = crypto.randomBytes(18).toString("base64url");
  const expiresAt = new Date(Date.now() + config.sessionHours * 3600_000);
  const session = await AdminSession.create({ user: user._id, tokenId, expiresAt, lastSeenAt: new Date(), ...requestMeta(req) });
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
  email: z.string().trim().toLowerCase().email("Enter your work email.").max(254),
  password: z.string().min(1, "Enter your password.").max(200),
});

router.post(
  "/login",
  loginLimiter,
  ah(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body || {});
    const generic = { ok: false, message: "Email or password is incorrect." };

    const user = await AdminUser.findOne({ email }).select(AUTH_FIELDS);
    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      await audit(req, "auth.login_failed", { details: { reason: "unknown_email" } });
      return res.status(401).json(generic);
    }

    if (isLocked(user)) {
      await audit(req, "auth.login_blocked", { actor: user, details: { reason: "locked" } });
      return lockedResponse(res);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    // Accounts with a retired role (hr_admin, viewer) are treated as inactive.
    const allowed = user.active && isSuperAdmin(user);
    if (!valid || !allowed) {
      if (!valid) await recordFailure(user);
      await audit(req, "auth.login_failed", { actor: user, details: { reason: !valid ? "bad_password" : user.active ? "role_retired" : "inactive" } });
      return res.status(401).json(valid ? { ok: false, message: "This account is not active." } : generic);
    }

    if (user.totpEnabled) {
      // Password is right; a session is only created after the second factor.
      const challenge = jwt.sign({ sub: String(user._id), purpose: "2fa" }, config.jwtSecret, {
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
    if (!user || !user.active || !isSuperAdmin(user) || !user.totpEnabled) {
      return res.status(401).json({ ok: false, message: "Please sign in again." });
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

router.post(
  "/logout",
  requireAdmin,
  ah(async (req, res) => {
    await AdminSession.updateOne({ _id: req.adminSession._id }, { $set: { revokedAt: new Date() } });
    clearSessionCookie(res);
    await audit(req, "auth.logout");
    res.json({ ok: true });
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

// Re-enter the password before each sensitive action (contact reveal/export, admin accounts).
router.post(
  "/reauth",
  loginLimiter,
  requireAdmin,
  ah(async (req, res) => {
    const { password } = parse(z.object({ password: z.string().min(1, "Enter your password.").max(200) }), req.body || {});
    const user = await AdminUser.findById(req.admin._id).select(AUTH_FIELDS);
    if (isLocked(user)) return lockedResponse(res);
    if (!(await bcrypt.compare(password, user.passwordHash))) {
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

const changeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: z.string().max(200),
});

router.post(
  "/change-password",
  requireAdmin,
  ah(async (req, res) => {
    const { currentPassword, newPassword } = parse(changeSchema, req.body || {});
    const user = await AdminUser.findById(req.admin._id).select("+passwordHash");
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw badRequest("Your current password is incorrect.", { currentPassword: "Incorrect password." });
    }
    const problems = passwordProblems(newPassword, user.email);
    if (await bcrypt.compare(newPassword, user.passwordHash)) problems.push("Choose a password you haven't used here before.");
    if (problems.length) throw badRequest(problems.join(" "), { newPassword: problems.join(" ") });

    user.passwordHash = await hashPassword(newPassword);
    user.passwordChangedAt = new Date();
    user.mustChangePassword = false;
    await user.save();
    // Sign out every other session.
    await AdminSession.updateMany(
      { user: user._id, _id: { $ne: req.adminSession._id }, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await audit(req, "auth.password_changed");
    res.json({ ok: true, user: user.toSafeJSON() });
  })
);

// ---------------------------------------------------------------- two-factor sign-in

async function requirePassword(req, password) {
  const user = await AdminUser.findById(req.admin._id).select(AUTH_FIELDS);
  if (!(await bcrypt.compare(String(password || ""), user.passwordHash))) {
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
    if (config.require2fa) throw badRequest("Two-factor sign-in is required for all Super Admins on this server.");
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
