// Super Admin: the employee portal (Dashboard → Employee portal; staff use employee.dovehealthservices.com).
//
// Forms (switch on/off, wording, schedule, submission rule), verified employees,
// their submissions and when each is next eligible. Lists show masked addresses;
// revealing one needs the password confirmed and is audited, as is opening a
// submission's answers and every change.

import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { config, employeePortalOrigin, employeePortalProblems } from "../../config.js";
import { AdminUser, EmployeeAccount, EmployeeForm, EmployeeFormState, EmployeeSession, EmployeeSubmission, FORM_RECURRENCE, Response } from "../../models/index.js";
import { ah, badRequest, escapeRegex, forbidden, notFound, parse } from "../../lib/http.js";
import { can } from "../../lib/permissions.js";
import { AUTH_VERSION } from "../../models/AdminUser.js";
import { decrypt } from "../../lib/crypto.js";
import { redirectUri } from "../../lib/googleOidc.js";
import { requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import { audit } from "../../services/audit.js";
import { revokeSessions } from "../../services/adminAccounts.js";
import { clock, formStatus, withSurveyState } from "../../services/employeeForms.js";

const router = express.Router();
const PAGE = 25;
const read = requirePermission("employee_portal:read");
const manage = requirePermission("employee_portal:manage");

const objectId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw notFound("Not found.");
  return new mongoose.Types.ObjectId(String(id));
};

router.get(
  "/employee-portal/overview",
  read,
  ah(async (req, res) => {
    const since = new Date(Date.now() - 15 * 86_400_000);
    const [employees, activeEmployees, submissions, recent] = await Promise.all([
      EmployeeAccount.countDocuments({}),
      EmployeeAccount.countDocuments({ active: true }),
      EmployeeSubmission.countDocuments({}),
      EmployeeSubmission.countDocuments({ submittedAt: { $gte: since } }),
    ]);
    const problems = employeePortalProblems();
    res.json({
      ok: true,
      // Configuration status only: secret values are never returned.
      config: {
        enabled: problems.length === 0,
        problems,
        portalUrl: config.employee.portalUrl ? `${employeePortalOrigin()}/` : "",
        redirectUri: config.employee.portalUrl ? redirectUri() : "",
        allowedDomains: config.employee.allowedDomains,
        requireWorkspace: config.employee.requireWorkspace,
        timeZone: config.employee.timeZone,
        googleClientIdSet: !!config.employee.googleClientId,
        googleClientSecretSet: !!config.employee.googleClientSecret,
      },
      counts: { employees, activeEmployees, submissions, submissionsLast15Days: recent },
    });
  })
);

// ---------------------------------------------------------------- forms

router.get(
  "/employee-portal/forms",
  read,
  ah(async (req, res) => {
    const since = new Date(Date.now() - 15 * 86_400_000);
    const forms = await withSurveyState(await EmployeeForm.find({}).sort({ order: 1, name: 1 }).lean());
    const stats = await EmployeeSubmission.aggregate([
      { $lookup: { from: "survey_responses", localField: "response", foreignField: "_id", as: "r" } },
      { $unwind: { path: "$r", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$formKey",
          total: { $sum: 1 },
          recent: { $sum: { $cond: [{ $gte: ["$submittedAt", since] }, 1, 0] } },
          employees: { $addToSet: "$employee" },
          avgRating: { $avg: "$r.ratingAverage" },
          lastSubmittedAt: { $max: "$submittedAt" },
        },
      },
    ]);
    const byKey = new Map(stats.map((s) => [s._id, s]));
    res.json({
      ok: true,
      recurrences: FORM_RECURRENCE,
      forms: forms.map((f) => {
        const s = byKey.get(f.key);
        return {
          key: f.key,
          name: f.name,
          description: f.description,
          kind: f.kind,
          questionSet: f.questionSet,
          active: f.active,
          // The survey's own switch (Surveys page); the form is open only when both are on.
          surveyActive: f.surveyActive,
          recurrence: f.recurrence,
          cooldownDays: f.cooldownDays,
          opensAt: f.opensAt,
          closesAt: f.closesAt,
          eligibility: f.eligibility,
          updatedAt: f.updatedAt,
          stats: {
            submissions: s?.total || 0,
            last15Days: s?.recent || 0,
            employees: s?.employees?.length || 0,
            averageRating: s?.avgRating != null ? Math.round(s.avgRating * 100) / 100 : null,
            lastSubmittedAt: s?.lastSubmittedAt || null,
          },
        };
      }),
    });
  })
);

