// Spam protection for the website's appointment forms (Book an Appointment page and the
// home page enquiry card), and classification of the old imported enquiries.
//
// Nothing is ever discarded here: every valid submission is saved. This module only works out
// how suspicious a submission looks, from several independent signals, and explains why:
//
//   score >= SPAM_SCORE    → "spam"   (Spam section; no confirmation email, no team email)
//   score >= REVIEW_SCORE  → "review" (stays in Active Inquiries marked "Needs review";
//                                      the confirmation email waits for an admin)
//   otherwise              → "ok"
//
// No single signal reaches SPAM_SCORE on its own (the strongest, the honeypot, is 3), so a
// genuine customer is never put in Spam because of one indicator. Sharing an email address with
// another booking or sending several requests is not a signal by itself either.
//
// Form tokens: the forms fetch GET /api/appointment/form-token, which returns a security
// question and a signed token (HMAC, key derived from SURVEY_DATA_HASH_KEY; no new secret).
// The server checks the signature, age, the answer and that the token wasn't used before.
// A missing token (a direct API call, or a page loaded before this change) is only a weak
// signal, so cached pages and customers whose token request failed are not blocked.

import crypto from "node:crypto";
import Appointment from "../../models/appointment.models.js";
import { config } from "../config.js";

export const SPAM_SCORE = 4;
export const REVIEW_SCORE = 2;
export const MIN_FILL_MS = 3_000;
export const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const IDENTITY_WINDOW_MS = 10 * 60 * 1000;
const BURST_WINDOW_MS = 60 * 60 * 1000;
const NETWORK_BURST = 5; // submissions from one network in an hour (this one included)
const PATTERN_BURST = 3; // other random-text submissions in the same hour
const KNOWN_SPAM_DAYS = 30;
const KNOWN_SPAM_MIN_CHARS = 40;

// code → weight. Labels are what the dashboard shows.
export const SIGNALS = {
  honeypot: { weight: 3, label: "The hidden anti-bot field was filled in" },
  challenge_failed: { weight: 2.5, label: "Wrong or missing answer to the security question" },
  token_invalid: { weight: 2, label: "The form's security token was invalid or forged" },
  token_reused: { weight: 2, label: "The form's security token had already been used" },
  too_fast: { weight: 2, label: "Sent faster than a person can fill in the form" },
  token_expired: { weight: 1, label: "The form had been open for more than 12 hours" },
  token_missing: { weight: 1, label: "Sent without the website form's security token (direct API call or an outdated page)" },
  gibberish: { weight: 2.5, label: "The message looks like random characters" },
  known_spam_repeat: { weight: 2, label: "Same message as an enquiry already marked as spam" },
  identity_mismatch: { weight: 1.5, label: "Same email used with a different name and phone within 10 minutes" },
  network_burst: { weight: 1.5, label: "Many submissions from the same network within an hour" },
  pattern_burst: { weight: 1.5, label: "Part of a burst of similar random-text submissions" },
};

const round1 = (n) => Math.round(n * 10) / 10;

/** signals: [{ code, detail? }] → { status, score, reasons: [{ code, label }] } */
export function classify(signals) {
  const seen = new Set();
  const reasons = [];
  let score = 0;
  for (const s of signals) {
    const def = SIGNALS[s.code];
    if (!def || seen.has(s.code)) continue;
    seen.add(s.code);
    score += def.weight;
    reasons.push({ code: s.code, label: s.detail ? `${def.label} (${s.detail})` : def.label });
  }
  score = round1(score);
  const status = score >= SPAM_SCORE ? "spam" : score >= REVIEW_SCORE ? "review" : "ok";
  return { status, score, reasons };
}

/**
 * "Random characters": one 8–40 letter word with mixed case flipping back and forth, like
 * "xKqWmPzrTbYv". Ordinary single words ("Hello", "iPhone", "McDonald") don't match.
 */
export function looksLikeGibberish(value) {
  const s = String(value || "").trim();
  if (!/^[A-Za-z]{8,40}$/.test(s)) return false;
  const upperAfterFirst = (s.slice(1).match(/[A-Z]/g) || []).length;
  const lower = (s.match(/[a-z]/g) || []).length;
  let switches = 0;
  for (let i = 1; i < s.length; i++) if ((s[i] === s[i].toUpperCase()) !== (s[i - 1] === s[i - 1].toUpperCase())) switches += 1;
  return upperAfterFirst >= 2 && lower >= 2 && switches >= 3;
}

