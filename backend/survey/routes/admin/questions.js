// Question management and survey wording/settings.

import express from "express";
import { z } from "zod";
import { Question, QUESTION_TYPES, Response, Survey, SURVEY_TYPES } from "../../models/index.js";
import { ah, badRequest, cleanText, notFound, parse } from "../../lib/http.js";
import { requirePermission } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";

const router = express.Router();
const typeSchema = z.enum(SURVEY_TYPES);

const optionSchema = z.object({
  value: z.string().trim().max(80).optional(),
  label: z.string().trim().min(1, "Each option needs a label.").max(200),
});

const ratingLabelsSchema = z.array(z.string().trim().min(1, "Each label is required.").max(40)).length(5);

const questionSchema = z
  .object({
    surveyType: typeSchema,
    category: z.string().trim().min(1, "Choose or enter a topic.").max(80),
    prompt: z.string().trim().min(5, "Enter the question text.").max(500),
    helpText: z.string().trim().max(500).optional().default(""),
    type: z.enum(QUESTION_TYPES),
    options: z.array(optionSchema).max(15, "Use at most 15 options.").optional().default([]),
    ratingLabels: ratingLabelsSchema.optional().nullable(),
    required: z.boolean().default(true),
    enabled: z.boolean().default(true),
  })
  .superRefine((q, ctx) => {
    if (q.type.endsWith("choice") && q.options.length < 2) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Choice questions need at least two options." });
    }
  });

function slug(label) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60) || "option";
}

// Option values are stable identifiers stored in responses; keep existing ones
// and generate unique values for new options.
function normaliseOptions(options, existing = []) {
  const used = new Set();
  return options.map((o) => {
    const prior = existing.find((e) => (o.value && e.value === o.value) || e.label === o.label);
    let value = o.value || prior?.value || slug(o.label);
    let base = value;
    let n = 2;
    while (used.has(value)) value = `${base}_${n++}`;
    used.add(value);
    return { value, label: cleanText(o.label, 200) };
  });
}

function serialise(q, counts = new Map()) {
  return {
    id: String(q._id),
    surveyType: q.surveyType,
    category: q.category,
    prompt: q.prompt,
    helpText: q.helpText,
    type: q.type,
    options: q.options || [],
    ratingLabels: q.ratingLabels?.length === 5 ? q.ratingLabels : null,
    required: q.required,
    enabled: q.enabled,
    order: q.order,
    version: q.version,
    archived: !!q.archivedAt,
    responses: counts.get(String(q._id)) || 0,
    updatedAt: q.updatedAt,
  };
}

async function answerCounts(ids) {
  const rows = await Response.aggregate([
    { $match: { "answers.question": { $in: ids } } },
    { $unwind: "$answers" },
    { $match: { "answers.question": { $in: ids } } },
    { $group: { _id: "$answers.question", n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

router.get(
  "/questions",
  requirePermission("responses:read"),
  ah(async (req, res) => {
    const type = parse(typeSchema, req.query.type);
    const filter = { surveyType: type };
    if (req.query.archived !== "true") filter.archivedAt = null;
    const questions = await Question.find(filter).sort({ order: 1, _id: 1 }).lean();
    const counts = await answerCounts(questions.map((q) => q._id));
    const categories = await Question.distinct("category", { surveyType: type });
    res.json({ ok: true, questions: questions.map((q) => serialise(q, counts)), categories: categories.sort() });
  })
);

router.post(
  "/questions",
  requirePermission("questions:manage"),
  ah(async (req, res) => {
    const data = parse(questionSchema, req.body || {});
    const last = await Question.findOne({ surveyType: data.surveyType }).sort({ order: -1 }).lean();
    const question = await Question.create({
      ...data,
      options: data.type.endsWith("choice") ? normaliseOptions(data.options) : [],
      ratingLabels: data.type === "rating" && data.ratingLabels ? data.ratingLabels : undefined,
      order: (last?.order || 0) + 10,
      createdBy: req.admin._id,
      updatedBy: req.admin._id,
    });
    await audit(req, "question.created", { targetType: "question", targetId: question._id, details: { surveyType: data.surveyType, type: data.type } });
    res.status(201).json({ ok: true, question: serialise(question.toObject()) });
  })
);

router.put(
  "/questions/:id",
  requirePermission("questions:manage"),
  ah(async (req, res) => {
    const question = await Question.findById(req.params.id);
    if (!question || question.archivedAt) throw notFound("Question not found.");
    const data = parse(questionSchema, { ...req.body, surveyType: question.surveyType });

    const answered = (await answerCounts([question._id])).get(String(question._id)) || 0;
    if (answered && data.type !== question.type) {
      throw badRequest("This question already has responses, so its type can't change. Disable it and add a new question instead.");
    }

    const before = { prompt: question.prompt, category: question.category, type: question.type, required: question.required, options: question.options.map((o) => o.label) };
    question.set({
      category: data.category,
      prompt: data.prompt,
      helpText: data.helpText,
      type: data.type,
      options: data.type.endsWith("choice") ? normaliseOptions(data.options, question.options) : [],
      ratingLabels: data.type === "rating" && data.ratingLabels ? data.ratingLabels : undefined,
      required: data.required,
      enabled: data.enabled,
      updatedBy: req.admin._id,
    });
    const wordingChanged =
      before.prompt !== question.prompt ||
      before.category !== question.category ||
      before.type !== question.type ||
      JSON.stringify(before.options) !== JSON.stringify(question.options.map((o) => o.label));
    if (wordingChanged) question.version += 1;
    await question.save();

    await audit(req, "question.updated", {
      targetType: "question",
      targetId: question._id,
      details: { before, after: { prompt: question.prompt, category: question.category, type: question.type, required: question.required }, version: question.version },
    });
    res.json({ ok: true, question: serialise(question.toObject()) });
  })
);

router.patch(
  "/questions/:id/status",
  requirePermission("questions:manage"),
  ah(async (req, res) => {
    const { enabled } = parse(z.object({ enabled: z.boolean() }), req.body || {});
    const question = await Question.findOneAndUpdate(
      { _id: req.params.id, archivedAt: null },
      { $set: { enabled, updatedBy: req.admin._id } },
      { new: true }
    ).lean();
    if (!question) throw notFound("Question not found.");
    await audit(req, enabled ? "question.enabled" : "question.disabled", { targetType: "question", targetId: question._id });
    res.json({ ok: true, question: serialise(question) });
  })
);

router.post(
  "/questions/reorder",
  requirePermission("questions:manage"),
  ah(async (req, res) => {
    const { surveyType, ids } = parse(
      z.object({ surveyType: typeSchema, ids: z.array(z.string().regex(/^[a-f0-9]{24}$/)).min(1).max(200) }),
      req.body || {}
    );
    const count = await Question.countDocuments({ _id: { $in: ids }, surveyType });
    if (count !== ids.length) throw badRequest("Some questions don't belong to this survey.");
    await Question.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: (i + 1) * 10 } } } })));
    await audit(req, "question.reordered", { targetType: "survey", targetId: surveyType });
    res.json({ ok: true });
  })
);

