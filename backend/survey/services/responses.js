import { Question, Response } from "../models/index.js";
import { cleanText } from "../lib/http.js";
import { emailIndex, encrypt, normaliseEmail } from "../lib/crypto.js";
import { maskEmail } from "../lib/mask.js";

export const TEXT_ANSWER_MAX = 2000;
export const COMMENT_MAX = 3000;

export async function activeQuestions(surveyType) {
  return Question.find({ surveyType, enabled: true, archivedAt: null }).sort({ order: 1, _id: 1 }).lean();
}

// Public shape of a question (no internal fields).
export function publicQuestion(q, survey) {
  return {
    id: String(q._id),
    category: q.category,
    prompt: q.prompt,
    helpText: q.helpText || "",
    type: q.type,
    required: !!q.required,
    options: (q.options || []).map((o) => ({ value: o.value, label: o.label })),
    ratingLabels: q.type === "rating" ? (q.ratingLabels?.length === 5 ? q.ratingLabels : survey.ratingLabels) : undefined,
  };
}

function isBlank(value) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0)
  );
}

// Validates answers against the currently enabled questions and builds the
// stored snapshot. Returns { answers, errors }.
export function validateAnswers(questions, raw = {}) {
  const errors = {};
  const answers = [];
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

  for (const q of questions) {
    const id = String(q._id);
    const value = input[id];

    if (isBlank(value)) {
      if (q.required) errors[id] = "This question is required.";
      continue;
    }

    const base = {
      question: q._id,
      questionVersion: q.version || 1,
      category: q.category,
      prompt: q.prompt,
      type: q.type,
    };

    if (q.type === "rating") {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > 5) {
        errors[id] = "Please choose a rating from 1 to 5.";
        continue;
      }
      answers.push({ ...base, value: n });
    } else if (q.type === "single_choice") {
      const option = (q.options || []).find((o) => o.value === value);
      if (typeof value !== "string" || !option) {
        errors[id] = "Please choose one of the listed options.";
        continue;
      }
      answers.push({ ...base, value, labels: [option.label] });
    } else if (q.type === "multi_choice") {
      const values = Array.isArray(value) ? [...new Set(value)] : [value];
      const options = values.map((v) => (q.options || []).find((o) => o.value === v));
      if (values.some((v) => typeof v !== "string") || options.some((o) => !o)) {
        errors[id] = "Please choose from the listed options.";
        continue;
      }
      answers.push({ ...base, value: values, labels: options.map((o) => o.label) });
    } else if (q.type === "text") {
      if (typeof value !== "string") {
        errors[id] = "Please enter text.";
        continue;
      }
      if (value.length > TEXT_ANSWER_MAX) {
        errors[id] = `Please keep this under ${TEXT_ANSWER_MAX} characters.`;
        continue;
      }
      const text = cleanText(value, TEXT_ANSWER_MAX);
      if (!text) {
        if (q.required) errors[id] = "This question is required.";
        continue;
      }
      answers.push({ ...base, value: text });
    }
  }

  return { answers, errors };
}

export function ratingSummary(answers) {
  const ratings = answers.filter((a) => a.type === "rating").map((a) => a.value);
  if (!ratings.length) return { ratingAverage: null, ratingCount: 0 };
  const avg = ratings.reduce((s, v) => s + v, 0) / ratings.length;
  return { ratingAverage: Math.round(avg * 100) / 100, ratingCount: ratings.length };
}

export async function createResponse({ surveyType, answers, comment, name, email, invitation, source = "public", employeeAccount = null }) {
  const normalised = normaliseEmail(email);
  return Response.create({
    surveyType,
    answers,
    comment: cleanText(comment, COMMENT_MAX),
    respondentName: cleanText(name, 120),
    emailEnc: encrypt(normalised),
    emailHash: emailIndex(normalised),
    emailMasked: maskEmail(normalised),
    ...ratingSummary(answers),
    source: invitation ? "invitation" : source,
    employeeAccount,
    invitation: invitation?._id || null,
    campaign: invitation?.campaign || null,
    run: invitation?.run || null,
    submittedAt: new Date(),
  });
}
