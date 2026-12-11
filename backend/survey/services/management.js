// Survey management: the simple per-survey controls in the dashboard.
//
// - Active / inactive: Survey.active (an inactive survey's public link shows "not open").
// - Automatic emails: ONE recurring campaign per survey (Campaign.managedFor), run by the
//   existing scheduler — same lease locks, unique indexes (one email per recipient per
//   cycle), idempotency keys, retries and history as any campaign. Recipients: that
//   survey's recipient list (Recipients page), never unsubscribed/bounced/complained ones.
// - "Send survey link": the public survey URL emailed to one address (LinkDelivery).

import { config, employeeSurveyUrl } from "../config.js";
import { Campaign, CampaignRun, LinkDelivery, Recipient, Response, Survey } from "../models/index.js";
import { emailIndex, encrypt, normaliseEmail } from "../lib/crypto.js";
import { maskEmail } from "../lib/mask.js";
import { badRequest, HttpError } from "../lib/http.js";
import { activateCampaign, pauseCampaign, resumeCampaign, runStats } from "./campaigns.js";
import { sendEmail, transportName } from "./mailer.js";
import { invitationEmail } from "./emailTemplates.js";
import { isSuppressed, unsubscribeUrl } from "./suppression.js";

const DAY_MS = 86_400_000;

// The address people use to answer each survey: clients the main website's /survey page,
// employees the employee portal's /survey page (Google sign-in).
export const publicSurveyUrl = (type) => (type === "employee" ? employeeSurveyUrl() || "" : `${config.publicUrl}`);

export async function automationStatus(type) {
  const c = await Campaign.findOne({ managedFor: type }).lean();
  const [eligible, unsubscribed] = await Promise.all([
    Recipient.countDocuments({ audience: type, active: true, suppressedAt: null }),
    Recipient.countDocuments({ audience: type, suppressedAt: { $ne: null } }),
  ]);
  return {
    enabled: c?.status === "active",
    paused: c?.status === "paused",
    intervalDays: c?.intervalDays ?? config.defaultIntervalDays,
    lastSentAt: c?.lastRunAt ?? null,
    nextSendAt: c?.status === "active" ? c.nextRunAt : null,
    recipients: { eligible, unsubscribed },
  };
}

// enabled: start (first emails at the next scheduler tick) / resume; false: pause.
// Changing the interval of a running schedule moves the next send to last send + interval.
export async function setAutomation(type, { enabled, intervalDays }, admin) {
  let c = await Campaign.findOne({ managedFor: type });
  if (!c) {
    c = await Campaign.create({
      name: `Automatic ${type} survey emails`,
      surveyType: type,
      managedFor: type,
      audience: { mode: "all" },
      recurring: true,
      intervalDays,
      status: "draft",
      createdBy: admin?._id,
    });
  }
  const intervalChanged = c.intervalDays !== intervalDays;
  c.intervalDays = intervalDays;
  c.updatedBy = admin?._id;
  if (intervalChanged && c.status === "active" && c.lastRunAt) {
    c.nextRunAt = new Date(Math.max(Date.now(), c.lastRunAt.getTime() + intervalDays * DAY_MS));
  }
  await c.save();
  if (enabled && c.status === "paused") await resumeCampaign(c);
  else if (enabled && c.status === "draft") await activateCampaign(c);
  else if (!enabled && c.status === "active") await pauseCampaign(c);
  return automationStatus(type);
}

