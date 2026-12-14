// Appointment enquiries (dashboard → Appointment Enquiries).
//
// Source: the `appointments` collection, written by the public forms (POST /api/appointment
// from the Book an Appointment page, POST /api/enquiry from the home page card).
// Session, CSRF, origin and proxy checks of the admin router, then per-route permissions
// (lib/permissions.js): Super Admins and Admins have all of them; Managers only
// appointments:read and appointments:manage (view active enquiries with customer details,
// change status) — never Spam, Trash, deletion or email retries, whichever URL they call. Lists
// show masked contact details; opening an enquiry shows them in full and is audit-logged,
// as are status changes, deletions, restores, permanent deletions and email retries.
//
// Dates: "submittedAt" is when the enquiry was received (the server's createdAt, an
// instant). "preferredDate"/"preferredTime" is what the customer asked for (a calendar
// date and a time of day). They are separate fields and must never be swapped. The
// dashboard shows instants in `timeZone` (SURVEY_TIMEZONE, America/New_York by default).
//
// Lists: view=active (incl. "needs review"), view=spam, view=trash — three separate states.
// Spam actions (mark spam / not spam) are audit-logged; spam is never removed automatically.

import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Appointment, { APPOINTMENT_STATUSES } from "../../../models/appointment.models.js";
import { config } from "../../config.js";
import { ah, conflict, escapeRegex, forbidden, notFound, parse } from "../../lib/http.js";
import { maskEmail, maskPhone } from "../../lib/mask.js";
import { startOfDayPlus } from "../../lib/zonedTime.js";
import { can } from "../../lib/permissions.js";
import { requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import {
  activeFilter,
  deletePermanently,
  deliverConfirmation,
  markNotSpam,
  markSpam,
  moveToTrash,
  referenceOf,
  restoreFromTrash,
  SOURCES,
  spamFilter,
  TIMES,
  trashFilter,
} from "../../services/appointments.js";
import { audit } from "../../services/audit.js";

const router = express.Router();
const PAGE_SIZE = 20;

// Records saved before statuses existed have none: they are "new".
const statusOf = (a) => a.status || "new";
const statusFilter = (status) => (status === "new" ? { $or: [{ status: "new" }, { status: { $exists: false } }, { status: null }] } : { status });

const listSchema = z.object({
  view: z.enum(["active", "spam", "trash"]).default("active"),
  flag: z.enum(["review"]).optional(),
  q: z.string().trim().max(120).optional(),
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  service: z.string().trim().max(120).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

// Local midnight (in the dashboard's time zone) at the start of a calendar date + days.
const localMidnight = (ymd, days = 0) => startOfDayPlus(new Date(`${ymd}T12:00:00.000Z`), days, config.appointments.timeZone);

function emailState(a) {
  const e = a.confirmationEmail;
  // Enquiries saved before email tracking: whether an email went out wasn't recorded.
  if (!e || !e.status) return { status: "not_tracked", attempts: 0, lastAttemptAt: null, sentAt: null };
  return { status: e.status, attempts: e.attempts || 0, lastAttemptAt: e.lastAttemptAt || null, sentAt: e.sentAt || null };
}

function spamState(a) {
  const s = a.spam;
  if (!s || !s.status) return { status: "ok", source: null, score: 0, reasons: [], classifiedAt: null, note: "" };
  return { status: s.status, source: s.source || "auto", score: s.score || 0, reasons: (s.reasons || []).map((r) => r.label), classifiedAt: s.classifiedAt || null, note: s.note || "" };
}

function summary(a) {
  return {
    id: String(a._id),
    reference: referenceOf(a),
    name: a.name,
    email: maskEmail(a.email),
    phone: a.phone ? maskPhone(a.phone) : "",
    service: a.service && a.service !== "Select Service" ? a.service : "",
    preferredDate: a.date || "",
    preferredTime: a.time || "",
    hasMessage: !!(a.message && a.message.trim()),
    status: statusOf(a),
    // When the enquiry was received: the server's createdAt. A record without one falls back
    // to the creation time MongoDB stored in its id (also set by the server at insert).
    submittedAt: a.createdAt || (a._id?.getTimestamp ? a._id.getTimestamp() : null),
    submittedAtFromId: !a.createdAt,
    source: a.source || "book_appointment",
    statusUpdatedAt: a.statusUpdatedAt || null,
    confirmationEmail: emailState(a),
    spam: spamState(a),
    legacyImport: !!a.legacyEnquiryId,
    deletedAt: a.deletedAt || null,
    purgeAt: a.purgeAt || null,
  };
}

// Enquiries in Spam or Trash exist only for accounts allowed to manage Spam / Trash: for
// everyone else they are "not found", so a Manager can't open or change them by id.
function hiddenFrom(req, a) {
  if (a.deletedAt && !can(req.admin, "appointments:trash")) return true;
  if (a.spam?.status === "spam" && !can(req.admin, "appointments:spam")) return true;
  return false;
}

const validId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw notFound("Enquiry not found.");
  return id;
};

router.get(
  "/appointments",
  requirePermission("appointments:read"),
  ah(async (req, res) => {
    const p = parse(listSchema, req.query);
    if (p.view === "spam" && !can(req.admin, "appointments:spam")) throw forbidden();
    if (p.view === "trash" && !can(req.admin, "appointments:trash")) throw forbidden();
    const now = new Date();
    const and = [p.view === "trash" ? trashFilter(now) : p.view === "spam" ? spamFilter() : activeFilter()];
    if (p.flag === "review" && p.view === "active") and.push({ "spam.status": "review" });
    if (p.q) {
      const rx = { $regex: escapeRegex(p.q), $options: "i" };
      and.push({ $or: [{ name: rx }, { email: rx }, { phone: rx }, { service: rx }] });
    }
    if (p.status) and.push(statusFilter(p.status));
    if (p.service) and.push({ service: p.service });
    if (p.from) and.push({ createdAt: { $gte: localMidnight(p.from) } });
    if (p.to) and.push({ createdAt: { $lt: localMidnight(p.to, 1) } });
    const filter = { $and: and };
    // Trash: soonest to be removed first. Active: newest first.
    // Trash: soonest to be removed first. Active and Spam: newest first.
    const sort = p.view === "trash" ? { purgeAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };

    const [total, docs, counts, services, trashCount, spamCount, reviewCount] = await Promise.all([
      Appointment.countDocuments(filter),
      Appointment.find(filter).sort(sort).skip((p.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      // Status counts and the service list cover active enquiries only (never Trash).
      Appointment.aggregate([{ $match: activeFilter() }, { $group: { _id: { $ifNull: ["$status", "new"] }, n: { $sum: 1 } } }]),
      Appointment.distinct("service", activeFilter()),
      Appointment.countDocuments(trashFilter(now)),
      Appointment.countDocuments(spamFilter()),
      Appointment.countDocuments({ $and: [activeFilter(), { "spam.status": "review" }] }),
    ]);
    const byStatus = Object.fromEntries(APPOINTMENT_STATUSES.map((s) => [s, 0]));
    for (const c of counts) byStatus[c._id || "new"] = (byStatus[c._id || "new"] || 0) + c.n;

    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      view: p.view,
      total,
      page: p.page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      // Spam is shown with a short message preview, so obvious junk can be recognised at a glance.
      items: docs.map((d) => (p.view === "spam" ? { ...summary(d), messagePreview: String(d.message || "").slice(0, 120) } : summary(d))),
      // Spam / Trash counts only for accounts that can open those views.
      counts: {
        ...byStatus,
        all: Object.values(byStatus).reduce((a, b) => a + b, 0),
        ...(can(req.admin, "appointments:trash") ? { trash: trashCount } : {}),
        ...(can(req.admin, "appointments:spam") ? { spam: spamCount } : {}),
        review: reviewCount,
      },
      services: services.filter((s) => s && s !== "Select Service").sort(),
      statuses: APPOINTMENT_STATUSES,
      times: TIMES,
      sources: SOURCES,
      timeZone: config.appointments.timeZone,
      serverTime: now,
    });
  })
);

router.get(
  "/appointments/:id",
  requirePermission("appointments:read"),
  ah(async (req, res) => {
    const a = await Appointment.findById(validId(req.params.id)).lean();
    if (!a || (a.deletedAt && a.purgeAt && a.purgeAt <= new Date()) || hiddenFrom(req, a)) throw notFound("Enquiry not found.");
    await audit(req, "appointment.viewed", { targetType: "appointment", targetId: a._id });
    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      timeZone: config.appointments.timeZone,
      appointment: {
        ...summary(a),
        email: a.email,
        phone: a.phone || "",
        message: a.message || "",
        confirmationEmail: { ...emailState(a), error: a.confirmationEmail?.lastError || "" },
        restoredAt: a.restoredAt || null,
      },
    });
  })
);

