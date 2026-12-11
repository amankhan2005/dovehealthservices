// Employee forms: what each employee may fill in, and the submission rule.
//
// Eligibility is decided here, on the server, from stored timestamps only:
//   recurring → once per `cooldownDays` whole calendar days in the organisation's time
//               zone (submitted on the 11th with 15 days → open again on the 26th)
//   once      → a single submission
// A submission first CLAIMS the (employee, form) state document atomically; a second
// request — in parallel, from another browser, after signing out, or straight to the
// API — finds the claim and is refused. Every response is kept; a new cycle never
// replaces an earlier one.

import crypto from "node:crypto";
import { config } from "../config.js";
import { EmployeeAccount, EmployeeForm, EmployeeFormState, EmployeeSubmission, Invitation, Recipient, Response, Survey } from "../models/index.js";
import { HttpError } from "../lib/http.js";
import { decrypt, emailIndex } from "../lib/crypto.js";
import { localDate, startOfDayPlus } from "../lib/zonedTime.js";
import { activeQuestions, createResponse, publicQuestion, validateAnswers } from "./responses.js";

const DAY_MS = 86_400_000;

// Replaceable in tests to move time forward.
export const clock = { now: () => new Date() };

// The forms that exist from the start. Existing data is never modified: the Employee
// Feedback Survey keeps its current questions (the "employee" question set) and all
// earlier responses.
const DEFAULT_FORMS = [
  {
    key: "employee-feedback",
    name: "Employee Feedback Survey",
    description: "Share how things are going at work: your environment, support from your team, workload and communication.",
    kind: "survey",
    questionSet: "employee",
    recurrence: "recurring",
    cooldownDays: config.defaultIntervalDays || 15,
    order: 10,
  },
];

export async function ensureEmployeeForms() {
  for (const def of DEFAULT_FORMS) {
    await EmployeeForm.updateOne({ key: def.key }, { $setOnInsert: def }, { upsert: true });
  }
}

// ---------------------------------------------------------------- status

// A form is open only while BOTH its own switch (Employee area → Forms) and its survey's
// switch (Surveys page; surveyActive) are on.
function windowState(form, now) {
  if (!form.active || form.surveyActive === false) return "inactive";
  if (form.opensAt && now < form.opensAt) return "not_open";
  if (form.closesAt && now >= form.closesAt) return "closed";
  return "open";
}

// Latest submission time that still blocks a recurring form at `now`.
function cooldownCutoff(form, now) {
  return startOfDayPlus(now, 1 - form.cooldownDays, config.employee.timeZone);
}

export function formStatus(form, state, now = clock.now()) {
  const tz = config.employee.timeZone;
  const last = state?.lastSubmittedAt || null;
  const base = {
    lastSubmittedAt: last,
    submissionCount: state?.submissionCount || 0,
    nextEligibleAt: null,
    nextEligibleDate: null,
    daysUntilEligible: 0,
  };
  const win = windowState(form, now);
  if (win !== "open") return { ...base, status: win };
  if (!last) return { ...base, status: "available" };
  if (form.recurrence === "once") return { ...base, status: "completed" };
  const next = startOfDayPlus(last, form.cooldownDays, tz);
  if (next <= now) return { ...base, status: "available", nextEligibleAt: null };
  return {
    ...base,
    status: "cooldown",
    nextEligibleAt: next,
    nextEligibleDate: localDate(next, tz),
    daysUntilEligible: Math.max(1, Math.ceil((next.getTime() - now.getTime()) / DAY_MS)),
  };
}

export function publicForm(form) {
  return {
    key: form.key,
    name: form.name,
    description: form.description,
    kind: form.kind,
    recurrence: form.recurrence,
    cooldownDays: form.cooldownDays,
    opensAt: form.opensAt,
    closesAt: form.closesAt,
  };
}

// ---------------------------------------------------------------- employee views

// Adds each form's survey on/off state (Survey.active of its question set).
export async function withSurveyState(forms) {
  const sets = [...new Set(forms.map((f) => f.questionSet))];
  const surveys = await Survey.find({ type: { $in: sets } }).select("type active").lean();
  const active = new Map(surveys.map((x) => [x.type, !!x.active]));
  return forms.map((f) => ({ ...f, surveyActive: active.get(f.questionSet) ?? false }));
}

export async function formsForEmployee(employeeId) {
  const now = clock.now();
  const [rawForms, states] = await Promise.all([
    EmployeeForm.find({}).sort({ order: 1, name: 1 }).lean(),
    EmployeeFormState.find({ employee: employeeId }).lean(),
  ]);
  const forms = await withSurveyState(rawForms);
  const byKey = new Map(states.map((s) => [s.formKey, s]));
  // Switched-off forms are hidden unless this employee has submitted them (history).
  return forms
    .map((f) => ({ ...publicForm(f), ...formStatus(f, byKey.get(f.key), now) }))
    .filter((f) => f.status !== "inactive" || f.submissionCount > 0);
}

export async function historyForEmployee(employeeId, limit = 50) {
  const rows = await EmployeeSubmission.find({ employee: employeeId }).sort({ submittedAt: -1 }).limit(limit).lean();
  return rows.map((r) => ({ id: String(r._id), formKey: r.formKey, formName: r.formName, submittedAt: r.submittedAt }));
}

export async function loadForm(key) {
  if (typeof key !== "string" || !/^[a-z0-9][a-z0-9-]{1,48}$/.test(key)) return null;
  const form = await EmployeeForm.findOne({ key }).lean();
  return form ? (await withSurveyState([form]))[0] : null;
}

// The survey an employee lands on at /survey: the first open form (by order).
export async function defaultFormKey() {
  const forms = await withSurveyState(await EmployeeForm.find({}).sort({ order: 1, name: 1 }).lean());
  return (forms.find((f) => f.active && f.surveyActive) || forms[0])?.key || null;
}

