// Campaign execution: building invitation batches, delivering them with
// retries, and keeping campaign history accurate.
//
// Duplicate prevention is enforced by the database, not by timing:
//   - survey_invitations has a unique index on (campaign, cycle, recipient),
//     so a recipient can receive at most one invitation per campaign cycle;
//   - survey_campaign_runs has a unique index on (campaign, cycle) for
//     scheduled runs, so a cycle can't be started twice by two workers or
//     after a restart;
//   - each email send uses the invitation id as the provider idempotency key,
//     so a retry after a crash mid-send does not produce a second email.

import os from "node:os";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { config, employeeSurveyUrl } from "../config.js";
import { Campaign, CampaignRun, Invitation, Recipient } from "../models/index.js";
import { decrypt, encrypt, hashToken, newToken } from "../lib/crypto.js";
import { conflict, badRequest } from "../lib/http.js";
import { sendEmail, transportName } from "./mailer.js";
import { unsubscribeUrl } from "./suppression.js";
import { invitationEmail } from "./emailTemplates.js";

export const WORKER_ID = `${os.hostname()}:${process.pid}:${crypto.randomBytes(3).toString("hex")}`;

const CAMPAIGN_LOCK_MS = 5 * 60_000;
const SEND_LOCK_MS = 2 * 60_000;
const DAY_MS = 86_400_000;

// Retry backoff: 1 min, 5 min, 30 min, 2 h, ...
export function retryDelayMs(attempt) {
  const steps = [60_000, 5 * 60_000, 30 * 60_000, 2 * 3600_000, 6 * 3600_000];
  return steps[Math.min(attempt - 1, steps.length - 1)];
}

function emailFingerprint({ subject, html }) {
  return crypto.createHash("sha256").update(`${subject}\n${html}`).digest("hex").slice(0, 16);
}

// Where an invitation sends people. Clients: their personal public link. Employees: the
// employee portal's survey page (Google sign-in; the person's identity comes from that
// sign-in, so no token is put in the link). Employees are never sent to the public
// /survey page: without a configured portal the send fails (and is retried later).
export function surveyLink(surveyType, token) {
  if (surveyType === "employee") {
    const url = employeeSurveyUrl();
    if (!url) throw new Error("Employee survey emails need the employee portal (EMPLOYEE_PORTAL_URL) to be configured.");
    return url;
  }
  return `${config.publicUrl}/${surveyType}?invite=${encodeURIComponent(token)}`;
}

export function recipientFilter(campaign) {
  // Never unsubscribed, bounced or complained addresses.
  const filter = { audience: campaign.surveyType, active: true, suppressedAt: null };
  const mode = campaign.audience?.mode || "all";
  if (mode === "tags") filter.tags = { $in: campaign.audience.tags || [] };
  if (mode === "selected") filter._id = { $in: campaign.audience.recipientIds || [] };
  return filter;
}