const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
const digits = (s) => String(s || "").replace(/\D/g, "");

// ---------------------------------------------------------------- keys

let tokenKey;
let warned = false;
function key() {
  if (tokenKey) return tokenKey;
  const base = Buffer.from(config.hashKey || "", "base64");
  if (base.length === 32) {
    // A sub-key for this purpose only: the hash key itself is never used or exposed directly.
    tokenKey = crypto.createHmac("sha256", base).update("dove-appointment-forms:v1").digest();
  } else {
    // Without the survey keys (e.g. a partial local setup) tokens still work, but only until
    // the server restarts; a stale token is then just a weak signal.
    tokenKey = crypto.randomBytes(32);
    if (!warned) console.warn("[appointments] SURVEY_DATA_HASH_KEY is not set; form tokens are valid until the next restart only.");
    warned = true;
  }
  return tokenKey;
}

const sign = (payload) => crypto.createHmac("sha256", key()).update(payload).digest("base64url");

/** A short, keyed hash of the client's IP address (the address itself is never stored). */
export function clientHashOf(ip) {
  if (!ip) return "";
  return crypto.createHmac("sha256", key()).update(`ip:${ip}`).digest("hex").slice(0, 32);
}

// ---------------------------------------------------------------- form tokens

const FORMS = new Set(["book", "enquiry"]);

export function issueFormToken({ form = "book", now = new Date() } = {}) {
  const f = FORMS.has(form) ? form : "book";
  const add = crypto.randomInt(2) === 1;
  let a = crypto.randomInt(1, 10);
  let b = crypto.randomInt(1, 10);
  if (!add && b > a) [a, b] = [b, a];
  const body = { v: 1, f, n: crypto.randomBytes(12).toString("base64url"), t: now.getTime(), a, b, o: add ? "+" : "-" };
  const payload = Buffer.from(JSON.stringify(body)).toString("base64url");
  return {
    token: `${payload}.${sign(payload)}`,
    challenge: { a, b, op: body.o },
    expiresAt: new Date(now.getTime() + TOKEN_TTL_MS),
  };
}

/**
 * Checks a form token and the security-question answer.
 * Returns { signals, nonce } — nonce only for a genuine (correctly signed) token.
 */
export function checkFormToken(token, answer, { form = "book", now = new Date() } = {}) {
  if (typeof token !== "string" || !token) return { signals: [{ code: "token_missing" }], nonce: undefined };
  const [payload, sig] = token.split(".");
  if (!payload || !sig || token.length > 600) return { signals: [{ code: "token_invalid" }], nonce: undefined };
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return { signals: [{ code: "token_invalid" }], nonce: undefined };
  let body;
  try {
    body = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return { signals: [{ code: "token_invalid" }], nonce: undefined };
  }
  if (body.v !== 1 || body.f !== form || typeof body.n !== "string" || !Number.isFinite(body.t)) {
    return { signals: [{ code: "token_invalid", detail: body.f !== form ? "issued for another form" : undefined }], nonce: undefined };
  }
  const signals = [];
  const age = now.getTime() - body.t;
  if (age < -60_000) signals.push({ code: "token_invalid", detail: "issued in the future" });
  else if (age > TOKEN_TTL_MS) signals.push({ code: "token_expired" });
  else if (age < MIN_FILL_MS) signals.push({ code: "too_fast", detail: `${Math.max(0, age / 1000).toFixed(1)} s after the form loaded` });

  const correct = body.o === "+" ? body.a + body.b : body.a - body.b;
  const given2 = typeof answer === "number" ? answer : typeof answer === "string" && /^\s*-?\d{1,3}\s*$/.test(answer) ? Number(answer) : NaN;
  if (given2 !== correct) signals.push({ code: "challenge_failed" });
  return { signals, nonce: body.n };
}

// ---------------------------------------------------------------- new submissions