const dateOrNull = z.union([z.null(), z.string().datetime({ offset: true }).transform((v) => new Date(v))]);
const formPatch = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    active: z.boolean().optional(),
    recurrence: z.enum(FORM_RECURRENCE).optional(),
    cooldownDays: z.number().int().min(1).max(365).optional(),
    opensAt: dateOrNull.optional(),
    closesAt: dateOrNull.optional(),
  })
  .strict();

router.patch(
  "/employee-portal/forms/:key",
  manage,
  ah(async (req, res) => {
    const patch = parse(formPatch, req.body || {});
    const form = await EmployeeForm.findOne({ key: String(req.params.key) });
    if (!form) throw notFound("Form not found.");
    const opensAt = patch.opensAt !== undefined ? patch.opensAt : form.opensAt;
    const closesAt = patch.closesAt !== undefined ? patch.closesAt : form.closesAt;
    if (opensAt && closesAt && closesAt <= opensAt) throw badRequest("The closing date must be after the opening date.", { closesAt: "Must be after the opening date." });

    const changes = {};
    for (const [k, v] of Object.entries(patch)) {
      const before = form[k] instanceof Date ? form[k].toISOString() : form[k] ?? null;
      const after = v instanceof Date ? v.toISOString() : v;
      if (before !== after) changes[k] = { from: before, to: after };
      form[k] = v;
    }
    form.updatedBy = req.admin._id;
    await form.save();
    if (Object.keys(changes).length) {
      await audit(req, "employee_form.updated", { targetType: "employee_form", targetId: form.key, details: changes });
    }
    res.json({ ok: true, form: { key: form.key, active: form.active, name: form.name } });
  })
);

// ---------------------------------------------------------------- employees

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

async function eligibilityFor(employeeIds) {
  const [rawForms, states] = await Promise.all([EmployeeForm.find({}).lean(), EmployeeFormState.find({ employee: { $in: employeeIds } }).lean()]);
  const forms = await withSurveyState(rawForms);
  const now = clock.now();
  const out = new Map();
  for (const s of states) {
    const form = forms.find((f) => f.key === s.formKey);
    if (!form) continue;
    const st = formStatus(form, s, now);
    const list = out.get(String(s.employee)) || [];
    list.push({ formKey: form.key, formName: form.name, status: st.status, lastSubmittedAt: st.lastSubmittedAt, nextEligibleAt: st.nextEligibleAt, nextEligibleDate: st.nextEligibleDate, submissionCount: st.submissionCount });
    out.set(String(s.employee), list);
  }
  return out;
}

router.get(
  "/employee-portal/employees",
  read,
  ah(async (req, res) => {
    const p = parse(listSchema, req.query);
    const filter = p.q ? { name: { $regex: escapeRegex(p.q), $options: "i" } } : {};
    const [total, docs] = await Promise.all([
      EmployeeAccount.countDocuments(filter),
      EmployeeAccount.find(filter).sort({ lastLoginAt: -1 }).skip((p.page - 1) * PAGE).limit(PAGE).lean(),
    ]);
    const elig = await eligibilityFor(docs.map((d) => d._id));
    res.json({
      ok: true,
      total,
      page: p.page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
      items: docs.map((d) => ({
        id: String(d._id),
        name: d.name,
        email: d.emailMasked,
        domain: d.domain,
        active: d.active,
        firstLoginAt: d.firstLoginAt,
        lastLoginAt: d.lastLoginAt,
        forms: elig.get(String(d._id)) || [],
      })),
    });
  })
);

router.post(
  "/employee-portal/employees/:id/reveal-email",
  requirePermission("employee_portal:read", "contacts:reveal"),
  requireRecentAuth,
  ah(async (req, res) => {
    const reason = z.string().trim().min(3, "Please give a short reason.").max(200).parse(req.body?.reason ?? "");
    const doc = await EmployeeAccount.findById(objectId(req.params.id)).select("+emailEnc").lean();
    if (!doc) throw notFound("Employee not found.");
    await audit(req, "employee.email_revealed", { targetType: "employee", targetId: doc._id, details: { reason } });
    res.set("Cache-Control", "no-store");
    res.json({ ok: true, email: decrypt(doc.emailEnc) });
  })
);

