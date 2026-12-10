// Analytics computed from stored responses. Nothing here is hard-coded:
// every figure is an aggregation over survey_responses.
//
// Historical integrity: question-level stats are grouped by question id and
// use the wording snapshot stored with each answer, so editing or disabling a
// question never rewrites past results.

import mongoose from "mongoose";
import { Invitation, Question, Response } from "../models/index.js";
import { extractThemes } from "../lib/themes.js";

export const TIMEZONE = process.env.SURVEY_TIMEZONE || "America/New_York";
const DAY = 86_400_000;
const PERIOD_DAYS = 15;

const round = (n, d = 2) => (n === null || n === undefined || Number.isNaN(n) ? null : Math.round(n * 10 ** d) / 10 ** d);

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// UTC instant of local midnight at the start of `dateStr` (YYYY-MM-DD) in `tz`.
export function zonedDayStart(dateStr, tz = TIMEZONE) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(guess))
      .map((p) => [p.type, p.value])
  );
  const asLocal = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  const offset = asLocal - guess; // tz offset at that instant
  let start = guess - offset;
  // Re-check across a DST change on that day.
  const check = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(start));
  if (check !== dateStr) start += check < dateStr ? 3600_000 : -3600_000;
  return new Date(start);
}

function parseBound(value, endOfDay) {
  if (DATE_ONLY.test(String(value))) {
    const start = zonedDayStart(String(value));
    if (!endOfDay) return start;
    const [y, m, d] = String(value).split("-").map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
    return new Date(zonedDayStart(next).getTime() - 1);
  }
  return new Date(value);
}

export function parseRange({ from, to, days } = {}) {
  const end = to ? parseBound(to, true) : new Date();
  let start;
  if (from) start = parseBound(from, false);
  else if (days === "all") start = new Date(0);
  else start = new Date(end.getTime() - (Number(days) > 0 ? Number(days) : 90) * DAY);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return { start: new Date(end.getTime() - 90 * DAY), end };
  }
  return { start, end };
}

function matchStage(surveyType, start, end) {
  const m = { submittedAt: { $gte: start, $lte: end } };
  if (surveyType) m.surveyType = surveyType;
  return m;
}

// Mean over every individual 1–5 rating answer.
async function ratingStats(match) {
  const [row] = await Response.aggregate([
    { $match: match },
    { $unwind: "$answers" },
    { $match: { "answers.type": "rating" } },
    { $group: { _id: null, avg: { $avg: "$answers.value" }, count: { $sum: 1 } } },
  ]);
  return { average: round(row?.avg ?? null), ratings: row?.count ?? 0 };
}

async function countsAndAverages(match) {
  const [responses, ratings] = await Promise.all([Response.countDocuments(match), ratingStats(match)]);
  return { responses, ...ratings };
}

function delta(current, previous) {
  return {
    responses: current.responses - previous.responses,
    average: current.average !== null && previous.average !== null ? round(current.average - previous.average) : null,
  };
}

// ---------------------------------------------------------------------------
// Overview (dashboard home)
// ---------------------------------------------------------------------------
export async function overview({ days = 30 } = {}) {
  const now = new Date();
  const curStart = new Date(now.getTime() - PERIOD_DAYS * DAY);
  const prevStart = new Date(now.getTime() - 2 * PERIOD_DAYS * DAY);

  const byType = {};
  for (const type of ["employee", "client"]) {
    const [total, allTime, current, previous] = await Promise.all([
      Response.countDocuments({ surveyType: type }),
      ratingStats({ surveyType: type }),
      countsAndAverages(matchStage(type, curStart, now)),
      countsAndAverages({ surveyType: type, submittedAt: { $gte: prevStart, $lt: curStart } }),
    ]);
    byType[type] = {
      total,
      average: allTime.average,
      ratings: allTime.ratings,
      last15: current,
      previous15: previous,
      change: delta(current, previous),
    };
  }

  const trend = await dailyTrend({ start: new Date(now.getTime() - days * DAY), end: now });

  const recent = await Response.find({})
    .sort({ submittedAt: -1 })
    .limit(8)
    .select("surveyType respondentName emailMasked ratingAverage submittedAt comment")
    .lean();

  const invitationWindow = { sentAt: { $gte: curStart } };
  const [sent15, completed15] = await Promise.all([
    // Handed to the email provider only — log-mode invitations were never sent.
    Invitation.countDocuments({ ...invitationWindow, status: "sent", deliveryStatus: { $ne: "not_sent" } }),
    Invitation.countDocuments({ ...invitationWindow, completedAt: { $ne: null } }),
  ]);

  const overall = await ratingStats({});
  return {
    generatedAt: now,
    totals: {
      employee: byType.employee.total,
      client: byType.client.total,
      all: byType.employee.total + byType.client.total,
      averageAll: overall.average,
    },
    byType,
    trend,
    invitations: {
      sentLast15: sent15,
      completedLast15: completed15,
      completionRate: sent15 ? round(completed15 / sent15, 3) : null,
    },
    recent: recent.map((r) => ({
      id: String(r._id),
      surveyType: r.surveyType,
      name: r.respondentName,
      email: r.emailMasked,
      ratingAverage: r.ratingAverage,
      hasComment: !!r.comment,
      submittedAt: r.submittedAt,
    })),
  };
}