/**
 * Works out the classification for a new, valid submission.
 * data: validated fields; body: the raw request body; ctx: { ip, now, form }.
 * Returns { classification, nonce, clientHash }.
 */
export async function assessSubmission(data, body, { ip = "", now = new Date(), form = "book" } = {}) {
  const b = body && typeof body === "object" ? body : {};
  const signals = [];

  if (typeof b.website === "string" ? b.website.trim() : b.website) signals.push({ code: "honeypot" });

  const tokenCheck = checkFormToken(b.formToken, b.captchaAnswer, { form, now });
  signals.push(...tokenCheck.signals);
  const nonce = tokenCheck.nonce;
  if (nonce && (await Appointment.exists({ formNonce: nonce }))) signals.push({ code: "token_reused" });

  // Messages only: real names ("JoAnn McDonald") can have the same mixed-case shape.
  if (looksLikeGibberish(data.message)) signals.push({ code: "gibberish" });

  const clientHash = clientHashOf(ip);
  const hourAgo = new Date(now.getTime() - BURST_WINDOW_MS);
  const [sameEmail, fromNetwork, recentRandom, knownSpam] = await Promise.all([
    Appointment.find({ email: data.email, createdAt: { $gte: new Date(now.getTime() - IDENTITY_WINDOW_MS) } }).select("name phone").limit(20).lean(),
    clientHash ? Appointment.countDocuments({ clientHash, createdAt: { $gte: hourAgo } }) : 0,
    Appointment.countDocuments({ createdAt: { $gte: hourAgo }, "spam.reasons.code": "gibberish" }),
    // Long, specific messages only (pasted spam templates): short common phrases like "I'd like
    // an appointment" are never matched against spam.
    data.message.length >= KNOWN_SPAM_MIN_CHARS
      ? Appointment.exists({ message: data.message, "spam.status": "spam", createdAt: { $gte: new Date(now.getTime() - KNOWN_SPAM_DAYS * 86_400_000) } })
      : null,
  ]);

  // Several requests from one person are fine; the same email with a different name AND a
  // different phone number within minutes is what the automated submissions looked like.
  if (sameEmail.some((a) => norm(a.name) !== norm(data.name) && digits(a.phone) !== digits(data.phone))) signals.push({ code: "identity_mismatch" });
  if (fromNetwork + 1 >= NETWORK_BURST) signals.push({ code: "network_burst", detail: `${fromNetwork + 1} in the last hour` });
  if (recentRandom >= PATTERN_BURST && signals.some((s) => s.code === "gibberish")) signals.push({ code: "pattern_burst", detail: `${recentRandom + 1} in the last hour` });
  if (knownSpam) signals.push({ code: "known_spam_repeat" });

  return { classification: classify(signals), nonce, clientHash: clientHash || undefined };
}

// ---------------------------------------------------------------- old (imported) records

/**
 * Classifies old records that have no form/token information (the `enquiries` import, or
 * bookings saved before spam protection). Uses only content and timing:
 * random-text message, same email with a different identity within 10 minutes, and bursts of
 * random-text submissions within an hour.
 * records: [{ key, name, email, phone, message, received: Date }] → Map key → classification
 * context: other records (e.g. existing bookings) used for the timing checks; never classified.
 */
export function classifyHistorical(records, context = []) {
  const all = [...records, ...context].map((r) => ({ ...r, t: new Date(r.received).getTime(), random: looksLikeGibberish(r.message) }));
  const out = new Map();
  for (const r of all.slice(0, records.length)) {
    const signals = [];
    if (r.random) signals.push({ code: "gibberish" });
    if (all.some((o) => o !== r && norm(o.email) === norm(r.email) && Math.abs(o.t - r.t) <= IDENTITY_WINDOW_MS && norm(o.name) !== norm(r.name) && digits(o.phone) !== digits(r.phone))) {
      signals.push({ code: "identity_mismatch" });
    }
    if (r.random) {
      const near = all.filter((o) => o !== r && o.random && Math.abs(o.t - r.t) <= BURST_WINDOW_MS).length;
      if (near >= PATTERN_BURST) signals.push({ code: "pattern_burst", detail: `${near + 1} within an hour` });
    }
    out.set(r.key, classify(signals));
  }
  return out;
}
