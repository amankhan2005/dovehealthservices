// Website appointment requests: validation, saving, the customer's confirmation email,
// Trash and the 7-day permanent removal.
//
// Used by the public forms (controllers/appointment.controllers.js: the Book an
// Appointment page; controllers/enquiry.Controllers.js: the home page "Request an
// appointment" card) and by the Super Admin dashboard (routes/admin/appointments.js).
//
// Rules:
// * Everything is validated here, on the server. Unknown fields (status, createdAt,
//   deletedAt, confirmationEmail, …) are ignored: the request can't set internal fields.
// * "Inquiry received" is the server's createdAt. The customer's preferred date is a
//   calendar date (YYYY-MM-DD) kept as text, so it can never shift by a time zone.
// * The confirmation email is attempted only after the enquiry is saved, at most once at a
//   time (atomic claim), and its outcome is recorded. A failed email never removes the
//   enquiry. Retrying never creates a second enquiry.
// * Deleting moves an enquiry to Trash; it is removed permanently 7 days later.
// * Every valid submission is saved. Spam checks (spamGuard.js) only classify it:
//   Active (ok / needs review) or Spam. Spam and "needs review" get no confirmation email
//   until an admin marks them "Not spam"; spam doesn't notify the team either.

import Appointment, { TRASH_RETENTION_MS } from "../../models/appointment.models.js";
import { config } from "../config.js";
import { maskEmail } from "../lib/mask.js";
import { localDate } from "../lib/zonedTime.js";
import { AuditLog } from "../models/index.js";
import { sendEmail } from "./mailer.js";
import { assessSubmission } from "./spamGuard.js";

export const SERVICES = ["OMHC Services", "PRP Program", "Family Counseling", "Personal Counseling"];
export const TIMES = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };
export const SOURCES = { book_appointment: "Book an Appointment page", website_enquiry: "Home page enquiry form" };
export const CONTACT = { phone: "+1 (410) 988-2335", phoneHref: "+14109882335", email: "careteam@dovehealthservices.com", website: "https://dovehealthservices.com/" };

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
const STALE_SEND_MS = 10 * 60 * 1000;
const MAX_FUTURE_DAYS = 365;
const MAX_AUTO_ATTEMPTS = 3;

// ---------------------------------------------------------------- validation

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}'’ .,-]*$/u;
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
const PHONE_RE = /^\+?[0-9\s().-]+$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const KEY_RE = /^[A-Za-z0-9_-]{16,80}$/;

// Text from the request: missing, null or not a string → "" (treated as empty); trimmed,
// inner runs of whitespace collapsed for single-line fields.
const text = (v, { multiline = false } = {}) => {
  if (typeof v !== "string") return "";
  const t = v.replace(/\r\n?/g, "\n").trim();
  return multiline ? t : t.replace(/\s+/g, " ");
};
const hasControlChars = (s) => /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s); // eslint-disable-line no-control-regex

export function todayIn(timeZone = config.appointments.timeZone, now = new Date()) {
  return localDate(now, timeZone);
}

