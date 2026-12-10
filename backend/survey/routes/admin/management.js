// Survey management (dashboard → Surveys): per-survey on/off, public link, "Send survey link",
// automatic emails and delivery history. See services/management.js.

import express from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { config } from "../../config.js";
import { LinkDelivery, Response, Survey, SURVEY_TYPES } from "../../models/index.js";
import { ah, notFound, parse } from "../../lib/http.js";
import { decrypt } from "../../lib/crypto.js";
import { consumeStepUp, reauthRequired, requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";
import { automationStatus, deliveryHistory, managementOverview, sendSurveyLink, setAutomation } from "../../services/management.js";

const router = express.Router();
const typeParam = z.enum(SURVEY_TYPES);

// Individual sends: a fixed template to one address at a time, at most 60 an hour.
const sendLinkLimiter = rateLimit({
  windowMs: 3600_000,
  limit: config.isTest ? 6000 : 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { ok: false, message: "Too many survey links sent this hour. Please try again later." },
});

router.get(
  "/management",
  requirePermission("analytics:read"),
  ah(async (req, res) => res.json({ ok: true, ...(await managementOverview()) }))
);

router.put(
  "/management/:type/active",
  requirePermission("surveys:manage"),
  ah(async (req, res) => {
    const type = parse(typeParam, req.params.type);
    const { active } = parse(z.object({ active: z.boolean() }), req.body || {});
    const result = await Survey.updateOne({ type }, { $set: { active, updatedBy: req.admin._id } });
    if (!result.matchedCount) throw notFound("Survey not found.");
    await audit(req, active ? "survey.activated" : "survey.deactivated", { targetType: "survey", targetId: type });
    res.json({ ok: true, type, active });
  })
);

router.put(
  "/management/:type/automation",
  requirePermission("campaigns:manage"),
  ah(async (req, res) => {
    const type = parse(typeParam, req.params.type);
    const data = parse(z.object({ enabled: z.boolean(), intervalDays: z.coerce.number().int().min(1).max(365) }), req.body || {});
    // Turning on (or keeping on) automatic emails sends to the whole list: confirm the password.
    if (data.enabled && !(await consumeStepUp(req))) return reauthRequired(res);
    const before = await automationStatus(type);
    const after = await setAutomation(type, data, req.admin);
    await audit(req, "survey.automation_updated", {
      targetType: "survey",
      targetId: type,
      details: { before: { enabled: before.enabled, intervalDays: before.intervalDays }, after: { enabled: after.enabled, intervalDays: after.intervalDays } },
    });
    res.json({ ok: true, automation: after });
  })
);

router.post(
  "/management/:type/send-link",
  requirePermission("campaigns:manage"),
  sendLinkLimiter,
  ah(async (req, res) => {
    const type = parse(typeParam, req.params.type);
    const data = parse(
      z.object({
        email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
        name: z.string().trim().max(120).optional().default(""),
      }),
      req.body || {}
    );
    const delivery = await sendSurveyLink(type, data, req.admin);
    await audit(req, "survey.link_sent", { targetType: "link_delivery", targetId: delivery.id, details: { surveyType: type, status: delivery.status } });
    res.status(201).json({ ok: true, delivery });
  })
);

router.get(
  "/management/:type/history",
  requirePermission("campaigns:read"),
  ah(async (req, res) => {
    const type = parse(typeParam, req.params.type);
    res.json({ ok: true, ...(await deliveryHistory(type)) });
  })
);

// Responses submitted from the address a link was sent to (matched by the encrypted-email
// index, after the send). Masked; opening one is the normal response view.
router.get(
  "/management/deliveries/:id/responses",
  requirePermission("responses:read"),
  ah(async (req, res) => {
    const d = await LinkDelivery.findById(req.params.id).lean();
    if (!d) throw notFound("Delivery not found.");
    const items = await Response.find({ surveyType: d.surveyType, emailHash: d.emailHash, submittedAt: { $gte: d.createdAt } })
      .sort({ submittedAt: -1 })
      .limit(50)
      .select("respondentName emailMasked submittedAt ratingAverage surveyType")
      .lean();
    await audit(req, "delivery.responses_viewed", { targetType: "link_delivery", targetId: d._id, details: { surveyType: d.surveyType, count: items.length } });
    res.json({
      ok: true,
      items: items.map((r) => ({ id: String(r._id), surveyType: r.surveyType, name: r.respondentName, email: r.emailMasked, submittedAt: r.submittedAt, ratingAverage: r.ratingAverage })),
    });
  })
);

router.post(
  "/management/deliveries/:id/reveal-contact",
  requirePermission("contacts:reveal"),
  requireRecentAuth,
  ah(async (req, res) => {
    const reason = z.string().trim().min(3, "Please give a short reason.").max(200).parse(req.body?.reason ?? "");
    const d = await LinkDelivery.findById(req.params.id).select("+emailEnc surveyType").lean();
    if (!d) throw notFound("Delivery not found.");
    await audit(req, "contact.revealed", { targetType: "link_delivery", targetId: d._id, details: { surveyType: d.surveyType, reason } });
    res.set("Cache-Control", "no-store");
    res.json({ ok: true, email: decrypt(d.emailEnc) });
  })
);

export default router;
