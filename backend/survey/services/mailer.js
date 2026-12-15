// Email delivery for survey invitations.
//
// Transport is chosen by SURVEY_EMAIL_TRANSPORT:
//   log    (default) nothing is sent; a one-line summary is logged. In
//          development the invitation link is printed so flows can be tested.
//   memory messages are kept in memory (automated tests).
//   resend real delivery via Resend. Use only after vendor/compliance review.

import crypto from "node:crypto";
import { Resend } from "resend";
import { config } from "../config.js";
import { maskEmail } from "../lib/mask.js";

export class EmailError extends Error {
  constructor(message, { retryable = true } = {}) {
    super(message);
    this.retryable = retryable;
  }
}

// Exposed for tests.
export const memoryOutbox = [];
let testHook = null;
export function setTestSendHook(fn) {
  testHook = fn;
}

let resendClient = null;

const PERMANENT_RESEND_ERRORS = new Set([
  "validation_error",
  "missing_required_field",
  "invalid_from_address",
  "invalid_parameter",
  "invalid_attachment",
  "restricted_api_key",
  "invalid_api_key",
  "missing_api_key",
  "invalid_access",
  "invalid_idempotency_key",
  "invalid_idempotent_request",
  "security_error",
]);

// Resend's answers when the API key itself is the problem (wrong, revoked, from another account,
// or a key without sending access). Resend reports an unknown key as
// "validation_error: API key is invalid". Until RESEND_API_KEY is replaced, every email fails.
const KEY_ERRORS = new Set(["invalid_api_key", "missing_api_key", "restricted_api_key"]);
const isKeyRejection = (code, message) => KEY_ERRORS.has(code) || (code === "validation_error" && /api key/i.test(String(message || "")));

// The last time Resend rejected the key, kept until an email goes through again. Shown to the
// Super Admin with the email-readiness problems (never the key itself).
let keyRejectedAt = null;
export function emailProviderProblem() {
  if (!keyRejectedAt) return null;
  return `Resend rejected RESEND_API_KEY (last at ${keyRejectedAt.toISOString()}): the key is invalid, revoked or has no sending access, so no email can be sent. In Resend, create an API key with sending access, replace RESEND_API_KEY on the server (Render → Environment), then resend the failed emails.`;
}

export function transportName() {
  return config.emailTransport;
}

// `transport`, `from` and `replyTo` default to the survey settings; the website's
// appointment emails pass their own (services/appointments.js).
export async function sendEmail({ to, subject, html, text, idempotencyKey, tags = [], debugLink, transport = config.emailTransport, from = config.emailFrom, replyTo = config.emailReplyTo }) {
  if (!to || !subject || (!html && !text)) {
    throw new EmailError("Email is missing a recipient, subject or body.", { retryable: false });
  }

  if (transport === "memory") {
    if (testHook) await testHook({ to, subject });
    const id = `mem_${crypto.randomBytes(8).toString("hex")}`;
    memoryOutbox.push({ id, to, subject, html, text, idempotencyKey, debugLink, from, replyTo, at: new Date() });
    return { id };
  }

  if (transport === "log") {
    const id = `log_${crypto.randomBytes(8).toString("hex")}`;
    const link = !config.isProduction && debugLink ? ` link=${debugLink}` : "";
    console.log(`[survey-email:log] NOT SENT (log transport) to=${maskEmail(to)} subject="${subject}"${link}`);
    return { id };
  }

  if (!resendClient) resendClient = new Resend(config.resendApiKey);

  let result;
  try {
    result = await resendClient.emails.send(
      {
        from,
        to: [to],
        subject,
        html,
        text,
        replyTo: replyTo || undefined,
        tags: tags.map(({ name, value }) => ({ name, value: String(value).replace(/[^A-Za-z0-9_-]/g, "_") })),
      },
      idempotencyKey ? { idempotencyKey } : undefined
    );
  } catch (err) {
    throw new EmailError(`Email provider unreachable: ${err.message}`, { retryable: true });
  }

  if (result?.error) {
    const code = result.error.name || result.error.code || "unknown";
    if (isKeyRejection(code, result.error.message)) {
      if (!keyRejectedAt) console.error("[email] Resend rejected RESEND_API_KEY (invalid, revoked or no sending access). Nothing can be sent until it is replaced.");
      keyRejectedAt = new Date();
      throw new EmailError(`Resend rejected the API key (RESEND_API_KEY is invalid, revoked or has no sending access). Replace RESEND_API_KEY on the server with a valid key, then try again. [${code}: ${result.error.message}]`, { retryable: false });
    }
    throw new EmailError(`${code}: ${result.error.message}`, { retryable: !PERMANENT_RESEND_ERRORS.has(code) });
  }
  keyRejectedAt = null;
  return { id: result?.data?.id || null };
}
