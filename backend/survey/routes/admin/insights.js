// Overview, response review, analytics and exports.

import express from "express";
import { z } from "zod";
import { Response, SURVEY_TYPES } from "../../models/index.js";
import { ah, escapeRegex, forbidden, notFound, parse } from "../../lib/http.js";
import { can } from "../../lib/permissions.js";
import { decrypt, emailIndex } from "../../lib/crypto.js";
import { consumeStepUp, reauthRequired, requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";
import { comparison, overview, parseRange, surveyAnalytics } from "../../services/analytics.js";
import { analyticsWorkbook, responsesWorkbook, responseTable, toCsv } from "../../services/exports.js";

const router = express.Router();
const typeSchema = z.enum(SURVEY_TYPES);

router.get(
  "/overview",
  requirePermission("analytics:read"),
  ah(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 7), 365);
    res.json({ ok: true, ...(await overview({ days })) });
  })
);

// ---------------------------------------------------------------- responses

const listSchema = z.object({
  type: typeSchema,
  q: z.string().trim().max(120).optional(),
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
  minRating: z.coerce.number().min(1).max(5).optional(),
  maxRating: z.coerce.number().min(1).max(5).optional(),
  hasComment: z.enum(["true", "false"]).optional(),
  source: z.enum(["invitation", "public", "employee_portal"]).optional(),
  sort: z.enum(["newest", "oldest", "rating_high", "rating_low"]).default("newest"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(5).max(100).default(20),
});

function responseFilter(params) {
  const filter = { surveyType: params.type };
  const and = [];
  if (params.from || params.to) {
    const { start, end } = parseRange({ from: params.from || "1970-01-01", to: params.to });
    filter.submittedAt = { $gte: start, $lte: end };
  }
  if (params.minRating || params.maxRating) {
    filter.ratingAverage = {};
    if (params.minRating) filter.ratingAverage.$gte = params.minRating;
    if (params.maxRating) filter.ratingAverage.$lte = params.maxRating;
  }
  if (params.hasComment === "true") and.push({ $or: [{ comment: { $nin: ["", null] } }, { "answers.type": "text" }] });
  if (params.hasComment === "false") and.push({ comment: { $in: ["", null] } }, { "answers.type": { $ne: "text" } });
  if (params.source) filter.source = params.source;
  if (params.q) {
    const rx = { $regex: escapeRegex(params.q), $options: "i" };
    const or = [{ respondentName: rx }, { comment: rx }];
    // Email search uses the keyed blind index (exact match); addresses are never queried in clear.
    if (params.q.includes("@")) or.push({ emailHash: emailIndex(params.q) });
    and.push({ $or: or });
  }
  if (and.length) filter.$and = and;
  return filter;
}

const SORTS = {
  newest: { submittedAt: -1 },
  oldest: { submittedAt: 1 },
  rating_high: { ratingAverage: -1, submittedAt: -1 },
  rating_low: { ratingAverage: 1, submittedAt: -1 },
};

function serialise(doc) {
  return {
    id: String(doc._id),
    surveyType: doc.surveyType,
    name: doc.respondentName,
    email: doc.emailMasked,
    ratingAverage: doc.ratingAverage,
    ratingCount: doc.ratingCount,
    comment: doc.comment,
    source: doc.source,
    submittedAt: doc.submittedAt,
    answers: doc.answers?.map((a) => ({
      questionId: String(a.question),
      questionVersion: a.questionVersion,
      category: a.category,
      prompt: a.prompt,
      type: a.type,
      value: a.value,
      labels: a.labels,
    })),
  };
}

router.get(
  "/responses",
  requirePermission("responses:read"),
  ah(async (req, res) => {
    const params = parse(listSchema, req.query);
    const filter = responseFilter(params);
    const [total, docs] = await Promise.all([
      Response.countDocuments(filter),
      Response.find(filter)
        .sort(SORTS[params.sort])
        .skip((params.page - 1) * params.limit)
        .limit(params.limit)
        .lean(),
    ]);
    res.json({
      ok: true,
      total,
      page: params.page,
      pages: Math.max(1, Math.ceil(total / params.limit)),
      items: docs.map(serialise),
    });
  })
);

router.get(
  "/responses/:id",
  requirePermission("responses:read"),
  ah(async (req, res) => {
    const doc = await Response.findById(req.params.id).lean();
    if (!doc) throw notFound("Response not found.");
    res.json({ ok: true, response: serialise(doc) });
  })
);

// Full contact details: Super Admin only (contacts:reveal); always audited.
router.post(
  "/responses/:id/reveal-contact",
  requirePermission("contacts:reveal"),
  requireRecentAuth,
  ah(async (req, res) => {
    const reason = z.string().trim().min(3, "Please give a short reason.").max(200).parse(req.body?.reason ?? "");
    const doc = await Response.findById(req.params.id).select("+emailEnc surveyType").lean();
    if (!doc) throw notFound("Response not found.");
    await audit(req, "contact.revealed", { targetType: "response", targetId: doc._id, details: { surveyType: doc.surveyType, reason } });
    res.set("Cache-Control", "no-store");
    res.json({ ok: true, email: decrypt(doc.emailEnc) });
  })
);

router.delete(
  "/responses/:id",
  requirePermission("responses:delete"),
  requireRecentAuth,
  ah(async (req, res) => {
    const doc = await Response.findByIdAndDelete(req.params.id).lean();
    if (!doc) throw notFound("Response not found.");
    await audit(req, "response.deleted", { targetType: "response", targetId: doc._id, details: { surveyType: doc.surveyType } });
    res.json({ ok: true });
  })
);

// ---------------------------------------------------------------- analytics

const rangeSchema = z.object({
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
  days: z.string().max(5).optional(),
});

router.get(
  "/analytics/compare",
  requirePermission("analytics:read"),
  ah(async (req, res) => {
    res.json({ ok: true, ...(await comparison(parse(rangeSchema, req.query))) });
  })
);

router.get(
  "/analytics/:type",
  requirePermission("analytics:read"),
  ah(async (req, res) => {
    const type = parse(typeSchema, req.params.type);
    res.json({ ok: true, ...(await surveyAnalytics(type, parse(rangeSchema, req.query))) });
  })
);

// ---------------------------------------------------------------- exports

const exportSchema = listSchema.omit({ page: true, limit: true, sort: true }).extend({
  includeContacts: z.enum(["true", "false"]).default("false"),
});

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

router.get(
  "/exports/responses.:format",
  requirePermission("reports:export"),
  ah(async (req, res) => {
    const format = parse(z.enum(["csv", "xlsx"]), req.params.format);
    const params = parse(exportSchema, req.query);
    const includeContacts = params.includeContacts === "true";
    if (includeContacts && !can(req.admin, "contacts:reveal")) {
      throw forbidden("Exports with full contact details require Super Admin access.");
    }
    // Full contact details leave the system in this file: confirm the password first.
    if (includeContacts && !(await consumeStepUp(req))) return reauthRequired(res);
    const filter = responseFilter(params);
    const filename = `dove-health-${params.type}-responses-${stamp()}.${format}`;

    await audit(req, "export.responses", {
      targetType: "survey",
      targetId: params.type,
      details: { format, includeContacts, filters: { ...params, q: params.q ? "[search]" : undefined } },
    });

    res.set("Cache-Control", "no-store");
    res.attachment(filename);
    if (format === "csv") {
      const { headers, rows } = await responseTable(filter, { includeContacts });
      res.type("text/csv; charset=utf-8").send(toCsv(headers, rows));
    } else {
      const wb = await responsesWorkbook(filter, { includeContacts });
      res.type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      await wb.xlsx.write(res);
      res.end();
    }
  })
);

router.get(
  "/exports/analytics.xlsx",
  requirePermission("reports:export"),
  ah(async (req, res) => {
    const type = parse(typeSchema, req.query.type);
    const range = parseRange(parse(rangeSchema, req.query));
    await audit(req, "export.analytics", { targetType: "survey", targetId: type, details: { from: range.start, to: range.end } });
    const wb = await analyticsWorkbook(type, range);
    res.set("Cache-Control", "no-store");
    res.attachment(`dove-health-${type}-analytics-${stamp()}.xlsx`);
    res.type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    await wb.xlsx.write(res);
    res.end();
  })
);

export default router;
