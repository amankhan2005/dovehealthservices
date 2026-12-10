import ExcelJS from "exceljs";
import { Question, Response } from "../models/index.js";
import { decrypt } from "../lib/crypto.js";
import { TIMEZONE, categoryStats, periodComparison, questionStats } from "./analytics.js";

const MAX_EXPORT_ROWS = 50_000;

const dateFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatAnswer(answer) {
  if (!answer) return "";
  if (answer.type === "rating") return answer.value;
  if (answer.labels?.length) return answer.labels.join("; ");
  return Array.isArray(answer.value) ? answer.value.join("; ") : answer.value ?? "";
}

// Builds a flat table of responses. Contact details are masked unless the
// caller has explicitly been authorised to include them.
export async function responseTable(filter, { includeContacts = false } = {}) {
  const query = Response.find(filter).sort({ submittedAt: -1 }).limit(MAX_EXPORT_ROWS);
  if (includeContacts) query.select("+emailEnc");
  const docs = await query.lean();

  const current = await Question.find({ surveyType: filter.surveyType }).sort({ order: 1 }).lean();
  const order = new Map(current.map((q, i) => [String(q._id), i]));
  const columns = new Map();
  for (const doc of docs) {
    for (const a of doc.answers) {
      const id = String(a.question);
      if (!columns.has(id)) {
        const q = current.find((c) => String(c._id) === id);
        columns.set(id, { id, header: `${q?.category || a.category}: ${q?.prompt || a.prompt}` });
      }
    }
  }
  const questionColumns = [...columns.values()].sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9));

  const headers = [
    "Submitted",
    "Survey",
    "Name",
    includeContacts ? "Email" : "Email (masked)",
    "Source",
    "Average rating",
    ...questionColumns.map((c) => c.header),
    "Additional comments",
  ];

  const rows = docs.map((doc) => {
    const byQuestion = new Map(doc.answers.map((a) => [String(a.question), a]));
    return [
      dateFmt.format(new Date(doc.submittedAt)),
      doc.surveyType === "employee" ? "Employee" : "Client",
      doc.respondentName,
      includeContacts ? decrypt(doc.emailEnc) : doc.emailMasked,
      doc.source === "invitation" ? "Invitation" : "Survey link",
      doc.ratingAverage ?? "",
      ...questionColumns.map((c) => formatAnswer(byQuestion.get(c.id))),
      doc.comment || "",
    ];
  });

  return { headers, rows, truncated: docs.length === MAX_EXPORT_ROWS };
}

// CSV with protection against spreadsheet formula injection.
export function toCsv(headers, rows) {
  const cell = (value) => {
    let s = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers, ...rows].map((r) => r.map(cell).join(","));
  return `﻿${lines.join("\r\n")}\r\n`;
}

function styleHeader(sheet) {
  const row = sheet.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B4077" } };
  row.alignment = { vertical: "middle", wrapText: true };
  row.height = 30;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

const safeCell = (v) => (typeof v === "string" && /^[=+\-@]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) ? `'${v}` : v);

export async function responsesWorkbook(filter, options) {
  const { headers, rows } = await responseTable(filter, options);
  const wb = new ExcelJS.Workbook();
  wb.creator = "Dove Health Feedback Portal";
  wb.created = new Date();
  const sheet = wb.addWorksheet("Responses");
  sheet.addRow(headers);
  rows.forEach((r) => sheet.addRow(r.map(safeCell)));
  sheet.columns.forEach((col, i) => {
    col.width = i < 6 ? [18, 10, 24, 28, 14, 14][i] : 32;
    col.alignment = { vertical: "top", wrapText: i >= 6 };
  });
  styleHeader(sheet);
  return wb;
}

export async function analyticsWorkbook(surveyType, { start, end }) {
  const match = { surveyType, submittedAt: { $gte: start, $lte: end } };
  const [questions, categories, periods] = await Promise.all([
    questionStats(match, surveyType),
    categoryStats(match),
    periodComparison(surveyType, end),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Dove Health Feedback Portal";
  wb.created = new Date();

  const q = wb.addWorksheet("Question averages");
  q.addRow(["Category", "Question", "Type", "Responses", "Average (1–5)", "1", "2", "3", "4", "5", "Top choices", "Currently enabled"]);
  questions.forEach((s) =>
    q.addRow([
      s.category,
      safeCell(s.prompt),
      s.type,
      s.responses,
      s.average ?? "",
      ...(s.distribution || ["", "", "", "", ""]),
      (s.options || []).slice(0, 5).map((o) => `${o.label} (${o.count})`).join("; "),
      s.enabled ? "Yes" : "No",
    ])
  );
  q.columns = [22, 60, 14, 12, 14, 6, 6, 6, 6, 6, 50, 16].map((width) => ({ width }));
  styleHeader(q);

  const c = wb.addWorksheet("Category averages");
  c.addRow(["Category", "Average (1–5)", "Ratings"]);
  categories.forEach((r) => c.addRow([r.category, r.average, r.ratings]));
  c.columns = [{ width: 28 }, { width: 16 }, { width: 12 }];
  styleHeader(c);

  const p = wb.addWorksheet("15-day comparison");
  const cats = [...new Set(periods.periods.flatMap((x) => x.categories.map((k) => k.category)))];
  p.addRow(["Period start", "Period end", "Responses", "Average (1–5)", ...cats]);
  periods.periods.forEach((x) =>
    p.addRow([
      x.start.toISOString().slice(0, 10),
      x.end.toISOString().slice(0, 10),
      x.responses,
      x.average ?? "",
      ...cats.map((k) => x.categories.find((y) => y.category === k)?.average ?? ""),
    ])
  );
  p.columns = [14, 14, 12, 14, ...cats.map(() => 20)].map((width) => ({ width }));
  styleHeader(p);

  return wb;
}