export async function formDefinition(form) {
  const [survey, questions] = await Promise.all([Survey.findOne({ type: form.questionSet }).lean(), activeQuestions(form.questionSet)]);
  return { survey, questions };
}

export async function formForEmployee(form, employeeId) {
  const state = await EmployeeFormState.findOne({ employee: employeeId, formKey: form.key }).lean();
  const status = formStatus(form, state);
  if (status.status === "inactive") return null;
  const { survey, questions } = await formDefinition(form);
  return {
    form: { ...publicForm(form), ...status },
    privacyNotice: survey?.privacyNotice || "",
    sensitiveConcernsNotice: survey?.sensitiveConcernsNotice || "",
    thankYouMessage: survey?.thankYouMessage || "",
    // Questions only while the form can be submitted.
    questions: status.status === "available" && survey ? questions.map((q) => publicQuestion(q, survey)) : [],
  };
}

// ---------------------------------------------------------------- submitting

const notEligible = (form, status) => {
  const messages = {
    cooldown: `You've already submitted the ${form.name}. You can submit it again from ${status.nextEligibleDate}.`,
    completed: `You've already completed the ${form.name}.`,
    not_open: "This form isn't open yet.",
    closed: "This form has closed.",
    inactive: "This form isn't available right now.",
  };
  return new HttpError(409, messages[status.status] || "This form can't be submitted right now.", {
    code: status.status === "cooldown" ? "COOLDOWN_ACTIVE" : `FORM_${String(status.status).toUpperCase()}`,
    nextEligibleAt: status.nextEligibleAt,
    nextEligibleDate: status.nextEligibleDate,
  });
};

// Atomically marks (employee, form) as submitted now, if allowed. Returns the claim, or
// null when another submission already holds the current cycle.
async function claim(employeeId, form, now) {
  const claimId = crypto.randomBytes(12).toString("hex");
  const eligible = form.recurrence === "once" ? { lastSubmittedAt: null } : { $or: [{ lastSubmittedAt: null }, { lastSubmittedAt: { $lt: cooldownCutoff(form, now) } }] };
  try {
    const previous = await EmployeeFormState.findOneAndUpdate(
      { employee: employeeId, formKey: form.key, ...eligible },
      { $set: { lastSubmittedAt: now, claimId }, $inc: { submissionCount: 1 } },
      { upsert: true, new: false }
    ).lean();
    return { claimId, previousLastSubmittedAt: previous?.lastSubmittedAt ?? null };
  } catch (err) {
    // The state document exists and isn't eligible: the upsert's insert hits the unique index.
    if (err?.code === 11000) return null;
    throw err;
  }
}

async function release(employeeId, form, c) {
  await EmployeeFormState.updateOne(
    { employee: employeeId, formKey: form.key, claimId: c.claimId },
    { $set: { lastSubmittedAt: c.previousLastSubmittedAt, claimId: null }, $inc: { submissionCount: -1 } }
  );
}

export async function submitForm({ employee, form, answers: rawAnswers, comment }) {
  const now = clock.now();
  const current = formStatus(form, await EmployeeFormState.findOne({ employee: employee._id, formKey: form.key }).lean(), now);
  if (current.status !== "available") throw notEligible(form, current);

  const { survey, questions } = await formDefinition(form);
  if (!survey) throw new HttpError(503, "This form isn't set up yet.");
  const { answers, errors } = validateAnswers(questions, rawAnswers);
  if (Object.keys(errors).length) throw new HttpError(400, "Please answer the required questions.", { answers: errors });

  const c = await claim(employee._id, form, now);
  if (!c) {
    const state = await EmployeeFormState.findOne({ employee: employee._id, formKey: form.key }).lean();
    throw notEligible(form, formStatus(form, state, now));
  }

  try {
    const email = decrypt((await EmployeeAccount.findById(employee._id).select("+emailEnc").lean()).emailEnc);
    const response = await createResponse({
      surveyType: form.questionSet,
      answers,
      comment,
      name: employee.name,
      email,
      source: "employee_portal",
      employeeAccount: employee._id,
    });
    await Response.updateOne({ _id: response._id }, { $set: { submittedAt: now } });
    const submission = await EmployeeSubmission.create({
      employee: employee._id,
      formKey: form.key,
      formName: form.name,
      response: response._id,
      submittedAt: now,
    });
    await EmployeeFormState.updateOne({ employee: employee._id, formKey: form.key, claimId: c.claimId }, { $set: { claimId: null } });
    await completeEmployeeInvitations({ surveyType: form.questionSet, email, response: response._id, at: now });
    const after = formStatus(form, { lastSubmittedAt: now, submissionCount: 1 }, now);
    return { submission, response, status: after, thankYouMessage: survey.thankYouMessage || "" };
  } catch (err) {
    await release(employee._id, form, c).catch(() => {});
    throw err;
  }
}

// Invitation emails to employees link to the portal (no personal token), so a portal
// submission completes that employee's open invitations for the same survey, keeping
// campaign figures right. Matched on the verified email's keyed hash.
async function completeEmployeeInvitations({ surveyType, email, response, at }) {
  try {
    const recipient = await Recipient.findOne({ audience: surveyType, emailHash: emailIndex(email) }).select("_id").lean();
    if (!recipient) return;
    await Invitation.updateMany(
      { recipient: recipient._id, surveyType, completedAt: null, status: { $ne: "cancelled" } },
      { $set: { completedAt: at, response } }
    );
    await Recipient.updateOne({ _id: recipient._id }, { $set: { lastCompletedAt: at } });
  } catch (err) {
    console.error("[survey] could not update employee invitations:", err.message);
  }
}
