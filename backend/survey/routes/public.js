// Public endpoints used by the CLIENT feedback survey (dovehealthservices.com/survey).
// No admin or employee data is reachable here: the employee survey is answered only in
// the employee portal (employee.dovehealthservices.com), after Google sign-in.

import express from "express";
import { z } from "zod";
import { Invitation, Recipient, Response, Survey } from "../models/index.js";
import { ah, badRequest, HttpError, notFound, parse } from "../lib/http.js";
import { config, employeeSurveyUrl } from "../config.js";
import { decrypt, emailIndex, hashToken } from "../lib/crypto.js";
import { publicReadLimiter, submitLimiter } from "../middleware/rateLimits.js";
import { activeQuestions, createResponse, publicQuestion, validateAnswers, COMMENT_MAX } from "../services/responses.js";
import { suppress, verifyUnsubscribeToken } from "../services/suppression.js";

const router = express.Router();

// Only the client survey is public. "employee" is not accepted (404, like any unknown survey).
const PUBLIC_TYPES = ["client"];
const typeParam = z.enum(PUBLIC_TYPES);
const publicType = (value) => {
  const r = typeParam.safeParse(value);
  if (!r.success) throw notFound("Not found.");
  return r.data;
};
const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{40,60}$/, "Invalid invitation link.");

async function loadInvitation(token) {
  const parsed = tokenSchema.safeParse(token);
  if (!parsed.success) return null;
  return Invitation.findOne({ tokenHash: hashToken(parsed.data) });
}

function invitationState(inv) {
  if (!inv || inv.status === "cancelled") return "invalid";
  if (inv.completedAt) return "completed";
  if (inv.expiresAt < new Date()) return "expired";
  return "valid";
}

// A survey that an admin has switched off (or that doesn't exist yet).
const inactive = () => new HttpError(404, "This survey isn't open right now. Please check back later.", { code: "SURVEY_INACTIVE" });

router.get(
  "/surveys/:type",
  publicReadLimiter,
  ah(async (req, res) => {
    const type = publicType(req.params.type);
    const survey = await Survey.findOne({ type }).lean();
    if (!survey || !survey.active) throw inactive();
    const questions = await activeQuestions(type);
    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      survey: {
        type,
        title: survey.title,
        intro: survey.intro,
        privacyNotice: survey.privacyNotice,
        sensitiveConcernsNotice: survey.sensitiveConcernsNotice,
        thankYouMessage: survey.thankYouMessage,
        // Every active survey is public: anyone with the link can respond (no invitation needed).
        allowPublicResponses: true,
        commentMaxLength: COMMENT_MAX,
      },
      questions: questions.map((q) => publicQuestion(q, survey)),
    });
  })
);

// Resolves a personal invitation link. Prefills the recipient's own name/email.
router.get(
  "/invitations/:token",
  publicReadLimiter,
  ah(async (req, res) => {
    const inv = await loadInvitation(req.params.token);
    res.set("Cache-Control", "no-store");
    // Employee invitations no longer open a public form: employees sign in to the portal.
    if (inv && !PUBLIC_TYPES.includes(inv.surveyType)) {
      return res.json({ ok: true, status: "employee_portal", surveyType: inv.surveyType, portalUrl: employeeSurveyUrl() || null });
    }
    const state = invitationState(inv);
    if (state !== "valid") return res.json({ ok: true, status: state, surveyType: inv?.surveyType || null });

    const recipient = await Recipient.findById(inv.recipient).select("+emailEnc name").lean();
    if (!inv.openedAt) await Invitation.updateOne({ _id: inv._id, openedAt: null }, { $set: { openedAt: new Date() } });
    return res.json({
      ok: true,
      status: "valid",
      surveyType: inv.surveyType,
      recipient: recipient ? { name: recipient.name, email: decrypt(recipient.emailEnc) } : null,
      expiresAt: inv.expiresAt,
    });
  })
);