// Questions with responses are archived (hidden but kept for history), never deleted.
router.delete(
  "/questions/:id",
  requirePermission("questions:manage"),
  ah(async (req, res) => {
    const question = await Question.findById(req.params.id);
    if (!question || question.archivedAt) throw notFound("Question not found.");
    const answered = (await answerCounts([question._id])).get(String(question._id)) || 0;
    if (answered) {
      question.archivedAt = new Date();
      question.enabled = false;
      await question.save();
      await audit(req, "question.archived", { targetType: "question", targetId: question._id, details: { answered } });
      return res.json({ ok: true, archived: true });
    }
    await question.deleteOne();
    await audit(req, "question.deleted", { targetType: "question", targetId: question._id });
    return res.json({ ok: true, archived: false });
  })
);

// ---------------------------------------------------------------- surveys

const surveySchema = z.object({
  title: z.string().trim().min(3).max(160),
  intro: z.string().trim().max(2000).default(""),
  privacyNotice: z.string().trim().min(20, "A privacy notice is required.").max(4000),
  sensitiveConcernsNotice: z.string().trim().max(2000).default(""),
  thankYouMessage: z.string().trim().max(2000).default(""),
  // No longer used (every active survey is public); accepted for older dashboards.
  allowPublicResponses: z.boolean().optional().default(true),
  active: z.boolean(),
  ratingLabels: ratingLabelsSchema,
});

function serialiseSurvey(s) {
  return {
    type: s.type,
    title: s.title,
    intro: s.intro,
    privacyNotice: s.privacyNotice,
    sensitiveConcernsNotice: s.sensitiveConcernsNotice,
    thankYouMessage: s.thankYouMessage,
    allowPublicResponses: s.allowPublicResponses,
    active: s.active,
    ratingLabels: s.ratingLabels,
    updatedAt: s.updatedAt,
  };
}

router.get(
  "/surveys",
  requirePermission("responses:read"),
  ah(async (req, res) => {
    const surveys = await Survey.find({}).sort({ type: 1 }).lean();
    res.json({ ok: true, surveys: surveys.map(serialiseSurvey) });
  })
);

router.put(
  "/surveys/:type",
  requirePermission("surveys:manage"),
  ah(async (req, res) => {
    const type = parse(typeSchema, req.params.type);
    const data = parse(surveySchema, req.body || {});
    const survey = await Survey.findOneAndUpdate({ type }, { $set: { ...data, updatedBy: req.admin._id } }, { new: true }).lean();
    if (!survey) throw notFound("Survey not found.");
    await audit(req, "survey.updated", {
      targetType: "survey",
      targetId: type,
      details: { active: data.active, allowPublicResponses: data.allowPublicResponses },
    });
    res.json({ ok: true, survey: serialiseSurvey(survey) });
  })
);

export default router;
