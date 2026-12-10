// Suppression: addresses that unsubscribed, bounced or complained are never emailed again.
// Nothing here stores an email address — only the blind index (lib/crypto.js emailIndex).

import crypto from "node:crypto";
import { config } from "../config.js";
import { Recipient, Suppression } from "../models/index.js";
import { SURVEY_TYPES } from "../models/Survey.js";

export async function suppress({ emailHash, audience = "all", reason, source = "" }) {
  if (!emailHash) return;
  await Suppression.updateOne({ emailHash, audience }, { $setOnInsert: { emailHash, audience, reason, source, at: new Date() } }, { upsert: true });
  const filter = audience === "all" ? { emailHash } : { emailHash, audience };
  await Recipient.updateMany({ ...filter, suppressedAt: null }, { $set: { suppressedAt: new Date(), suppressionReason: reason } });
}

export async function isSuppressed(emailHash, audience) {
  return !!(await Suppression.exists({ emailHash, audience: { $in: [audience, "all"] } }));
}

// Marks recipients (e.g. just added or imported) whose address is already suppressed.
export async function applySuppressions(audience) {
  const hashes = (await Suppression.find({ audience: { $in: [audience, "all"] } }).select("emailHash").lean()).map((s) => s.emailHash);
  if (!hashes.length) return 0;
  const res = await Recipient.updateMany({ audience, emailHash: { $in: hashes }, suppressedAt: null }, { $set: { suppressedAt: new Date(), suppressionReason: "unsubscribed" } });
  return res.modifiedCount;
}

// Unsubscribe links: <publicUrl>/unsubscribe?t=<token>. The token names the survey and the
// address's blind index and is signed with SURVEY_DATA_HASH_KEY (stable, unlike the JWT secret).
function sign(payload) {
  return crypto.createHmac("sha256", Buffer.from(config.hashKey, "base64")).update(`unsubscribe:${payload}`).digest("base64url").slice(0, 32);
}

export function unsubscribeToken(audience, emailHash) {
  const payload = Buffer.from(`${audience}:${emailHash}`).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function unsubscribeUrl(audience, emailHash) {
  return `${config.publicUrl}/unsubscribe?t=${encodeURIComponent(unsubscribeToken(audience, emailHash))}`;
}

export function verifyUnsubscribeToken(token) {
  const [payload, sig] = String(token || "").split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const [audience, emailHash] = Buffer.from(payload, "base64url").toString("utf8").split(":");
  if (!SURVEY_TYPES.includes(audience) || !/^[a-f0-9]{64}$/.test(emailHash || "")) return null;
  return { audience, emailHash };
}
