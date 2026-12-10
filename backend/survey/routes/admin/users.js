// Audit log. (Admin accounts are no longer managed here: the single Super Admin signs in
// with the ADMIN_EMAIL / ADMIN_PASS environment variables — see lib/envAdmin.js.)

import express from "express";
import { z } from "zod";
import { AuditLog } from "../../models/index.js";
import { ah, escapeRegex, parse } from "../../lib/http.js";
import { requirePermission } from "../../middleware/auth.js";

const router = express.Router();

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
