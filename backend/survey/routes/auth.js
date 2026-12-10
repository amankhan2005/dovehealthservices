import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { z } from "zod";
import { config } from "../config.js";
import { AdminSession, AdminUser } from "../models/index.js";
import { ah, badRequest, parse } from "../lib/http.js";
import { isSuperAdmin, permissionsFor } from "../lib/permissions.js";
import { loginLimiter } from "../middleware/rateLimits.js";
import { requireAdmin } from "../middleware/auth.js";
import { audit, requestMeta } from "../services/audit.js";

const router = express.Router();

export const BCRYPT_ROUNDS = 12;
// Used to keep timing similar when the email is unknown.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), BCRYPT_ROUNDS);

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

async function issueSession(user, req) {
  const tokenId = crypto.randomBytes(18).toString("base64url");
  const expiresAt = new Date(Date.now() + config.sessionHours * 3600_000);
  await AdminSession.create({ user: user._id, tokenId, expiresAt, lastSeenAt: new Date(), ...requestMeta(req) });
  const token = jwt.sign({ sub: String(user._id), jti: tokenId, role: user.role }, config.jwtSecret, {
    algorithm: "HS256",
    expiresIn: `${config.sessionHours}h`,
    audience: "dove-survey-admin",
    issuer: "dove-survey",
  });
  return { token, expiresAt };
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

    const user = await AdminUser.findOne({ email }).select("+passwordHash +failedLoginCount +lockedUntil");
    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      await audit(req, "auth.login_failed", { details: { reason: "unknown_email" } });
      return res.status(401).json(generic);
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await audit(req, "auth.login_blocked", { actor: user, details: { reason: "locked" } });
      return res.status(423).json({
        ok: false,
        message: `This account is temporarily locked after repeated failed sign-ins. Try again in ${config.lockoutMinutes} minutes or ask an administrator.`,
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    // Accounts with a retired role (hr_admin, viewer) are treated as inactive.
    const allowed = user.active && isSuperAdmin(user);
    if (!valid || !allowed) {
      if (!valid) {
        const failed = (user.failedLoginCount || 0) + 1;
        const update = { failedLoginCount: failed };
        if (failed >= config.maxLoginAttempts) {
          update.lockedUntil = new Date(Date.now() + config.lockoutMinutes * 60_000);
          update.failedLoginCount = 0;
        }
        await AdminUser.updateOne({ _id: user._id }, { $set: update });
      }
      await audit(req, "auth.login_failed", { actor: user, details: { reason: !valid ? "bad_password" : user.active ? "role_retired" : "inactive" } });
      return res.status(401).json(valid ? { ok: false, message: "This account is not active." } : generic);
    }

    await AdminUser.updateOne(
      { _id: user._id },
      { $set: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() } }
    );
    const session = await issueSession(user, req);
    await audit(req, "auth.login", { actor: user });
    return res.json({ ok: true, ...session, user: user.toSafeJSON(), permissions: permissionsFor(user) });
  })
);

router.post(
  "/logout",
  requireAdmin,
  ah(async (req, res) => {
    await AdminSession.updateOne({ _id: req.adminSession._id }, { $set: { revokedAt: new Date() } });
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
      sessionExpiresAt: req.adminSession.expiresAt,
    });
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

export default router;