router.patch(
  "/appointments/:id/status",
  requirePermission("appointments:manage"),
  ah(async (req, res) => {
    const { status } = parse(z.object({ status: z.enum(APPOINTMENT_STATUSES) }), req.body || {});
    const before = await Appointment.findById(validId(req.params.id)).select("status deletedAt spam").lean();
    if (!before || hiddenFrom(req, before)) throw notFound("Enquiry not found.");
    if (before.deletedAt) throw conflict("This enquiry is in Trash. Restore it before changing its status.");
    const from = statusOf(before);
    const updated = await Appointment.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: { status, statusUpdatedAt: new Date(), statusUpdatedBy: req.admin._id } },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) throw conflict("This enquiry is in Trash. Restore it before changing its status.");
    if (from !== status) {
      await audit(req, "appointment.status_changed", { targetType: "appointment", targetId: updated._id, details: { from, to: status } });
    }
    res.json({ ok: true, appointment: summary(updated) });
  })
);

// Delete → Trash (kept for 7 days, then removed permanently).
router.delete(
  "/appointments/:id",
  requirePermission("appointments:trash"),
  ah(async (req, res) => {
    const moved = await moveToTrash(validId(req.params.id), req.admin._id);
    if (!moved) {
      const exists = await Appointment.exists({ _id: req.params.id });
      if (!exists) throw notFound("Enquiry not found.");
      throw conflict("This enquiry is already in Trash.");
    }
    await audit(req, "appointment.deleted", { targetType: "appointment", targetId: moved._id, details: { purgeAt: moved.purgeAt } });
    res.json({ ok: true, appointment: summary(moved) });
  })
);