const sanitiseError = (msg) => String(msg || "Send failed").replace(/[^\s@<>"']+@[^\s@<>"']+/g, "[address]").slice(0, 300);

function serialiseLink(d, responded = false) {
  return {
    id: String(d._id),
    kind: "individual",
    at: d.createdAt,
    name: d.name,
    email: d.emailMasked,
    status: d.status,
    deliveryStatus: d.deliveryStatus,
    error: d.error,
    sentAt: d.sentAt,
    responded,
  };
}

export async function sendSurveyLink(type, { email, name = "" }, admin) {
  const survey = await Survey.findOne({ type }).lean();
  if (!survey?.active) throw badRequest("Turn this survey on before sending its link.");
  const address = normaliseEmail(email);
  const emailHash = emailIndex(address);
  if (await isSuppressed(emailHash, type)) {
    throw new HttpError(409, "This address has unsubscribed from survey emails (or bounced), so nothing was sent.", { code: "UNSUBSCRIBED" });
  }
  if (config.linkResendHours > 0) {
    // Only a link that actually went out (or is going out right now) blocks a repeat. A log-mode
    // attempt ("not_sent": nothing left the server) or a failed one must not — otherwise the
    // address couldn't be sent the link for real once email delivery is turned on.
    const since = new Date(Date.now() - config.linkResendHours * 3600_000);
    if (await LinkDelivery.exists({ surveyType: type, emailHash, status: { $in: ["sending", "sent"] }, createdAt: { $gte: since } })) {
      throw new HttpError(409, `This link was already sent to this address in the last ${config.linkResendHours} hours.`, { code: "ALREADY_SENT" });
    }
  }

  const link = publicSurveyUrl(type);
  if (!link) throw badRequest("Employee survey links point to the employee portal, which isn't configured yet (EMPLOYEE_PORTAL_URL).");

  const delivery = await LinkDelivery.create({
    surveyType: type,
    name: String(name || "").trim().slice(0, 120),
    emailEnc: encrypt(address),
    emailHash,
    emailMasked: maskEmail(address),
    createdBy: admin?._id,
  });
  const mail = invitationEmail({ surveyType: type, name: delivery.name, link, personal: false, unsubscribeUrl: unsubscribeUrl(type, emailHash) });
  try {
    const result = await sendEmail({
      to: address,
      ...mail,
      idempotencyKey: `survey-link-${delivery._id}`,
      tags: [{ name: "survey", value: type }, { name: "kind", value: "link" }],
      debugLink: link,
    });
    const logged = transportName() === "log";
    await LinkDelivery.updateOne(
      { _id: delivery._id },
      { $set: { status: logged ? "not_sent" : "sent", sentAt: new Date(), providerMessageId: result.id, ...(logged ? { deliveryStatus: "not_sent" } : {}) } }
    );
  } catch (err) {
    await LinkDelivery.updateOne({ _id: delivery._id }, { $set: { status: "failed", error: sanitiseError(err.message) } });
  }
  return serialiseLink(await LinkDelivery.findById(delivery._id).lean());
}

export async function deliveryHistory(type, { limit = 20 } = {}) {
  const links = await LinkDelivery.find({ surveyType: type }).sort({ createdAt: -1 }).limit(limit).lean();
  const responded = await Promise.all(
    links.map((l) => Response.exists({ surveyType: type, emailHash: l.emailHash, submittedAt: { $gte: l.createdAt } }))
  );
  const campaign = await Campaign.findOne({ managedFor: type }).select("_id").lean();
  const runs = campaign ? await CampaignRun.find({ campaign: campaign._id }).sort({ createdAt: -1 }).limit(limit).lean() : [];
  const stats = await runStats(runs.map((r) => r._id));
  return {
    individual: links.map((l, i) => serialiseLink(l, !!responded[i])),
    automatic: runs.map((r) => {
      const s = stats[String(r._id)] || {};
      return {
        id: String(r._id),
        kind: "automatic",
        at: r.createdAt,
        cycle: r.cycle,
        status: r.status,
        recipients: s.total || 0,
        sent: s.sent || 0,
        notSent: s.notSent || 0,
        failed: s.failed || 0,
        skipped: s.cancelled || 0,
        delivered: s.delivered || 0,
        bounced: s.bounced || 0,
        completed: s.completed || 0,
      };
    }),
  };
}

export async function managementOverview() {
  const surveys = await Survey.find({}).lean();
  const out = [];
  for (const type of ["employee", "client"]) {
    const s = surveys.find((x) => x.type === type);
    const [responses, lastLink] = await Promise.all([
      Response.countDocuments({ surveyType: type }),
      LinkDelivery.findOne({ surveyType: type }).sort({ createdAt: -1 }).select("createdAt").lean(),
    ]);
    out.push({
      type,
      title: s?.title || type,
      active: !!s?.active,
      publicUrl: publicSurveyUrl(type),
      responses,
      lastIndividualSendAt: lastLink?.createdAt || null,
      automation: await automationStatus(type),
    });
  }
  return { surveys: out, emailTransport: transportName() };
}
