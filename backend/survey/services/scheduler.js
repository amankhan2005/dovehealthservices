// Background scheduler for recurring invitations.
//
// All schedule state lives in MongoDB (campaign.nextRunAt, invitation status),
// so nothing is lost on restart: on boot the next tick picks up any campaign
// that came due and any invitation still queued or interrupted mid-send.
// Several processes can run the scheduler safely — work is claimed with
// atomic lease locks and guarded by unique indexes (see campaigns.js).

import { config } from "../config.js";
import { AuditLog, Response, SchedulerStatus } from "../models/index.js";
import { runAppointmentMaintenance } from "./appointments.js";
import { deliverPending, finaliseRuns, processDueCampaigns, WORKER_ID } from "./campaigns.js";

let timer = null;
let running = false;
let lastRetentionRun = 0;

async function applyRetention() {
  if (Date.now() - lastRetentionRun < 3600_000) return;
  lastRetentionRun = Date.now();
  // Website appointment enquiries: Trash older than 7 days, interrupted confirmation emails
  // (the web server also runs this itself; running both is harmless).
  await runAppointmentMaintenance();
  if (config.responseRetentionDays > 0) {
    const cutoff = new Date(Date.now() - config.responseRetentionDays * 86_400_000);
    const { deletedCount } = await Response.deleteMany({ submittedAt: { $lt: cutoff } });
    if (deletedCount) {
      await AuditLog.create({ action: "retention.responses_purged", details: { deletedCount, cutoff } });
    }
  }
  if (config.auditRetentionDays > 0) {
    const cutoff = new Date(Date.now() - config.auditRetentionDays * 86_400_000);
    await AuditLog.deleteMany({ at: { $lt: cutoff } });
  }
}

async function recordTick(source, update) {
  try {
    await SchedulerStatus.updateOne({ _id: source }, update, { upsert: true });
  } catch (err) {
    console.error("[survey-scheduler] could not record heartbeat:", err.message);
  }
}

// `source` identifies who ran the tick: "in-process" (web server), "worker", or "cron".
export async function runSchedulerTick({ source = "in-process" } = {}) {
  if (running) return null;
  running = true;
  try {
    const campaigns = await processDueCampaigns();
    let delivery = { sent: 0, failed: 0, retried: 0, cancelled: 0 };
    // Keep sending in batches while there is work, up to a bounded amount per tick.
    for (let i = 0; i < 10; i += 1) {
      const batch = await deliverPending();
      delivery = Object.fromEntries(Object.keys(delivery).map((k) => [k, delivery[k] + batch[k]]));
      if (batch.sent + batch.failed + batch.retried + batch.cancelled < config.sendBatchSize) break;
    }
    await finaliseRuns();
    await applyRetention();
    if (campaigns.length || delivery.sent || delivery.failed || delivery.retried) {
      console.log(`[survey-scheduler] runs=${campaigns.length} sent=${delivery.sent} retry=${delivery.retried} failed=${delivery.failed}`);
    }
    const now = new Date();
    await recordTick(source, {
      $set: { lastTickAt: now, lastSuccessAt: now, worker: WORKER_ID },
      $inc: { ticks: 1, runsStarted: campaigns.length, sent: delivery.sent, retried: delivery.retried, failed: delivery.failed },
    });
    return { campaigns, delivery };
  } catch (err) {
    console.error("[survey-scheduler] tick failed:", err.message);
    const now = new Date();
    await recordTick(source, {
      $set: { lastTickAt: now, worker: WORKER_ID, lastError: String(err.message).slice(0, 300), lastErrorAt: now },
      $inc: { ticks: 1 },
    });
    return null;
  } finally {
    running = false;
  }
}

export function startScheduler({ source = "in-process" } = {}) {
  if (timer) return;
  console.log(`[survey-scheduler] started (${WORKER_ID}, every ${Math.round(config.schedulerIntervalMs / 1000)}s, email=${config.emailTransport})`);
  // First tick shortly after boot, to pick up anything due during downtime.
  setTimeout(() => runSchedulerTick({ source }), 5_000).unref();
  timer = setInterval(() => runSchedulerTick({ source }), config.schedulerIntervalMs);
}

export function stopScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
}