async function acquireCampaignLock(campaignId) {
  const now = new Date();
  return Campaign.findOneAndUpdate(
    { _id: campaignId, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
    { $set: { lockedUntil: new Date(now.getTime() + CAMPAIGN_LOCK_MS), lockedBy: WORKER_ID } },
    { new: true }
  );
}

async function releaseCampaignLock(campaignId, extra = {}) {
  await Campaign.updateOne(
    { _id: campaignId, lockedBy: WORKER_ID },
    { $set: { ...extra, lockedUntil: null, lockedBy: null } }
  );
}

// Creates (or resumes) a run and queues one invitation per eligible recipient
// that has not already been invited in this cycle.
export async function queueRun(campaign, { trigger, cycle, scheduledFor = null, triggeredBy = null }) {
  let run;
  try {
    run = await CampaignRun.create({
      campaign: campaign._id,
      surveyType: campaign.surveyType,
      cycle,
      trigger,
      scheduledFor,
      triggeredBy,
      status: "preparing",
    });
  } catch (err) {
    if (err?.code !== 11000) throw err;
    // The cycle was already started (e.g. crash before the campaign was updated): resume it.
    run = await CampaignRun.findOne({ campaign: campaign._id, cycle, trigger: "schedule" });
  }

  const recipients = await Recipient.find(recipientFilter(campaign)).select("_id").lean();
  const alreadyInvited = new Set(
    (await Invitation.find({ campaign: campaign._id, cycle }).select("recipient").lean()).map((i) => String(i.recipient))
  );
  const toInvite = recipients.filter((r) => !alreadyInvited.has(String(r._id)));

  const status = campaign.status === "paused" ? "held" : "queued";
  const expiresAt = new Date(Date.now() + config.invitationTtlDays * DAY_MS);
  const docs = toInvite.map((r) => {
    const token = newToken();
    return {
      campaign: campaign._id,
      run: run._id,
      cycle,
      surveyType: campaign.surveyType,
      recipient: r._id,
      tokenHash: hashToken(token),
      tokenEnc: encrypt(token),
      expiresAt,
      status,
      nextAttemptAt: new Date(),
    };
  });

  let inserted = 0;
  if (docs.length) {
    try {
      const result = await Invitation.insertMany(docs, { ordered: false });
      inserted = result.length;
    } catch (err) {
      // Duplicates (a concurrent run got there first) are skipped by the unique index.
      if (!(err instanceof mongoose.mongo.MongoBulkWriteError) && err?.code !== 11000) throw err;
      inserted = err.insertedDocs?.length ?? err.result?.insertedCount ?? 0;
    }
  }

  const queued = await Invitation.countDocuments({ run: run._id });
  const skipped = recipients.length - toInvite.length + (toInvite.length - inserted);
  await CampaignRun.updateOne(
    { _id: run._id },
    {
      $set: {
        targeted: recipients.length,
        queued,
        skippedDuplicates: skipped,
        status: queued ? "sending" : "no_recipients",
        completedAt: queued ? null : new Date(),
        note: recipients.length ? "" : "No active recipients matched this campaign's audience.",
      },
    }
  );
  return CampaignRun.findById(run._id);
}

// Scheduled execution: called by the scheduler for every due recurring campaign.
export async function processDueCampaigns({ now = new Date(), limit = 20 } = {}) {
  const processed = [];
  for (let i = 0; i < limit; i += 1) {
    const campaign = await Campaign.findOneAndUpdate(
      {
        status: "active",
        recurring: true,
        nextRunAt: { $lte: now },
        $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }],
      },
      { $set: { lockedUntil: new Date(Date.now() + CAMPAIGN_LOCK_MS), lockedBy: WORKER_ID } },
      { new: true, sort: { nextRunAt: 1 } }
    );
    if (!campaign) break;

    try {
      const intervalMs = campaign.intervalDays * DAY_MS;
      const scheduledFor = campaign.nextRunAt;
      // If the server was down for longer than a cycle, run once and move on —
      // never send a backlog of missed cycles.
      let next = scheduledFor.getTime() + intervalMs;
      while (next <= now.getTime()) next += intervalMs;

      const cycle = campaign.currentCycle + 1;
      const run = await queueRun(campaign, { trigger: "schedule", cycle, scheduledFor });
      await releaseCampaignLock(campaign._id, {
        currentCycle: cycle,
        cycleStartedAt: now,
        lastRunAt: now,
        nextRunAt: new Date(next),
      });
      processed.push({ campaign: campaign._id, run: run._id, cycle });
    } catch (err) {
      console.error(`[survey-scheduler] campaign ${campaign._id} failed:`, err.message);
      await releaseCampaignLock(campaign._id);
    }
  }
  return processed;
}

// Manual "send now". Sends within the current cycle (only to recipients not yet
// invited in it) unless a new cycle is requested or none has started.
export async function sendNow(campaignId, { admin, newCycle = false } = {}) {
  const existing = await Campaign.findById(campaignId);
  if (!existing) throw badRequest("Campaign not found.");
  if (existing.status === "archived") throw badRequest("This campaign is archived.");
  if (existing.status === "paused") throw badRequest("This campaign is paused. Resume it before sending.");

  const campaign = await acquireCampaignLock(campaignId);
  if (!campaign) throw conflict("This campaign is being processed right now. Please try again in a minute.");

  try {
    const now = new Date();
    const startCycle = newCycle || campaign.currentCycle === 0;
    const cycle = startCycle ? campaign.currentCycle + 1 : campaign.currentCycle;
    const run = await queueRun(campaign, { trigger: "manual", cycle, triggeredBy: admin?._id || null });

    const update = { lastRunAt: now, updatedBy: admin?._id };
    if (startCycle) {
      update.currentCycle = cycle;
      update.cycleStartedAt = now;
      // Keep the 15-day rhythm: the next automatic cycle is one interval after this one.
      if (campaign.recurring && campaign.status === "active") {
        update.nextRunAt = new Date(now.getTime() + campaign.intervalDays * DAY_MS);
      }
    }
    if (!campaign.recurring && campaign.status === "draft") update.status = "active";
    await releaseCampaignLock(campaign._id, update);
    return run;
  } catch (err) {
    await releaseCampaignLock(campaign._id);
    throw err;
  }
}