router.patch(
  "/employee-portal/employees/:id",
  manage,
  ah(async (req, res) => {
    const { active } = parse(z.object({ active: z.boolean() }).strict(), req.body || {});
    const doc = await EmployeeAccount.findById(objectId(req.params.id));
    if (!doc) throw notFound("Employee not found.");
    // Switching an employee off also ends their Admin Panel account (if they have one), so for
    // them it is an account change: Super Admin only (Admins can't disable admin accounts).
    if (!active && !can(req.admin, "admin_users:manage") && (await AdminUser.exists({ employee: doc._id, authVersion: AUTH_VERSION, status: { $ne: "disabled" } }))) {
      throw forbidden("This employee has an Admin Panel account. Only a Super Admin can switch them off.");
    }
    if (doc.active !== active) {
      doc.active = active;
      await doc.save();
      // Switching an account off ends its sessions straight away.
      // That includes Admin Panel sessions of a linked admin account, so restoring the employee
      // later never brings an old admin session back: they sign in again.
      if (!active) {
        await EmployeeSession.updateMany({ employee: doc._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
        const linked = await AdminUser.findOne({ employee: doc._id }).select("_id").lean();
        if (linked) await revokeSessions(linked._id);
      }
      await audit(req, active ? "employee.enabled" : "employee.disabled", { targetType: "employee", targetId: doc._id });
    }
    res.json({ ok: true, active: doc.active });
  })
);

// ---------------------------------------------------------------- submissions

const submissionsSchema = z.object({
  form: z.string().regex(/^[a-z0-9][a-z0-9-]{1,48}$/).optional(),
  employee: z.string().regex(/^[a-f0-9]{24}$/).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

router.get(
  "/employee-portal/submissions",
  read,
  ah(async (req, res) => {
    const p = parse(submissionsSchema, req.query);
    const filter = {};
    if (p.form) filter.formKey = p.form;
    if (p.employee) filter.employee = new mongoose.Types.ObjectId(p.employee);
    const [total, docs] = await Promise.all([
      EmployeeSubmission.countDocuments(filter),
      EmployeeSubmission.find(filter).sort({ submittedAt: -1 }).skip((p.page - 1) * PAGE).limit(PAGE).lean(),
    ]);
    const employeeIds = [...new Set(docs.map((d) => String(d.employee)))];
    const [employees, responses, elig] = await Promise.all([
      EmployeeAccount.find({ _id: { $in: employeeIds } }).lean(),
      Response.find({ _id: { $in: docs.map((d) => d.response) } }).select("ratingAverage").lean(),
      eligibilityFor(employeeIds),
    ]);
    const emp = new Map(employees.map((e) => [String(e._id), e]));
    const resp = new Map(responses.map((r) => [String(r._id), r]));
    res.json({
      ok: true,
      total,
      page: p.page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
      items: docs.map((d) => {
        const e = emp.get(String(d.employee));
        const next = (elig.get(String(d.employee)) || []).find((f) => f.formKey === d.formKey);
        return {
          id: String(d._id),
          formKey: d.formKey,
          formName: d.formName,
          submittedAt: d.submittedAt,
          employee: e ? { id: String(e._id), name: e.name, email: e.emailMasked, active: e.active } : null,
          ratingAverage: resp.get(String(d.response))?.ratingAverage ?? null,
          responseAvailable: resp.has(String(d.response)),
          employeeNextEligibleAt: next?.nextEligibleAt || null,
          employeeNextEligibleDate: next?.nextEligibleDate || null,
          employeeStatus: next?.status || null,
        };
      }),
    });
  })
);

router.get(
  "/employee-portal/submissions/:id",
  requirePermission("employee_portal:read", "responses:read"),
  ah(async (req, res) => {
    const sub = await EmployeeSubmission.findById(objectId(req.params.id)).lean();
    if (!sub) throw notFound("Submission not found.");
    const [employee, response] = await Promise.all([EmployeeAccount.findById(sub.employee).select("+emailEnc").lean(), Response.findById(sub.response).lean()]);
    await audit(req, "employee_submission.viewed", { targetType: "employee_submission", targetId: sub._id, details: { form: sub.formKey } });
    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      submission: {
        id: String(sub._id),
        formKey: sub.formKey,
        formName: sub.formName,
        submittedAt: sub.submittedAt,
        // The verified company email, in full: opening a submission is recorded in the
        // audit log (above). Lists elsewhere keep showing the masked address.
        employee: employee ? { id: String(employee._id), name: employee.name, email: decrypt(employee.emailEnc), emailMasked: employee.emailMasked, active: employee.active } : null,
        response: response
          ? {
              id: String(response._id),
              ratingAverage: response.ratingAverage,
              comment: response.comment,
              answers: response.answers.map((a) => ({ category: a.category, prompt: a.prompt, type: a.type, value: a.value, labels: a.labels || null })),
            }
          : null,
      },
    });
  })
);

export default router;