function addDays(ymd, days) {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

function realDate(ymd) {
  const m = DATE_RE.exec(ymd);
  if (!m) return false;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

export function phoneDigits(v) {
  return String(v || "").replace(/\D/g, "");
}

/**
 * Validates a website appointment request.
 * kind "book" (Book an Appointment page): name, email, phone, service, date required.
 * kind "enquiry" (home page card): name, email, phone, message required.
 * Returns { data, errors } — errors is { field: message } (empty when valid).
 */
export function validateAppointment(body, { kind = "book", now = new Date() } = {}) {
  const b = body && typeof body === "object" ? body : {};
  const errors = {};
  const data = {
    name: text(b.name),
    email: text(b.email).toLowerCase(),
    phone: text(b.phone),
    service: text(b.service),
    date: text(b.date),
    time: text(b.time).toLowerCase(),
    message: text(b.message, { multiline: true }),
  };

  if (!data.name) errors.name = "Please enter your full name.";
  else if (data.name.length < 2) errors.name = "Please enter your full name (at least 2 characters).";
  else if (data.name.length > 100) errors.name = "Please keep your name under 100 characters.";
  else if (!NAME_RE.test(data.name)) errors.name = "Please use letters, spaces, apostrophes, hyphens or periods only.";

  const [local = "", domain = ""] = data.email.split("@");
  if (!data.email) errors.email = "Please enter your email address.";
  else if (data.email.length > 254 || local.length > 64 || data.email.includes("..") || !EMAIL_RE.test(data.email) || !domain) {
    errors.email = "Please enter a valid email address, for example name@example.com.";
  }

  const digits = phoneDigits(data.phone);
  if (!data.phone) errors.phone = "Please enter your phone number.";
  else if (data.phone.length > 25 || !PHONE_RE.test(data.phone)) errors.phone = "Please enter a valid phone number, using digits and optionally + ( ) - or spaces.";
  else if (data.phone.startsWith("+") ? digits.length < 8 || digits.length > 15 : digits.length < 10 || digits.length > 15) {
    errors.phone = "Please enter a valid phone number: 10 digits for US numbers (e.g. 410-555-0123), or + and your country code.";
  }

  if (kind === "book" || data.service) {
    if (!data.service) errors.service = "Please choose a service.";
    else if (!SERVICES.includes(data.service)) errors.service = "Please choose a service from the list.";
  }

  if (kind === "book" || data.date) {
    const today = todayIn(config.appointments.timeZone, now);
    if (!data.date) errors.date = "Please choose your preferred appointment date.";
    else if (!realDate(data.date)) errors.date = "Please choose a valid date.";
    else if (data.date < today) errors.date = "The preferred date can't be in the past.";
    else if (data.date > addDays(today, MAX_FUTURE_DAYS)) errors.date = "Please choose a date within the next 12 months.";
  }

  if (data.time && !Object.hasOwn(TIMES, data.time)) errors.time = "Please choose a preferred time from the list.";

  if (kind === "enquiry" && !data.message) errors.message = "Please enter a message.";
  else if (data.message.length > 2000) errors.message = "Please keep your message under 2,000 characters.";

  for (const k of Object.keys(data)) if (!errors[k] && hasControlChars(data[k].replace(/\n/g, ""))) errors[k] = "This field contains characters that aren't allowed.";

  return { data, errors };
}

// ---------------------------------------------------------------- saving

export const referenceOf = (a) => `DH-${String(a._id).slice(-6).toUpperCase()}`;

/**
 * Validates and saves a request. Returns:
 *   { errors }                         – invalid; nothing saved
 *   { appointment, duplicate: false }  – saved now
 *   { appointment, duplicate: true }   – the same request was already saved (retry, double
 *                                        click, refresh): nothing new is saved or emailed
 */
export async function submitAppointment(body, { kind = "book", now = new Date(), ip = "" } = {}) {
  const { data, errors } = validateAppointment(body, { kind, now });
  if (Object.keys(errors).length) return { errors };

  const source = kind === "enquiry" ? "website_enquiry" : "book_appointment";
  const key = typeof body?.idempotencyKey === "string" && KEY_RE.test(body.idempotencyKey) ? body.idempotencyKey : undefined;

  if (key) {
    const existing = await Appointment.findOne({ idempotencyKey: key }).lean();
    if (existing) return { appointment: existing, duplicate: true };
  }
  // The same request again within a few minutes (e.g. a retry without the key).
  const recent = await Appointment.find({
    email: data.email,
    source,
    service: data.service,
    date: data.date,
    deletedAt: null,
    createdAt: { $gte: new Date(now.getTime() - DUPLICATE_WINDOW_MS) },
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();
  const same = recent.find((a) => phoneDigits(a.phone) === phoneDigits(data.phone) && (a.message || "") === data.message && (a.time || "") === data.time);
  if (same) return { appointment: same, duplicate: true };

  // Spam checks never reject: they decide where the enquiry is listed and whether emails go out.
  const { classification, nonce, clientHash } = await assessSubmission(data, body, { ip, now, form: kind === "enquiry" ? "enquiry" : "book" });
  if (classification.status !== "ok") {
    console.log(`[appointments] new ${source} request classified "${classification.status}" (score ${classification.score}: ${classification.reasons.map((r) => r.code).join(", ")})`);
  }

  try {
    const appointment = await Appointment.create({
      ...data,
      source,
      idempotencyKey: key,
      status: "new",
      confirmationEmail: { status: classification.status === "ok" ? "pending" : "held", attempts: 0 },
      spam: { ...classification, source: "auto", classifiedAt: now },
      formNonce: nonce,
      clientHash,
    });
    return { appointment: appointment.toObject(), duplicate: false };
  } catch (err) {
    if (err?.code === 11000 && key) {
      const existing = await Appointment.findOne({ idempotencyKey: key }).lean();
      if (existing) return { appointment: existing, duplicate: true };
    }
    throw err;
  }
}

// ---------------------------------------------------------------- emails

const esc = (s = "") =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const escLines = (s = "") => esc(s).replace(/\r\n|\r|\n/g, "<br>");

export function prettyRequestedDate(ymd) {
  if (!realDate(ymd || "")) return ymd || "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

export function prettyInstant(date, timeZone = config.appointments.timeZone) {
  if (!date) return "";
  return new Date(date).toLocaleString("en-US", { timeZone, weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}

export function confirmationEmail(a) {
  const first = a.name.split(" ")[0] || a.name;
  const rows = [
    ["Reference", referenceOf(a)],
    a.service && ["Requested service", a.service],
    a.date && ["Preferred date", prettyRequestedDate(a.date)],
    ["Preferred time", a.time ? TIMES[a.time] || a.time : a.date ? "No preference" : ""],
  ].filter((r) => r && r[1]);

  const subject = "We've received your appointment request — Dove Health";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f4ef;font-family:Arial,Helvetica,sans-serif;color:#0f2540;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f4ef;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e3e0d9;border-radius:8px;">
        <tr><td style="padding:24px 28px;border-bottom:3px solid #0b4077;">
          <div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;color:#0b4077;">Dove Health</div>
          <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#436585;margin-top:4px;">Dove Healthcare Services</div>
        </td></tr>
        <tr><td style="padding:28px;">
          <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:normal;color:#0f2540;">Thank you, ${esc(first)}. We've received your request.</h1>
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Dear ${esc(a.name)},</p>
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Thank you for contacting Dove Health. We have received your appointment request. <strong>This is not yet a confirmed appointment</strong> — our team will review your request and contact you about the next steps and an available time.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#f6f4ef;border-radius:6px;">
            ${rows.map(([k, v]) => `<tr><td style="padding:10px 14px;font-size:13px;color:#436585;width:42%;">${esc(k)}</td><td style="padding:10px 14px;font-size:14px;font-weight:bold;color:#0f2540;">${esc(v)}</td></tr>`).join("\n            ")}
          </table>
          ${a.message ? `<p style="margin:0 0 6px;font-size:13px;color:#436585;">Your message</p><p style="margin:0 0 18px;font-size:14px;line-height:1.6;padding:12px 14px;border:1px solid #e3e0d9;border-radius:6px;">${escLines(a.message)}</p>` : ""}
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">If you need to update your request or have questions, please contact us:</p>
          <p style="margin:0 0 4px;font-size:15px;line-height:1.6;">Phone: <a href="tel:${CONTACT.phoneHref}" style="color:#0b4077;">${CONTACT.phone}</a></p>
          <p style="margin:0 0 4px;font-size:15px;line-height:1.6;">Email: <a href="mailto:${CONTACT.email}" style="color:#0b4077;">${CONTACT.email}</a></p>
          <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">Website: <a href="${CONTACT.website}" style="color:#0b4077;">${CONTACT.website}</a></p>
          <p style="margin:0;padding:12px 14px;background:#fbf1ef;border-radius:6px;font-size:13px;line-height:1.5;color:#9b1c14;">If you are experiencing a medical emergency, call 911. For mental health crisis support, call or text 988.</p>
        </td></tr>
        <tr><td style="padding:18px 28px;border-top:1px solid #e3e0d9;font-size:12px;line-height:1.5;color:#6b7280;">
          Dove Healthcare Services, LLC · 2101 St Paul St, 1st FL, Baltimore MD 21218<br>
          You are receiving this email because this address was used to request an appointment at dovehealthservices.com.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const textBody = [
    `Dear ${a.name},`,
    "",
    "Thank you for contacting Dove Health. We have received your appointment request.",
    "This is not yet a confirmed appointment — our team will review your request and contact you about the next steps and an available time.",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(a.message ? ["", "Your message:", a.message] : []),
    "",
    "Questions or changes? Contact us:",
    `Phone: ${CONTACT.phone}`,
    `Email: ${CONTACT.email}`,
    `Website: ${CONTACT.website}`,
    "",
    "If you are experiencing a medical emergency, call 911. For mental health crisis support, call or text 988.",
    "",
    "Dove Healthcare Services, LLC",
  ].join("\n");

  return { subject, html, text: textBody };
}

// The team's notification (to ADMIN_EMAIL), as before. Best effort, not tracked.
function teamEmail(a) {
  const when = prettyInstant(a.createdAt);
  if (a.source === "website_enquiry") {
    return {
      subject: "New Appointment Request",
      html: `
        <h2>New Enquiry Received</h2>
        <p><b>Name:</b> ${esc(a.name)}</p>
        <p><b>Email:</b> ${esc(a.email)}</p>
        <p><b>Phone:</b> ${esc(a.phone)}</p>
        <p><b>Message:</b> ${escLines(a.message)}</p>
        <p><b>Received:</b> ${esc(when)}</p>
      `,
    };
  }
  return {
    subject: "New Appointment Booked",
    html: `
        <h2>New Appointment Request</h2>
        <p>Name: ${esc(a.name)}</p>
        <p>Email: ${esc(a.email)}</p>
        <p>Phone: ${esc(a.phone)}</p>
        <p>Service: ${esc(a.service)}</p>
        <p>Date: ${esc(a.date)}</p>
        <p>Preferred time: ${esc(a.time ? TIMES[a.time] : "No preference")}</p>
        <p>Message: ${escLines(a.message)}</p>
        <p>Received: ${esc(when)}</p>
      `,
  };
}

export async function notifyTeam(a) {
  const to = process.env.ADMIN_EMAIL;
  if (!to || a.spam?.status === "spam") return; // spam isn't sent to the team's inbox
  try {
    const msg = teamEmail(a);
    const subject = a.spam?.status === "review" ? `[Needs review] ${msg.subject}` : msg.subject;
    const html = a.spam?.status === "review" ? `<p><b>Possible spam — please review it in the dashboard before replying.</b></p>${msg.html}` : msg.html;
    await sendEmail({ to, subject, html, replyTo: a.email, transport: config.appointments.emailTransport, from: config.appointments.emailFrom, idempotencyKey: `appointment-team-${a._id}` });
  } catch (err) {
    console.error(`[appointments] team notification failed for ${referenceOf(a)}: ${String(err.message).slice(0, 160)}`);
  }
}

const cleanError = (msg) => String(msg || "Unknown error").replace(/[\w.+-]+@[\w.-]+/g, "[email]").slice(0, 200);

/**
 * Sends (or retries) the customer's confirmation email for a saved enquiry.
 * Claims the send atomically, so two calls can never send it twice at the same time; an
 * email already sent is never sent again. `allow` lists the states a send may start from.
 * Returns the updated enquiry, or null when there was nothing to send.
 */
export async function deliverConfirmation(id, { allow = ["pending"], now = new Date() } = {}) {
  const claimable = [{ "confirmationEmail.status": { $in: allow } }];
  // A send interrupted mid-way (e.g. a restart) can be taken over after a while.
  if (allow.includes("pending")) claimable.push({ "confirmationEmail.status": "sending", "confirmationEmail.lastAttemptAt": { $lt: new Date(now.getTime() - STALE_SEND_MS) } });
  const claimed = await Appointment.findOneAndUpdate(
    // Never for an enquiry in Spam or waiting for review.
    { _id: id, deletedAt: null, "spam.status": { $nin: ["spam", "review"] }, $or: claimable },
    { $set: { "confirmationEmail.status": "sending", "confirmationEmail.lastAttemptAt": now }, $inc: { "confirmationEmail.attempts": 1 } },
    { new: true }
  ).lean();
  if (!claimed) return null;

  const transport = config.appointments.emailTransport;
  const msg = confirmationEmail(claimed);
  let update;
  try {
    const { id: providerId } = await sendEmail({
      to: claimed.email,
      ...msg,
      transport,
      from: config.appointments.emailFrom,
      replyTo: CONTACT.email,
      // Same attempt number → same key, so a provider-side retry can't send twice.
      idempotencyKey: `appointment-confirmation-${claimed._id}-${claimed.confirmationEmail.attempts}`,
      tags: [{ name: "category", value: "appointment_confirmation" }],
    });
    update =
      transport === "log"
        ? { status: "skipped", lastError: "Email delivery is turned off on this server (log mode); nothing was sent.", providerId: "" }
        : { status: "sent", sentAt: new Date(), lastError: "", providerId: providerId || "" };
  } catch (err) {
    update = { status: "failed", lastError: cleanError(err.message) };
    console.error(`[appointments] confirmation email failed for ${referenceOf(claimed)} (${maskEmail(claimed.email)}): ${update.lastError}`);
  }
  const set = Object.fromEntries(Object.entries(update).map(([k, v]) => [`confirmationEmail.${k}`, v]));
  return Appointment.findOneAndUpdate({ _id: claimed._id, "confirmationEmail.status": "sending" }, { $set: set }, { new: true }).lean();
}

// ---------------------------------------------------------------- Trash

// Active, Spam and Trash are separate lists: Trash = deleted (whatever its spam status);
// Spam = not deleted and classified spam; Active = everything else (incl. "needs review").
export const trashFilter = (now = new Date()) => ({ deletedAt: { $ne: null }, purgeAt: { $gt: now } });
export const activeFilter = () => ({ deletedAt: null, "spam.status": { $ne: "spam" } });
export const spamFilter = () => ({ deletedAt: null, "spam.status": "spam" });

/** Admin: move an active enquiry to Spam. Stops any confirmation email not yet sent. */
export async function markSpam(id, adminId, { note = "", now = new Date() } = {}) {
  const reason = { code: "admin", label: note ? `Marked as spam by an admin: ${note}` : "Marked as spam by an admin" };
  const updated = await Appointment.findOneAndUpdate(
    { _id: id, deletedAt: null, "spam.status": { $ne: "spam" } },
    [
      {
        $set: {
          "spam.status": "spam",
          "spam.source": "admin",
          "spam.classifiedAt": now,
          "spam.classifiedBy": adminId || null,
          "spam.note": note,
          "spam.score": { $ifNull: ["$spam.score", 0] },
          "spam.reasons": { $concatArrays: [{ $ifNull: ["$spam.reasons", []] }, [reason]] },
          // An email not sent yet is held (sent or in-flight emails are left as they are).
          "confirmationEmail.status": {
            $cond: [{ $in: ["$confirmationEmail.status", ["pending", "failed"]] }, "held", "$confirmationEmail.status"],
          },
        },
      },
    ],
    { new: true }
  ).lean();
  return updated;
}

/**
 * Admin: "Not spam" — back to Active Inquiries (also clears "needs review"). All details and
 * the received time are untouched. A held confirmation email becomes pending and is sent once;
 * an email already sent is never sent again; old imported records (no email tracked) get none.
 */
export async function markNotSpam(id, adminId, { now = new Date() } = {}) {
  return Appointment.findOneAndUpdate(
    { _id: id, deletedAt: null, "spam.status": { $in: ["spam", "review"] } },
    [
      {
        $set: {
          "spam.status": "ok",
          "spam.source": "admin",
          "spam.classifiedAt": now,
          "spam.classifiedBy": adminId || null,
          "spam.note": "",
          "confirmationEmail.status": {
            $cond: [{ $eq: ["$confirmationEmail.status", "held"] }, "pending", "$confirmationEmail.status"],
          },
        },
      },
    ],
    { new: true }
  ).lean();
}

export async function moveToTrash(id, adminId, now = new Date()) {
  return Appointment.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { deletedAt: now, deletedBy: adminId || null, purgeAt: new Date(now.getTime() + TRASH_RETENTION_MS) } },
    { new: true }
  ).lean();
}

export async function restoreFromTrash(id, now = new Date()) {
  return Appointment.findOneAndUpdate(
    { _id: id, deletedAt: { $ne: null } },
    // Clearing purgeAt takes it out of the TTL index and the cleanup: a restored enquiry is
    // never removed because of an earlier deletion.
    { $set: { deletedAt: null, deletedBy: null, purgeAt: null, restoredAt: now } },
    { new: true }
  ).lean();
}

export async function deletePermanently(id) {
  const { deletedCount } = await Appointment.deleteOne({ _id: id, deletedAt: { $ne: null } });
  return deletedCount === 1;
}

// Removes enquiries whose 7 days in Trash are over. MongoDB's TTL index does the same on
// its own (within about a minute); this makes it independent of the index and logs it.
export async function purgeExpiredTrash(now = new Date()) {
  const { deletedCount } = await Appointment.deleteMany({ deletedAt: { $ne: null }, purgeAt: { $lte: now } });
  if (deletedCount) {
    await AuditLog.create({ action: "appointment.trash_purged", targetType: "appointment", details: { deletedCount, before: now } }).catch(() => {});
    console.log(`[appointments] permanently removed ${deletedCount} enquiry(ies) after 7 days in Trash`);
  }
  return deletedCount;
}

// Confirmation emails left "pending" or interrupted (e.g. the server restarted between
// saving and sending) are retried automatically, a few times.
export async function retryPendingConfirmations(now = new Date()) {
  const due = await Appointment.find({
    deletedAt: null,
    "spam.status": { $nin: ["spam", "review"] },
    "confirmationEmail.attempts": { $lt: MAX_AUTO_ATTEMPTS },
    $or: [
      { "confirmationEmail.status": "pending", createdAt: { $lt: new Date(now.getTime() - 2 * 60 * 1000) } },
      { "confirmationEmail.status": "sending", "confirmationEmail.lastAttemptAt": { $lt: new Date(now.getTime() - STALE_SEND_MS) } },
    ],
  })
    .select("_id")
    .limit(25)
    .lean();
  let done = 0;
  for (const { _id } of due) if (await deliverConfirmation(_id, { now })) done += 1;
  return done;
}

export async function runAppointmentMaintenance(now = new Date()) {
  try {
    const purged = await purgeExpiredTrash(now);
    const retried = await retryPendingConfirmations(now);
    return { purged, retried };
  } catch (err) {
    console.error("[appointments] maintenance failed:", err.message);
    return null;
  }
}

let maintenanceTimer = null;
// Runs at start-up (catching up on anything that came due while the server was down or
// asleep) and then every hour. State lives only in MongoDB, so restarts lose nothing.
export function startAppointmentMaintenance({ intervalMs = 60 * 60 * 1000, firstRunMs = 5_000 } = {}) {
  if (maintenanceTimer) return;
  setTimeout(() => runAppointmentMaintenance(), firstRunMs).unref();
  maintenanceTimer = setInterval(() => runAppointmentMaintenance(), intervalMs);
  maintenanceTimer.unref();
}

export function stopAppointmentMaintenance() {
  if (maintenanceTimer) clearInterval(maintenanceTimer);
  maintenanceTimer = null;
}
