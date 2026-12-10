// Delivery status updates from Resend (signed with Svix).
// Configure in Resend → Webhooks → endpoint: https://<api-host>/api/survey/webhooks/resend
// Events: email.delivered, email.bounced, email.complained, email.delivery_delayed.

import express from "express";
import crypto from "node:crypto";
import { config } from "../config.js";
import { Invitation, LinkDelivery, Recipient } from "../models/index.js";
import { suppress } from "../services/suppression.js";
import { ah } from "../lib/http.js";

const router = express.Router();
const TOLERANCE_SECONDS = 300;

export function verifySvixSignature({ id, timestamp, signature, body, secret }) {
  if (!id || !timestamp || !signature || !secret) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > TOLERANCE_SECONDS) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = crypto.createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest();
  return String(signature)
    .split(" ")
    .map((part) => part.split(","))
    .some(([version, sig]) => {
      if (version !== "v1" || !sig) return false;
      const given = Buffer.from(sig, "base64");
      return given.length === expected.length && crypto.timingSafeEqual(given, expected);
    });
}

const EVENT_STATUS = {
  "email.delivered": "delivered",
  "email.delivery_delayed": "delayed",
  "email.bounced": "bounced",
  "email.complained": "complained",
};

router.post(
  "/resend",
  ah(async (req, res) => {
    if (!config.resendWebhookSecret) return res.status(503).json({ ok: false, message: "Webhook not configured." });
    const body = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
    const valid = verifySvixSignature({
      id: req.headers["svix-id"],
      timestamp: req.headers["svix-timestamp"],
      signature: req.headers["svix-signature"],
      body,
      secret: config.resendWebhookSecret,
    });
    if (!valid) return res.status(401).json({ ok: false });

    let event;
    try {
      event = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false });
    }
    const status = EVENT_STATUS[event?.type];
    const messageId = event?.data?.email_id;
    if (status && typeof messageId === "string") {
      // Never downgrade a final state (bounced/complained) to "delayed".
      const filter = { providerMessageId: messageId };
      if (status === "delayed") filter.deliveryStatus = { $in: ["unknown", "delayed"] };
      const update = { $set: { deliveryStatus: status, deliveryUpdatedAt: new Date() } };
      await Promise.all([Invitation.updateOne(filter, update), LinkDelivery.updateOne(filter, update)]);
      // A bounced or complained address is never emailed again (any survey).
      if (status === "bounced" || status === "complained") {
        const inv = await Invitation.findOne({ providerMessageId: messageId }).select("recipient").lean();
        const recipient = inv ? await Recipient.findById(inv.recipient).select("emailHash").lean() : null;
        const link = recipient ? null : await LinkDelivery.findOne({ providerMessageId: messageId }).select("emailHash").lean();
        await suppress({ emailHash: recipient?.emailHash || link?.emailHash, audience: "all", reason: status, source: "resend-webhook" });
      }
    }
    return res.json({ ok: true });
  })
);

export default router;