router.post(
  "/appointments/:id/restore",
  requirePermission("appointments:trash"),
  ah(async (req, res) => {
    const restored = await restoreFromTrash(validId(req.params.id));
    if (!restored) {
      const exists = await Appointment.exists({ _id: req.params.id });
      if (!exists) throw notFound("Enquiry not found. It may already have been removed permanently.");
      throw conflict("This enquiry isn't in Trash.");
    }
    await audit(req, "appointment.restored", { targetType: "appointment", targetId: restored._id });
    res.json({ ok: true, appointment: summary(restored) });
  })
);

// Permanent deletion: only from Trash, and only after the admin re-enters their
// password (step-up), as for other irreversible actions.
router.delete(
  "/appointments/:id/permanent",
  requirePermission("appointments:trash"),
  requireRecentAuth,
  ah(async (req, res) => {
    const id = validId(req.params.id);
    const doc = await Appointment.findById(id).select("deletedAt").lean();
    if (!doc) throw notFound("Enquiry not found. It may already have been removed permanently.");
    if (!doc.deletedAt) throw conflict("Only enquiries in Trash can be deleted permanently. Delete it first.");
    if (!(await deletePermanently(id))) throw conflict("This enquiry was restored or changed. Refresh and try again.");
    await audit(req, "appointment.purged", { targetType: "appointment", targetId: id });
    res.json({ ok: true });
  })
);