// Daily response counts and average rating per survey type.
export async function dailyTrend({ start, end, surveyType } = {}) {
  const rows = await Response.aggregate([
    { $match: matchStage(surveyType, start, end) },
    {
      $group: {
        _id: {
          day: { $dateToString: { format: "%Y-%m-%d", date: "$submittedAt", timezone: TIMEZONE } },
          type: "$surveyType",
        },
        count: { $sum: 1 },
        avg: { $avg: "$ratingAverage" },
      },
    },
  ]);

  const days = [];
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" });
  for (let t = start.getTime(); t <= end.getTime() + 1; t += DAY) days.push(fmt.format(new Date(t)));
  const unique = [...new Set(days)];
  const lookup = new Map(rows.map((r) => [`${r._id.day}|${r._id.type}`, r]));

  return unique.map((day) => {
    const e = lookup.get(`${day}|employee`);
    const c = lookup.get(`${day}|client`);
    return {
      date: day,
      employee: e?.count ?? 0,
      client: c?.count ?? 0,
      employeeAvg: round(e?.avg ?? null),
      clientAvg: round(c?.avg ?? null),
    };
  });
}

// ---------------------------------------------------------------------------
// Survey analytics (per audience)
// ---------------------------------------------------------------------------
export async function surveyAnalytics(surveyType, range) {
  const { start, end } = parseRange(range);
  const match = matchStage(surveyType, start, end);

  const [summary, questions, categories, periods, trend, themes, commentCount, invitationStats] = await Promise.all([
    countsAndAverages(match),
    questionStats(match, surveyType),
    categoryStats(match),
    periodComparison(surveyType, end),
    dailyTrend({ start, end, surveyType }),
    themeStats(match),
    Response.countDocuments({ ...match, comment: { $nin: ["", null] } }),
    Invitation.aggregate([
      { $match: { surveyType, sentAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: null,
          sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $ne: ["$completedAt", null] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const inv = invitationStats[0] || { sent: 0, completed: 0 };
  return {
    surveyType,
    range: { from: start, to: end },
    summary: {
      ...summary,
      comments: commentCount,
      invitationsSent: inv.sent,
      invitationsCompleted: inv.completed,
      completionRate: inv.sent ? round(inv.completed / inv.sent, 3) : null,
    },
    questions,
    categories,
    periods,
    trend,
    themes,
  };
}

export async function questionStats(match, surveyType) {
  const rows = await Response.aggregate([
    { $match: match },
    { $unwind: "$answers" },
    {
      $group: {
        _id: "$answers.question",
        type: { $last: "$answers.type" },
        category: { $last: "$answers.category" },
        prompt: { $last: "$answers.prompt" },
        count: { $sum: 1 },
        avg: { $avg: { $cond: [{ $eq: ["$answers.type", "rating"] }, "$answers.value", null] } },
        values: { $push: { $cond: [{ $eq: ["$answers.type", "text"] }, null, "$answers.value"] } },
        labels: { $push: "$answers.labels" },
        versions: { $addToSet: "$answers.questionVersion" },
      },
    },
  ]);

  const current = await Question.find({ surveyType }).lean();
  const byId = new Map(current.map((q) => [String(q._id), q]));

  const stats = rows.map((r) => {
    const q = byId.get(String(r._id));
    const base = {
      questionId: String(r._id),
      prompt: q?.prompt || r.prompt,
      category: q?.category || r.category,
      type: r.type,
      responses: r.count,
      enabled: !!q && q.enabled && !q.archivedAt,
      order: q?.order ?? 9999,
      versions: r.versions.sort(),
    };
    if (r.type === "rating") {
      const distribution = [0, 0, 0, 0, 0];
      r.values.forEach((v) => {
        if (v >= 1 && v <= 5) distribution[v - 1] += 1;
      });
      return { ...base, average: round(r.avg), distribution };
    }
    if (r.type === "single_choice" || r.type === "multi_choice") {
      const counts = new Map();
      r.values.forEach((v, i) => {
        const vals = Array.isArray(v) ? v : [v];
        const labels = r.labels[i] || [];
        vals.forEach((val, j) => {
          const label = q?.options?.find((o) => o.value === val)?.label || labels[j] || val;
          const prev = counts.get(val) || { value: val, label, count: 0 };
          prev.count += 1;
          counts.set(val, prev);
        });
      });
      const options = [...counts.values()].sort((a, b) => b.count - a.count);
      return { ...base, options };
    }
    return base;
  });

  // Include enabled questions that have no answers yet, so the report is complete.
  current
    .filter((q) => q.enabled && !q.archivedAt && !stats.some((s) => s.questionId === String(q._id)))
    .forEach((q) =>
      stats.push({
        questionId: String(q._id),
        prompt: q.prompt,
        category: q.category,
        type: q.type,
        responses: 0,
        enabled: true,
        order: q.order,
        versions: [],
        ...(q.type === "rating" ? { average: null, distribution: [0, 0, 0, 0, 0] } : {}),
        ...(q.type.endsWith("choice") ? { options: [] } : {}),
      })
    );

  return stats.sort((a, b) => a.order - b.order);
}

export async function categoryStats(match) {
  const rows = await Response.aggregate([
    { $match: match },
    { $unwind: "$answers" },
    { $match: { "answers.type": "rating" } },
    { $group: { _id: "$answers.category", avg: { $avg: "$answers.value" }, count: { $sum: 1 } } },
    { $sort: { avg: -1 } },
  ]);
  return rows.map((r) => ({ category: r._id, average: round(r.avg), ratings: r.count }));
}

// The last six 15-day periods ending at `end`, most recent last.
export async function periodComparison(surveyType, end = new Date(), count = 6) {
  const periods = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const pEnd = new Date(end.getTime() - i * PERIOD_DAYS * DAY);
    const pStart = new Date(pEnd.getTime() - PERIOD_DAYS * DAY);
    const match = { surveyType, submittedAt: { $gt: pStart, $lte: pEnd } };
    const [stats, cats] = await Promise.all([countsAndAverages(match), categoryStats(match)]);
    periods.push({ start: pStart, end: pEnd, ...stats, categories: cats });
  }
  const cur = periods[periods.length - 1];
  const prev = periods[periods.length - 2];
  return { periodDays: PERIOD_DAYS, periods, change: delta(cur, prev) };
}

async function themeStats(match) {
  const docs = await Response.find(match)
    .sort({ submittedAt: -1 })
    .limit(5000)
    .select("comment answers.type answers.value ratingAverage")
    .lean();
  const items = docs
    .map((d) => ({
      text: [d.comment, ...d.answers.filter((a) => a.type === "text").map((a) => a.value)].filter(Boolean).join(" \n "),
      rating: d.ratingAverage,
    }))
    .filter((d) => d.text);
  return { analysed: items.length, ...extractThemes(items) };
}

// ---------------------------------------------------------------------------
// Employee vs client comparison
// ---------------------------------------------------------------------------
export async function comparison(range) {
  const { start, end } = parseRange(range);
  const out = {};
  for (const type of ["employee", "client"]) {
    const match = matchStage(type, start, end);
    const [stats, distribution, periods] = await Promise.all([
      countsAndAverages(match),
      Response.aggregate([
        { $match: match },
        { $unwind: "$answers" },
        { $match: { "answers.type": "rating" } },
        { $group: { _id: "$answers.value", count: { $sum: 1 } } },
      ]),
      periodComparison(type, end),
    ]);
    const dist = [0, 0, 0, 0, 0];
    distribution.forEach((d) => {
      if (d._id >= 1 && d._id <= 5) dist[d._id - 1] = d.count;
    });
    out[type] = { ...stats, distribution: dist, periods: periods.periods.map(({ categories, ...p }) => p) };
  }
  return { range: { from: start, to: end }, ...out };
}

export const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));
