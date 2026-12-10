// Recipient lists, maintained separately for employees and clients.

import express from "express";
import { z } from "zod";
import { Invitation, Recipient, SURVEY_TYPES } from "../../models/index.js";
import { ah, badRequest, conflict, escapeRegex, notFound, parse } from "../../lib/http.js";
import { decrypt, emailIndex, encrypt, normaliseEmail } from "../../lib/crypto.js";
import { maskEmail, maskPhone, normalisePhone } from "../../lib/mask.js";
import { requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";
import { applySuppressions } from "../../services/suppression.js";

const router = express.Router();
const audienceSchema = z.enum(SURVEY_TYPES);

const tagsSchema = z
  .array(z.string().trim().min(1).max(40).regex(/^[\p{L}\p{N} &/_-]+$/u, "Tags can use letters, numbers, spaces, & / _ -"))
  .max(10)
  .default([]);

const recipientSchema = z.object({
  audience: audienceSchema,
  name: z.string().trim().min(2, "Enter the full name.").max(120),
  email: z.string().trim().toLowerCase().max(254).email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s().-]*$/, "Enter a valid phone number.")
    .optional()
    .default(""),
  tags: tagsSchema,
  active: z.boolean().default(true),
});

function contactFields({ email, phone }) {
  const e = normaliseEmail(email);
  const p = normalisePhone(phone);
  return {
    emailEnc: encrypt(e),
    emailHash: emailIndex(e),
    emailMasked: maskEmail(e),
    phoneEnc: p ? encrypt(p) : "",
    phoneMasked: p ? maskPhone(p) : "",
  };
}

function serialise(r) {
  return {
    id: String(r._id),
    audience: r.audience,
    name: r.name,
    email: r.emailMasked,
    phone: r.phoneMasked || "",
    tags: r.tags || [],
    active: r.active,
    // Unsubscribed, bounced or complained: never emailed (shown in the list).
    suppressed: r.suppressionReason ? r.suppressionReason : r.suppressedAt ? "unsubscribed" : null,
    lastInvitedAt: r.lastInvitedAt,
    lastCompletedAt: r.lastCompletedAt,
    createdAt: r.createdAt,
  };
}

router.get(
  "/recipients",
  requirePermission("recipients:read"),
  ah(async (req, res) => {
    const params = parse(
      z.object({
        audience: audienceSchema,
        q: z.string().trim().max(120).optional(),
        tag: z.string().trim().max(40).optional(),
        status: z.enum(["active", "inactive", "all"]).default("all"),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(5).max(200).default(25),
      }),
      req.query
    );
    const filter = { audience: params.audience };
    if (params.status !== "all") filter.active = params.status === "active";
    if (params.tag) filter.tags = params.tag;
    if (params.q) {
      filter.$or = [{ name: { $regex: escapeRegex(params.q), $options: "i" } }];
      if (params.q.includes("@")) filter.$or.push({ emailHash: emailIndex(params.q) });
    }
    const [total, docs, tags, activeCount] = await Promise.all([
      Recipient.countDocuments(filter),
      Recipient.find(filter).sort({ name: 1 }).skip((params.page - 1) * params.limit).limit(params.limit).lean(),
      Recipient.distinct("tags", { audience: params.audience }),
      Recipient.countDocuments({ audience: params.audience, active: true }),
    ]);
    res.json({
      ok: true,
      total,
      activeCount,
      page: params.page,
      pages: Math.max(1, Math.ceil(total / params.limit)),
      tags: tags.sort(),
      items: docs.map(serialise),
    });
  })
);

router.post(
  "/recipients",
  requirePermission("recipients:manage"),
  ah(async (req, res) => {
    const data = parse(recipientSchema, req.body || {});
    if (await Recipient.exists({ audience: data.audience, emailHash: emailIndex(data.email) })) {
      throw conflict("A recipient with this email is already on this list.");
    }
    const recipient = await Recipient.create({
      audience: data.audience,
      name: data.name,
      tags: data.tags,
      active: data.active,
      ...contactFields(data),
      createdBy: req.admin._id,
    });
    await applySuppressions(data.audience);
    await audit(req, "recipient.created", { targetType: "recipient", targetId: recipient._id, details: { audience: data.audience } });
    res.status(201).json({ ok: true, recipient: serialise(recipient.toObject()) });
  })
);

// Email/phone are only replaced when new values are provided, so editing a
// name never requires seeing the full address.
router.put(
  "/recipients/:id",
  requirePermission("recipients:manage"),
  ah(async (req, res) => {
    const recipient = await Recipient.findById(req.params.id);
    if (!recipient) throw notFound("Recipient not found.");
    const data = parse(
      recipientSchema.partial({ email: true, phone: true }).extend({ audience: audienceSchema.optional() }),
      req.body || {}
    );
    const update = { name: data.name, tags: data.tags, active: data.active };
    const changed = [];
    if (data.email) {
      const hash = emailIndex(data.email);
      if (hash !== recipient.emailHash && (await Recipient.exists({ audience: recipient.audience, emailHash: hash }))) {
        throw conflict("Another recipient on this list already uses that email.");
      }
      Object.assign(update, { emailEnc: encrypt(normaliseEmail(data.email)), emailHash: hash, emailMasked: maskEmail(data.email) });
      changed.push("email");
    }
    if (data.phone !== undefined && req.body.phone !== undefined) {
      const p = normalisePhone(data.phone);
      Object.assign(update, { phoneEnc: p ? encrypt(p) : "", phoneMasked: p ? maskPhone(p) : "" });
      changed.push("phone");
    }
    recipient.set(update);
    await recipient.save();
    await audit(req, "recipient.updated", { targetType: "recipient", targetId: recipient._id, details: { changed, active: recipient.active } });
    res.json({ ok: true, recipient: serialise(recipient.toObject()) });
  })
);

