// Admin accounts and the audit log. Every account is a Super Admin (the only role).

import express from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { AdminSession, AdminUser, AuditLog } from "../../models/index.js";
import { ah, badRequest, conflict, escapeRegex, notFound, parse } from "../../lib/http.js";
import { requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";
import { hashPassword, passwordProblems } from "../auth.js";

const router = express.Router();

export function temporaryPassword() {
  // 16 chars from an unambiguous alphabet + guaranteed digit.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(15);
  return `${[...bytes].map((b) => alphabet[b % alphabet.length]).join("")}7`;
}

async function superAdminCount(excludeId) {
  return AdminUser.countDocuments({ role: "super_admin", active: true, _id: { $ne: excludeId } });
}

router.get(
  "/users",
  requirePermission("users:manage"),
  ah(async (req, res) => {
    const users = await AdminUser.find({}).sort({ createdAt: 1 });
    res.json({ ok: true, users: users.map((u) => u.toSafeJSON()) });
  })
);

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email.").max(254),
});

router.post(
  "/users",
  requirePermission("users:manage"),
  requireRecentAuth,
  ah(async (req, res) => {
    const data = parse(createSchema, req.body || {});
    if (await AdminUser.exists({ email: data.email })) throw conflict("An account with this email already exists.");
    const tempPassword = temporaryPassword();
    const user = await AdminUser.create({
      ...data,
      role: "super_admin",
      passwordHash: await hashPassword(tempPassword),
      mustChangePassword: true,
    });
    await audit(req, "user.created", { targetType: "admin_user", targetId: user._id, details: { role: "super_admin" } });
    // The temporary password is shown once to the creating admin and never stored in clear.
    res.status(201).json({ ok: true, user: user.toSafeJSON(), temporaryPassword: tempPassword });
  })
);

router.put(
  "/users/:id",
  requirePermission("users:manage"),
  requireRecentAuth,
  ah(async (req, res) => {
    const data = parse(
      z.object({ name: z.string().trim().min(2).max(120), active: z.boolean() }),
      req.body || {}
    );
    const user = await AdminUser.findById(req.params.id);
    if (!user) throw notFound("User not found.");
    const isSelf = String(user._id) === String(req.admin._id);
    if (isSelf && !data.active) {
      throw badRequest("You can't deactivate your own account.");
    }
    if (user.role === "super_admin" && !data.active && (await superAdminCount(user._id)) === 0) {
      throw badRequest("There must always be at least one active super admin.");
    }
    const before = { role: user.role, active: user.active };
    // Saving an active account makes it a Super Admin (an account with a retired
    // role is only given access when a Super Admin explicitly activates it here).
    user.set({ name: data.name, active: data.active, ...(data.active ? { role: "super_admin" } : {}) });
    await user.save();
    if (!user.active || before.role !== user.role) {
      await AdminSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    }
    await audit(req, "user.updated", {
      targetType: "admin_user",
      targetId: user._id,
      details: { before, after: { role: user.role, active: user.active } },
    });
    res.json({ ok: true, user: user.toSafeJSON() });
  })
);

router.post(
  "/users/:id/reset-password",
  requirePermission("users:manage"),
  requireRecentAuth,
  ah(async (req, res) => {
    const user = await AdminUser.findById(req.params.id).select("+passwordHash");
    if (!user) throw notFound("User not found.");
    const tempPassword = temporaryPassword();
    if (passwordProblems(tempPassword).length) throw new Error("Generated password failed policy");
    user.passwordHash = await hashPassword(tempPassword);
    user.mustChangePassword = true;
    user.passwordChangedAt = new Date();
    await user.save();
    // A reset is also the recovery path for a lost authenticator: two-factor sign-in is
    // turned off and the person sets it up again after choosing a new password.
    const hadTwoFactor = !!user.totpEnabled;
    await AdminUser.updateOne(
      { _id: user._id },
      { $set: { failedLoginCount: 0, lockedUntil: null, totpEnabled: false, totpEnabledAt: null, totpSecretEnc: null, totpPendingEnc: null, totpLastStep: -1, recoveryCodeHashes: [] } }
    );
    await AdminSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await audit(req, "user.password_reset", { targetType: "admin_user", targetId: user._id, details: { twoFactorReset: hadTwoFactor } });
    res.json({ ok: true, temporaryPassword: tempPassword });
  })
);

router.get(
  "/audit",
  requirePermission("audit:read"),
  ah(async (req, res) => {
    const params = parse(
      z.object({
        action: z.string().trim().max(60).optional(),
        actor: z.string().trim().max(120).optional(),
        page: z.coerce.number().int().min(1).default(1),
      }),
      req.query
    );
    const filter = {};
    if (params.action) filter.action = { $regex: `^${escapeRegex(params.action)}` };
    if (params.actor) filter.actorEmail = { $regex: escapeRegex(params.actor), $options: "i" };
    const limit = 50;
    const [total, items, actions] = await Promise.all([
      AuditLog.countDocuments(filter),
      AuditLog.find(filter).sort({ at: -1 }).skip((params.page - 1) * limit).limit(limit).lean(),
      AuditLog.distinct("action"),
    ]);
    res.json({
      ok: true,
      total,
      page: params.page,
      pages: Math.max(1, Math.ceil(total / limit)),
      actions: actions.sort(),
      items: items.map((i) => ({
        id: String(i._id),
        at: i.at,
        actorEmail: i.actorEmail,
        action: i.action,
        targetType: i.targetType,
        targetId: i.targetId,
        details: i.details,
        ip: i.ip,
      })),
    });
  })
);

export default router;