export async function activateCampaign(campaign, { startAt } = {}) {
  if (!campaign.recurring) throw badRequest("Only recurring campaigns have a schedule. Use “Send now”.");
  if (campaign.status === "archived") throw badRequest("This campaign is archived.");
  if (campaign.status === "active") throw badRequest("The schedule is already running.");
  if (campaign.status === "paused") throw badRequest("This campaign is paused. Use “Resume”.");
  const now = new Date();
  campaign.status = "active";
  campaign.pausedAt = null;
  campaign.nextRunAt = startAt && startAt > now ? startAt : now;
  await campaign.save();
  await Invitation.updateMany({ campaign: campaign._id, status: "held" }, { $set: { status: "queued", nextAttemptAt: now } });
  return campaign;
}

export async function pauseCampaign(campaign) {
  if (campaign.status !== "active") throw badRequest("Only an active campaign can be paused.");
  campaign.status = "paused";
  campaign.pausedAt = new Date();
  await campaign.save();
  const held = await Invitation.updateMany({ campaign: campaign._id, status: "queued" }, { $set: { status: "held" } });
  return { campaign, held: held.modifiedCount };
}

export async function resumeCampaign(campaign) {
  if (campaign.status !== "paused") throw badRequest("Only a paused campaign can be resumed.");
  const now = new Date();
  campaign.status = "active";
  campaign.pausedAt = null;
  // If a cycle came due while paused, run it at the next scheduler tick.
  if (campaign.recurring && (!campaign.nextRunAt || campaign.nextRunAt < now)) campaign.nextRunAt = now;
  await campaign.save();
  const released = await Invitation.updateMany(
    { campaign: campaign._id, status: "held" },
    { $set: { status: "queued", nextAttemptAt: now } }
  );
  return { campaign, released: released.modifiedCount };
}

export async function archiveCampaign(campaign) {
  campaign.status = "archived";
  await campaign.save();
  await Invitation.updateMany(
    { campaign: campaign._id, status: { $in: ["queued", "held"] } },
    { $set: { status: "cancelled", lastError: "Campaign archived" } }
  );
  return campaign;
}

export async function retryFailed(runId) {
  const result = await Invitation.updateMany(
    { run: runId, status: "failed" },
    { $set: { status: "queued", attempts: 0, nextAttemptAt: new Date(), lastError: "" }, $inc: { sendGeneration: 1 } }
  );
  if (result.modifiedCount) await CampaignRun.updateOne({ _id: runId }, { $set: { status: "sending", completedAt: null } });
  return result.modifiedCount;
}