router.patch(
  "/recipients/:id/status",
  requirePermission("recipients:manage"),
  ah(async (req, res) => {
    const { active } = parse(z.object({ active: z.boolean() }), req.body || {});
    const recipient = await Recipient.findByIdAndUpdate(req.params.id, { $set: { active } }, { new: true }).lean();
    if (!recipient) throw notFound("Recipient not found.");
    if (!active) {
      await Invitation.updateMany(
        { recipient: recipient._id, status: { $in: ["queued", "held"] } },
        { $set: { status: "cancelled", lastError: "Recipient deactivated" } }
      );
    }
    await audit(req, active ? "recipient.activated" : "recipient.deactivated", { targetType: "recipient", targetId: recipient._id });
    res.json({ ok: true, recipient: serialise(recipient) });
  })
);

// Permanent removal (e.g. a data-deletion request). Invitation history keeps
// only the anonymous counts.
router.delete(
  "/recipients/:id",
  requirePermission("recipients:manage"),
  ah(async (req, res) => {
    const recipient = await Recipient.findByIdAndDelete(req.params.id).lean();
    if (!recipient) throw notFound("Recipient not found.");
    await Invitation.updateMany(
      { recipient: recipient._id, status: { $in: ["queued", "held"] } },
      { $set: { status: "cancelled", lastError: "Recipient deleted" } }
    );
    await audit(req, "recipient.deleted", { targetType: "recipient", targetId: recipient._id, details: { audience: recipient.audience } });
    res.json({ ok: true });
  })
);

router.post(
  "/recipients/:id/reveal-contact",
  requirePermission("contacts:reveal"),
  requireRecentAuth,
  ah(async (req, res) => {
    const reason = z.string().trim().min(3, "Please give a short reason.").max(200).parse(req.body?.reason ?? "");
    const r = await Recipient.findById(req.params.id).select("+emailEnc +phoneEnc audience").lean();
    if (!r) throw notFound("Recipient not found.");
    await audit(req, "contact.revealed", { targetType: "recipient", targetId: r._id, details: { audience: r.audience, reason } });
    res.set("Cache-Control", "no-store");
    res.json({ ok: true, email: decrypt(r.emailEnc), phone: r.phoneEnc ? decrypt(r.phoneEnc) : "" });
  })
);

// Bulk import (the dashboard parses CSV and sends rows).
router.post(
  "/recipients/import",
  requirePermission("recipients:manage"),
  ah(async (req, res) => {
    const { audience, rows, updateExisting } = parse(
      z.object({
        audience: audienceSchema,
        updateExisting: z.boolean().default(false),
        rows: z.array(z.record(z.string(), z.unknown())).min(1, "The file has no rows.").max(5000, "Import at most 5,000 rows at a time."),
      }),
      req.body || {}
    );

    const result = { created: 0, updated: 0, skipped: 0, errors: [] };
    const seen = new Set();
    for (let i = 0; i < rows.length; i += 1) {
      const raw = rows[i];
      const tags = typeof raw.tags === "string" ? raw.tags.split(/[;|]/).map((t) => t.trim()).filter(Boolean) : raw.tags;
      const parsed = recipientSchema.safeParse({ audience, name: raw.name, email: raw.email, phone: raw.phone ?? "", tags: tags ?? [] });
      if (!parsed.success) {
        result.errors.push({ row: i + 2, message: parsed.error.issues[0].message });
        continue;
      }
      const data = parsed.data;
      const hash = emailIndex(data.email);
      if (seen.has(hash)) {
        result.skipped += 1;
        continue;
      }
      seen.add(hash);
      const existing = await Recipient.findOne({ audience, emailHash: hash });
      if (existing) {
        if (updateExisting) {
          existing.set({ name: data.name, tags: data.tags.length ? data.tags : existing.tags, ...(data.phone ? contactFields(data) : {}) });
          await existing.save();
          result.updated += 1;
        } else {
          result.skipped += 1;
        }
        continue;
      }
      await Recipient.create({ audience, name: data.name, tags: data.tags, active: true, ...contactFields(data), createdBy: req.admin._id });
      result.created += 1;
    }
    if (result.errors.length > 50) result.errors = result.errors.slice(0, 50);
    if (!result.created && !result.updated && !result.skipped && result.errors.length) {
      throw badRequest("No rows could be imported. Check the column names: name, email, phone (optional), tags (optional).", { rows: result.errors });
    }
    await applySuppressions(audience);
    await audit(req, "recipient.imported", { targetType: "recipients", targetId: audience, details: { ...result, errors: result.errors.length } });
    res.json({ ok: true, ...result });
  })
);

export default router;