const submissionSchema = z.object({
  name: z
    .string({ error: "Please enter your full name." })
    .trim()
    .min(2, "Please enter your full name.")
    .max(120, "Name is too long.")
    .regex(/^[\p{L}\p{M}' .,-]+$/u, "Please use letters only in your name."),
  email: z.string({ error: "Please enter your email address." }).trim().toLowerCase().max(254).email("Please enter a valid email address."),
  answers: z.record(z.string(), z.unknown()).default({}),
  comment: z.string().max(COMMENT_MAX, `Please keep comments under ${COMMENT_MAX} characters.`).optional().default(""),
  inviteToken: z.string().max(100).optional(),
  // Honeypot: real people never see or fill this field.
  website: z.string().max(200).optional(),
  consent: z.literal(true, { error: "Please confirm you have read the privacy notice." }),
});

router.post(
  "/surveys/:type/responses",
  submitLimiter,
  ah(async (req, res) => {
    const type = publicType(req.params.type);
    const body = parse(submissionSchema, req.body || {});

    if (body.website) {
      // Pretend success to bots without storing anything.
      return res.status(201).json({ ok: true });
    }

    const survey = await Survey.findOne({ type }).lean();
    if (!survey || !survey.active) throw inactive();

    let invitation = null;
    if (body.inviteToken) {
      invitation = await loadInvitation(body.inviteToken);
      const state = invitationState(invitation);
      if (state === "completed") throw new HttpError(409, "This invitation has already been used to submit a response. Thank you!");
      if (state === "expired") throw new HttpError(410, "This invitation link has expired.");
      if (state !== "valid") throw badRequest("This invitation link is not valid.");
      if (invitation.surveyType !== type) throw badRequest("This invitation is for a different survey.");
    } else if (config.resubmitHours > 0) {
      // Public link: one response per email address per survey within the window (no accounts).
      const since = new Date(Date.now() - config.resubmitHours * 3600_000);
      if (await Response.exists({ surveyType: type, emailHash: emailIndex(body.email), submittedAt: { $gte: since } })) {
        throw new HttpError(409, "Thank you — we've already received feedback from this email address recently.", { code: "ALREADY_SUBMITTED" });
      }
    }

    const questions = await activeQuestions(type);
    const { answers, errors } = validateAnswers(questions, body.answers);
    if (Object.keys(errors).length) throw badRequest("Please answer the required questions.", { answers: errors });

    let response;
    try {
      response = await createResponse({
        surveyType: type,
        answers,
        comment: body.comment,
        name: body.name,
        email: body.email,
        invitation,
      });
    } catch (err) {
      if (err?.code === 11000) throw new HttpError(409, "This invitation has already been used to submit a response. Thank you!");
      throw err;
    }

    if (invitation) {
      const now = new Date();
      await Promise.all([
        Invitation.updateOne(
          { _id: invitation._id, completedAt: null },
          { $set: { completedAt: now, response: response._id, openedAt: invitation.openedAt || now } }
        ),
        Recipient.updateOne({ _id: invitation.recipient }, { $set: { lastCompletedAt: now } }),
      ]);
    }

    return res.status(201).json({ ok: true, id: String(response._id), thankYouMessage: survey.thankYouMessage });
  })
);

// Lightweight health check for monitoring the survey API.
// "Unsubscribe from survey emails" link in every survey email (signed token, no login).
router.post(
  "/unsubscribe",
  publicReadLimiter,
  ah(async (req, res) => {
    const { t } = parse(z.object({ t: z.string().max(300) }), req.body || {});
    const target = verifyUnsubscribeToken(t);
    if (!target) throw badRequest("This unsubscribe link isn't valid.");
    await suppress({ emailHash: target.emailHash, audience: target.audience, reason: "unsubscribed", source: "email-link" });
    res.json({ ok: true, surveyType: target.audience });
  })
);

router.get(
  "/health",
  ah(async (req, res) => {
    await Response.db.db.admin().ping();
    // Deployment check for the website's signed proxy (no secret values are revealed):
    // via "netlify-signed" = set up correctly; otherwise proxy.signature says why not.
    res.json({
      ok: true,
      via: req.viaNetlifyProxy ? "netlify-signed" : "direct",
      proxy: { secretConfigured: !!config.proxySecret, signature: req.proxySignature || "absent" },
    });
  })
);

export default router;
