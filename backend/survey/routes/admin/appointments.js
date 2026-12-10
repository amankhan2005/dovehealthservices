// Appointment enquiries (dashboard → Appointment Enquiries).
//
// Source: the existing `appointments` collection, written by the public "Book an
// Appointment" form (POST /api/appointment). Read-only here apart from the follow-up
// status. Super Admin only (session, CSRF, origin and proxy checks of the admin router).
// Lists show masked contact details; opening an enquiry shows them in full and is
// audit-logged, as is every status change. Nothing here is reachable from public APIs.

import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Appointment, { APPOINTMENT_STATUSES } from "../../../models/appointment.models.js";
import { ah, escapeRegex, notFound, parse } from "../../lib/http.js";
import { maskEmail, maskPhone } from "../../lib/mask.js";
import { requirePermission } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";

const router = express.Router();
const PAGE_SIZE = 20;

// Records saved before statuses existed have none: they are "new".
const statusOf = (a) => a.status || "new";
const statusFilter = (status) => (status === "new" ? { $or: [{ status: "new" }, { status: { $exists: false } }, { status: null }] } : { status });

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  service: z.string().trim().max(120).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

function summary(a) {
  return {
    id: String(a._id),
    name: a.name,
    email: maskEmail(a.email),
    phone: a.phone ? maskPhone(a.phone) : "",
    service: a.service || "",
    preferredDate: a.date || "",
    hasMessage: !!(a.message && a.message.trim()),
    status: statusOf(a),
    submittedAt: a.createdAt,
    statusUpdatedAt: a.statusUpdatedAt || null,
  };
}

router.get(
  "/appointments",
  requirePermission("appointments:read"),
  ah(async (req, res) => {
    const p = parse(listSchema, req.query);
    const and = [];
    if (p.q) {
      const rx = { $regex: escapeRegex(p.q), $options: "i" };
      and.push({ $or: [{ name: rx }, { email: rx }, { phone: rx }, { service: rx }] });
    }
    if (p.status) and.push(statusFilter(p.status));
    if (p.service) and.push({ service: p.service });
    if (p.from) and.push({ createdAt: { $gte: new Date(`${p.from}T00:00:00.000Z`) } });
    if (p.to) and.push({ createdAt: { $lte: new Date(`${p.to}T23:59:59.999Z`) } });
    const filter = and.length ? { $and: and } : {};

    const [total, docs, counts, services] = await Promise.all([
      Appointment.countDocuments(filter),
      Appointment.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      Appointment.aggregate([{ $group: { _id: { $ifNull: ["$status", "new"] }, n: { $sum: 1 } } }]),
      Appointment.distinct("service"),
    ]);
    const byStatus = Object.fromEntries(APPOINTMENT_STATUSES.map((s) => [s, 0]));
    for (const c of counts) byStatus[c._id || "new"] = (byStatus[c._id || "new"] || 0) + c.n;

    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      total,
      page: p.page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      items: docs.map(summary),
      counts: { ...byStatus, all: Object.values(byStatus).reduce((a, b) => a + b, 0) },
      services: services.filter((s) => s && s !== "Select Service").sort(),
      statuses: APPOINTMENT_STATUSES,
    });
  })
);

router.get(
  "/appointments/:id",
  requirePermission("appointments:read"),
  ah(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound("Enquiry not found.");
    const a = await Appointment.findById(req.params.id).lean();
    if (!a) throw notFound("Enquiry not found.");
    await audit(req, "appointment.viewed", { targetType: "appointment", targetId: a._id });
    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      appointment: {
        ...summary(a),
        email: a.email,
        phone: a.phone || "",
        message: a.message || "",
        statusUpdatedAt: a.statusUpdatedAt || null,
      },
    });
  })
);

router.patch(
  "/appointments/:id/status",
  requirePermission("appointments:manage"),
  ah(async (req, res) => {
    const { status } = parse(z.object({ status: z.enum(APPOINTMENT_STATUSES) }), req.body || {});
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound("Enquiry not found.");
    const before = await Appointment.findById(req.params.id).select("status").lean();
    if (!before) throw notFound("Enquiry not found.");
    const from = statusOf(before);
    const updated = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: { status, statusUpdatedAt: new Date(), statusUpdatedBy: req.admin._id } },
      { new: true, runValidators: true }
    ).lean();
    if (from !== status) {
      await audit(req, "appointment.status_changed", { targetType: "appointment", targetId: updated._id, details: { from, to: status } });
    }
    res.json({ ok: true, appointment: summary(updated) });
  })
);

export default router;