// Retry the customer's confirmation email. Never creates a new enquiry; never re-sends an
// email that was already sent.
router.post(
  "/appointments/:id/confirmation-email",
  requirePermission("appointments:email"),
  ah(async (req, res) => {
    const a = await Appointment.findById(validId(req.params.id)).select("deletedAt confirmationEmail spam").lean();
    if (!a) throw notFound("Enquiry not found.");
    if (a.deletedAt) throw conflict("This enquiry is in Trash. Restore it first.");
    if (a.spam?.status === "spam" || a.spam?.status === "review") throw conflict("This enquiry is marked as spam or waiting for review. Mark it “Not spam” first; its confirmation email is then sent.");
    const state = a.confirmationEmail?.status;
    if (!state) throw conflict("This enquiry was received before confirmation emails were tracked, so it can't be re-sent here (one may already have been sent).");
    if (state === "sent") throw conflict("The confirmation email was already sent.");
    if (state === "sending") throw conflict("The confirmation email is being sent right now. Refresh in a moment.");
    const updated = await deliverConfirmation(a._id, { allow: ["failed", "skipped", "pending"] });
    if (!updated) throw conflict("The confirmation email's status changed. Refresh and try again.");
    await audit(req, "appointment.email_retried", { targetType: "appointment", targetId: a._id, details: { result: updated.confirmationEmail.status, attempts: updated.confirmationEmail.attempts } });
    res.json({ ok: true, appointment: summary(updated), confirmationEmail: { ...emailState(updated), error: updated.confirmationEmail.lastError || "" } });
  })
);

// ---------------------------------------------------------------- spam

const spamNote = z.object({ note: z.string().trim().max(200).optional().default("") });

// Active → Spam. The enquiry and all its details are kept; an unsent confirmation email is held.
router.post(
  "/appointments/:id/spam",
  requirePermission("appointments:spam"),
  ah(async (req, res) => {
    const { note } = parse(spamNote, req.body || {});
    const id = validId(req.params.id);
    const updated = await markSpam(id, req.admin._id, { note });
    if (!updated) {
      const doc = await Appointment.findById(id).select("deletedAt spam").lean();
      if (!doc) throw notFound("Enquiry not found.");
      if (doc.deletedAt) throw conflict("This enquiry is in Trash. Restore it first.");
      throw conflict("This enquiry is already in Spam.");
    }
    await audit(req, "appointment.marked_spam", { targetType: "appointment", targetId: updated._id, details: { note: note || undefined } });
    res.json({ ok: true, appointment: summary(updated) });
  })
);

// Spam / needs review → Active ("Not spam"). Details and the received time are unchanged.
// A held confirmation email is sent now (once); one already sent is never re-sent.
router.post(
  "/appointments/:id/not-spam",
  requirePermission("appointments:spam"),
  ah(async (req, res) => {
    const id = validId(req.params.id);
    const before = await Appointment.findById(id).select("deletedAt spam").lean();
    if (!before) throw notFound("Enquiry not found.");
    if (before.deletedAt) throw conflict("This enquiry is in Trash. Restore it first.");
    let updated = await markNotSpam(id, req.admin._id);
    if (!updated) throw conflict("This enquiry isn't marked as spam or waiting for review.");
    let email = updated.confirmationEmail?.status || null;
    if (email === "pending") {
      const sent = await deliverConfirmation(updated._id).catch(() => null);
      if (sent) updated = sent;
      email = updated.confirmationEmail?.status || null;
    }
    await audit(req, "appointment.marked_not_spam", { targetType: "appointment", targetId: updated._id, details: { from: before.spam?.status, email: email || "not_tracked" } });
    res.json({ ok: true, appointment: summary(updated), confirmationEmail: { ...emailState(updated), error: updated.confirmationEmail?.lastError || "" } });
  })
);

export default router;