// Delivers queued invitations (and retries due ones). Returns counters.
export async function deliverPending({ limit = config.sendBatchSize } = {}) {
  const stats = { sent: 0, failed: 0, retried: 0, cancelled: 0 };
  const touchedRuns = new Set();

  for (let i = 0; i < limit; i += 1) {
    const now = new Date();
    const inv = await Invitation.findOneAndUpdate(
      {
        $or: [
          { status: "queued", nextAttemptAt: { $lte: now } },
          // Recover sends interrupted by a crash; the idempotency key prevents a double email.
          { status: "sending", lockedUntil: { $lte: now } },
        ],
      },
      { $set: { status: "sending", lockedUntil: new Date(now.getTime() + SEND_LOCK_MS) }, $inc: { attempts: 1 } },
      { new: true, sort: { nextAttemptAt: 1 } }
    ).select("+tokenEnc");
    if (!inv) break;
    touchedRuns.add(String(inv.run));

    const [campaign, recipient] = await Promise.all([
      Campaign.findById(inv.campaign).lean(),
      Recipient.findById(inv.recipient).select("+emailEnc").lean(),
    ]);

    if (!campaign || campaign.status === "archived" || !recipient || !recipient.active || recipient.suppressedAt) {
      const reason = !recipient?.active ? "Recipient inactive" : recipient?.suppressedAt ? `Recipient ${recipient.suppressionReason || "unsubscribed"}` : "Campaign archived";
      await Invitation.updateOne({ _id: inv._id }, { $set: { status: "cancelled", lockedUntil: null, lastError: reason } });
      stats.cancelled += 1;
      continue;
    }
    if (campaign.status === "paused") {
      await Invitation.updateOne({ _id: inv._id }, { $set: { status: "held", lockedUntil: null }, $inc: { attempts: -1 } });
      continue;
    }

    try {
      // Links held for a long time (e.g. a paused campaign) must not go out already expired.
      if (inv.expiresAt.getTime() < Date.now() + DAY_MS) {
        inv.expiresAt = new Date(Date.now() + config.invitationTtlDays * DAY_MS);
        await Invitation.updateOne({ _id: inv._id }, { $set: { expiresAt: inv.expiresAt } });
      }
      const token = decrypt(inv.tokenEnc);
      const link = surveyLink(inv.surveyType, token);
      const email = invitationEmail({
        surveyType: inv.surveyType,
        name: recipient.name,
        link,
        subject: campaign.subject,
        message: campaign.message,
        expiresAt: inv.expiresAt,
        unsubscribeUrl: unsubscribeUrl(inv.surveyType, recipient.emailHash),
      });
      const result = await sendEmail({
        to: decrypt(recipient.emailEnc),
        ...email,
        // Stable across automatic retries (no double sends after a crash). A manual
        // retry or a changed email starts a new generation, because Resend rejects a
        // reused key whose payload differs (409 invalid_idempotent_request).
        idempotencyKey: `survey-invitation-${inv._id}-${inv.sendGeneration || 0}-${emailFingerprint(email)}`,
        tags: [
          { name: "survey", value: inv.surveyType },
          { name: "campaign", value: String(inv.campaign) },
        ],
        debugLink: link,
      });
      await Invitation.updateOne(
        { _id: inv._id },
        {
          $set: {
            status: "sent",
            sentAt: new Date(),
            providerMessageId: result.id,
            lockedUntil: null,
            lastError: "",
            // Log transport: recorded, but nothing actually left the server.
            ...(transportName() === "log" ? { deliveryStatus: "not_sent", deliveryUpdatedAt: new Date() } : {}),
          },
        }
      );
      await Recipient.updateOne({ _id: recipient._id }, { $set: { lastInvitedAt: new Date() } });
      stats.sent += 1;
    } catch (err) {
      const retryable = err.retryable !== false && inv.attempts < config.maxSendAttempts;
      await Invitation.updateOne(
        { _id: inv._id },
        {
          $set: {
            status: retryable ? "queued" : "failed",
            nextAttemptAt: new Date(Date.now() + retryDelayMs(inv.attempts)),
            lockedUntil: null,
            lastError: String(err.message || "Send failed").slice(0, 500),
          },
        }
      );
      if (retryable) stats.retried += 1;
      else stats.failed += 1;
    }
  }

  await finaliseRuns([...touchedRuns]);
  return stats;
}

// Marks runs complete once nothing is left to send.
export async function finaliseRuns(runIds) {
  const filter = runIds?.length ? { _id: { $in: runIds }, status: "sending" } : { status: "sending" };
  const runs = await CampaignRun.find(filter).select("_id").lean();
  for (const run of runs) {
    const pending = await Invitation.countDocuments({ run: run._id, status: { $in: ["queued", "sending", "held"] } });
    if (pending) continue;
    const failed = await Invitation.countDocuments({ run: run._id, status: "failed" });
    await CampaignRun.updateOne(
      { _id: run._id, status: "sending" },
      { $set: { status: failed ? "completed_with_errors" : "completed", completedAt: new Date() } }
    );
  }
}

// Per-run invitation counters for campaign history.
export async function runStats(runIds) {
  if (!runIds.length) return {};
  const rows = await Invitation.aggregate([
    { $match: { run: { $in: runIds.map((id) => new mongoose.Types.ObjectId(String(id))) } } },
    {
      $group: {
        _id: "$run",
        total: { $sum: 1 },
        queued: { $sum: { $cond: [{ $in: ["$status", ["queued", "sending", "held"]] }, 1, 0] } },
        held: { $sum: { $cond: [{ $eq: ["$status", "held"] }, 1, 0] } },
        sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
        delivered: { $sum: { $cond: [{ $eq: ["$deliveryStatus", "delivered"] }, 1, 0] } },
        bounced: { $sum: { $cond: [{ $in: ["$deliveryStatus", ["bounced", "complained"]] }, 1, 0] } },
        notSent: { $sum: { $cond: [{ $eq: ["$deliveryStatus", "not_sent"] }, 1, 0] } },
        opened: { $sum: { $cond: [{ $ne: ["$openedAt", null] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $ne: ["$completedAt", null] }, 1, 0] } },
      },
    },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r]));
}
