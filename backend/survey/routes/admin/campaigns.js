// Email campaigns: audiences, manual sends, the recurring 15-day schedule and history.

import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Campaign, CampaignRun, Invitation, Recipient, SURVEY_TYPES } from "../../models/index.js";
import { ah, badRequest, conflict, notFound, parse } from "../../lib/http.js";
import { requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";
import {
  activateCampaign,
  archiveCampaign,
  deliverPending,
  pauseCampaign,
  recipientFilter,
  resumeCampaign,
  retryFailed,
  runStats,
  sendNow,
} from "../../services/campaigns.js";
import { defaultSubject, invitationEmail } from "../../services/emailTemplates.js";
import { config } from "../../config.js";
import { surveyLink } from "../../services/campaigns.js";

const router = express.Router();
const objectId = z.string().regex(/^[a-f0-9]{24}$/, "Invalid id.");

const audienceSchema = z
  .object({
    mode: z.enum(["all", "tags", "selected"]).default("all"),
    tags: z.array(z.string().trim().max(40)).max(20).default([]),
    recipientIds: z.array(objectId).max(5000).default([]),
  })
  .superRefine((a, ctx) => {
    if (a.mode === "tags" && !a.tags.length) ctx.addIssue({ code: "custom", path: ["tags"], message: "Choose at least one group." });
    if (a.mode === "selected" && !a.recipientIds.length) ctx.addIssue({ code: "custom", path: ["recipientIds"], message: "Choose at least one recipient." });
  });

const campaignSchema = z.object({
  name: z.string().trim().min(3, "Give the campaign a name.").max(120),
  surveyType: z.enum(SURVEY_TYPES),
  audience: audienceSchema,
  subject: z.string().trim().max(160).default(""),
  message: z.string().trim().max(1500).default(""),
  recurring: z.boolean().default(true),
  intervalDays: z.coerce.number().int().min(1).max(365).default(config.defaultIntervalDays),
});

// Automatic survey emails (managedFor) are controlled from Surveys, not here: readable
// (history, retries) but not editable, startable or archivable through campaign routes.
async function loadCampaign(id, { allowManaged = false } = {}) {
  if (!mongoose.isValidObjectId(id)) throw notFound("Campaign not found.");
  const campaign = await Campaign.findById(id);
  if (!campaign) throw notFound("Campaign not found.");
  if (campaign.managedFor && !allowManaged) throw conflict("This is a survey's automatic email schedule. Change it on the Surveys page.");
  return campaign;
}

function serialise(c, extra = {}) {
  return {
    id: String(c._id),
    name: c.name,
    surveyType: c.surveyType,
    audience: {
      mode: c.audience?.mode || "all",
      tags: c.audience?.tags || [],
      recipientIds: (c.audience?.recipientIds || []).map(String),
    },
    subject: c.subject,
    message: c.message,
    recurring: c.recurring,
    intervalDays: c.intervalDays,
    status: c.status,
    nextRunAt: c.nextRunAt,
    lastRunAt: c.lastRunAt,
    currentCycle: c.currentCycle,
    cycleStartedAt: c.cycleStartedAt,
    pausedAt: c.pausedAt,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    ...extra,
  };
}

function serialiseRun(r, stats = {}) {
  return {
    id: String(r._id),
    cycle: r.cycle,
    trigger: r.trigger,
    status: r.status,
    scheduledFor: r.scheduledFor,
    startedAt: r.startedAt,
    completedAt: r.completedAt,
    targeted: r.targeted,
    skippedDuplicates: r.skippedDuplicates,
    note: r.note,
    stats: {
      total: stats.total || 0,
      pending: stats.queued || 0,
      held: stats.held || 0,
      // "sent" = handed to the email provider. In log mode (SURVEY_EMAIL_TRANSPORT=log) an
      // invitation is processed but nothing leaves the server: counted as notSent, never as sent.
      sent: (stats.sent || 0) - (stats.notSent || 0),
      notSent: stats.notSent || 0,
      failed: stats.failed || 0,
      cancelled: stats.cancelled || 0,
      delivered: stats.delivered || 0,
      bounced: stats.bounced || 0,
      opened: stats.opened || 0,
      completed: stats.completed || 0,
    },
  };
}

router.get(
  "/campaigns",
  requirePermission("campaigns:read"),
  ah(async (req, res) => {
    const filter = req.query.status === "archived" ? { status: "archived" } : { status: { $ne: "archived" } };
    filter.managedFor = null; // automatic survey emails are shown on the Surveys page
    if (SURVEY_TYPES.includes(req.query.type)) filter.surveyType = req.query.type;
    const campaigns = await Campaign.find(filter).sort({ createdAt: -1 }).lean();

    const lastRuns = await CampaignRun.aggregate([
      { $match: { campaign: { $in: campaigns.map((c) => c._id) } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$campaign", run: { $first: "$$ROOT" } } },
    ]);
    const stats = await runStats(lastRuns.map((r) => r.run._id));
    const audienceCounts = await Promise.all(campaigns.map((c) => Recipient.countDocuments(recipientFilter(c))));
    const byCampaign = new Map(lastRuns.map((r) => [String(r._id), r.run]));

    res.json({
      ok: true,
      emailTransport: config.emailTransport,
      items: campaigns.map((c, i) => {
        const run = byCampaign.get(String(c._id));
        return serialise(c, { audienceSize: audienceCounts[i], lastRun: run ? serialiseRun(run, stats[String(run._id)]) : null });
      }),
    });
  })
);

router.post(
  "/campaigns/preview-audience",
  requirePermission("campaigns:read"),
  ah(async (req, res) => {
    const data = parse(z.object({ surveyType: z.enum(SURVEY_TYPES), audience: audienceSchema }), req.body || {});
    const count = await Recipient.countDocuments(recipientFilter(data));
    res.json({ ok: true, count });
  })
);

router.post(
  "/campaigns/preview-email",
  requirePermission("campaigns:read"),
  ah(async (req, res) => {
    const data = parse(
      z.object({ surveyType: z.enum(SURVEY_TYPES), subject: z.string().max(160).default(""), message: z.string().max(1500).default("") }),
      req.body || {}
    );
    const email = invitationEmail({
      surveyType: data.surveyType,
      name: req.admin.name,
      link: (() => {
        try {
          return surveyLink(data.surveyType, "PREVIEW");
        } catch {
          return "(employee portal not configured)";
        }
      })(),
      subject: data.subject,
      message: data.message,
      expiresAt: new Date(Date.now() + config.invitationTtlDays * 86_400_000),
    });
    res.json({ ok: true, subject: email.subject, html: email.html, defaultSubject: defaultSubject(data.surveyType) });
  })
);

router.post(
  "/campaigns",
  requirePermission("campaigns:manage"),
  ah(async (req, res) => {
    const data = parse(campaignSchema, req.body || {});
    const campaign = await Campaign.create({ ...data, status: "draft", createdBy: req.admin._id, updatedBy: req.admin._id });
    await audit(req, "campaign.created", { targetType: "campaign", targetId: campaign._id, details: { surveyType: data.surveyType, recurring: data.recurring, intervalDays: data.intervalDays } });
    res.status(201).json({ ok: true, campaign: serialise(campaign.toObject()) });
  })
);

router.get(
  "/campaigns/:id",
  requirePermission("campaigns:read"),
  ah(async (req, res) => {
    const campaign = await loadCampaign(req.params.id, { allowManaged: true });
    const runs = await CampaignRun.find({ campaign: campaign._id }).sort({ createdAt: -1 }).limit(100).lean();
    const stats = await runStats(runs.map((r) => r._id));
    const audienceSize = await Recipient.countDocuments(recipientFilter(campaign));
    res.json({
      ok: true,
      emailTransport: config.emailTransport,
      campaign: serialise(campaign.toObject(), { audienceSize }),
      runs: runs.map((r) => serialiseRun(r, stats[String(r._id)])),
    });
  })
);

router.put(
  "/campaigns/:id",
  requirePermission("campaigns:manage"),
  ah(async (req, res) => {
    const campaign = await loadCampaign(req.params.id);
    if (campaign.status === "archived") throw badRequest("Archived campaigns can't be edited.");
    const data = parse(campaignSchema, { ...req.body, surveyType: campaign.surveyType });
    const intervalChanged = data.intervalDays !== campaign.intervalDays;
    campaign.set({ ...data, updatedBy: req.admin._id });
    // Re-anchor the next run when the interval changes on an active schedule.
    if (intervalChanged && campaign.status === "active" && campaign.recurring && campaign.lastRunAt) {
      const next = new Date(campaign.lastRunAt.getTime() + data.intervalDays * 86_400_000);
      campaign.nextRunAt = next > new Date() ? next : new Date();
    }
    if (!data.recurring && campaign.status === "active") campaign.nextRunAt = null;
    // A sent one-off campaign switched to recurring continues from its last send.
    if (data.recurring && campaign.status === "active" && !campaign.nextRunAt) {
      const next = campaign.lastRunAt ? new Date(campaign.lastRunAt.getTime() + data.intervalDays * 86_400_000) : new Date();
      campaign.nextRunAt = next > new Date() ? next : new Date();
    }
    await campaign.save();
    await audit(req, "campaign.updated", { targetType: "campaign", targetId: campaign._id, details: { recurring: data.recurring, intervalDays: data.intervalDays, audienceMode: data.audience.mode } });
    res.json({ ok: true, campaign: serialise(campaign.toObject()) });
  })
);

router.post(
  "/campaigns/:id/activate",
  requirePermission("campaigns:manage"),
  // Sends email to recipients: confirm the password for this action.
  requireRecentAuth,
  ah(async (req, res) => {
    const { startAt } = parse(z.object({ startAt: z.coerce.date().optional() }), req.body || {});
    const campaign = await activateCampaign(await loadCampaign(req.params.id), { startAt });
    await audit(req, "campaign.activated", { targetType: "campaign", targetId: campaign._id, details: { nextRunAt: campaign.nextRunAt } });
    res.json({ ok: true, campaign: serialise(campaign.toObject()) });
  })
);

router.post(
  "/campaigns/:id/pause",
  requirePermission("campaigns:manage"),
  ah(async (req, res) => {
    const { campaign, held } = await pauseCampaign(await loadCampaign(req.params.id));
    await audit(req, "campaign.paused", { targetType: "campaign", targetId: campaign._id, details: { held } });
    res.json({ ok: true, campaign: serialise(campaign.toObject()), held });
  })
);

router.post(
  "/campaigns/:id/resume",
  requirePermission("campaigns:manage"),
  // Sends email to recipients: confirm the password for this action.
  requireRecentAuth,
  ah(async (req, res) => {
    const { campaign, released } = await resumeCampaign(await loadCampaign(req.params.id));
    await audit(req, "campaign.resumed", { targetType: "campaign", targetId: campaign._id, details: { released, nextRunAt: campaign.nextRunAt } });
    res.json({ ok: true, campaign: serialise(campaign.toObject()), released });
  })
);

router.post(
  "/campaigns/:id/send",
  requirePermission("campaigns:manage"),
  // Sends email to recipients: confirm the password for this action.
  requireRecentAuth,
  ah(async (req, res) => {
    const { newCycle } = parse(z.object({ newCycle: z.boolean().default(false) }), req.body || {});
    await loadCampaign(req.params.id); // refuses a survey's automatic schedule
    const run = await sendNow(req.params.id, { admin: req.admin, newCycle });
    await audit(req, "campaign.sent_manually", { targetType: "campaign", targetId: req.params.id, details: { run: String(run._id), cycle: run.cycle, queued: run.queued, skippedDuplicates: run.skippedDuplicates } });
    // Start delivery straight away rather than waiting for the next scheduler tick.
    deliverPending().catch((err) => console.error("[survey] immediate delivery failed:", err.message));
    const campaign = await Campaign.findById(req.params.id).lean();
    res.json({ ok: true, campaign: serialise(campaign), run: serialiseRun(run.toObject()) });
  })
);

router.post(
  "/campaigns/:id/archive",
  requirePermission("campaigns:manage"),
  ah(async (req, res) => {
    const campaign = await archiveCampaign(await loadCampaign(req.params.id));
    await audit(req, "campaign.archived", { targetType: "campaign", targetId: campaign._id });
    res.json({ ok: true, campaign: serialise(campaign.toObject()) });
  })
);

router.post(
  "/campaigns/:id/runs/:runId/retry",
  requirePermission("campaigns:manage"),
  // Sends email to recipients: confirm the password for this action.
  requireRecentAuth,
  ah(async (req, res) => {
    const campaign = await loadCampaign(req.params.id, { allowManaged: true });
    const run = await CampaignRun.findOne({ _id: parse(objectId, req.params.runId), campaign: campaign._id });
    if (!run) throw notFound("Run not found.");
    const requeued = await retryFailed(run._id);
    await audit(req, "campaign.retry_failed", { targetType: "campaign", targetId: campaign._id, details: { run: String(run._id), requeued } });
    deliverPending().catch((err) => console.error("[survey] immediate delivery failed:", err.message));
    res.json({ ok: true, requeued });
  })
);

// Per-recipient invitation status for a run (masked contacts).
router.get(
  "/campaigns/:id/runs/:runId/invitations",
  requirePermission("campaigns:read"),
  ah(async (req, res) => {
    const campaign = await loadCampaign(req.params.id, { allowManaged: true });
    const runId = parse(objectId, req.params.runId);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 50;
    const filter = { campaign: campaign._id, run: runId };
    if (["queued", "held", "sending", "sent", "failed", "cancelled"].includes(req.query.status)) filter.status = req.query.status;
    const [total, docs] = await Promise.all([
      Invitation.countDocuments(filter),
      Invitation.find(filter).sort({ createdAt: 1 }).skip((page - 1) * limit).limit(limit).populate("recipient", "name emailMasked").lean(),
    ]);
    res.json({
      ok: true,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      items: docs.map((d) => ({
        id: String(d._id),
        recipient: d.recipient ? { name: d.recipient.name, email: d.recipient.emailMasked } : { name: "Deleted recipient", email: "" },
        status: d.status,
        attempts: d.attempts,
        lastError: d.lastError,
        sentAt: d.sentAt,
        deliveryStatus: d.deliveryStatus,
        openedAt: d.openedAt,
        completedAt: d.completedAt,
        expiresAt: d.expiresAt,
      })),
    });
  })
);

export default router;
