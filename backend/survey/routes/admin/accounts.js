// Super Admin → Admin & Manager Management.
//
// Super Admin only (admin_users:manage), on top of the admin router's session, CSRF, origin
// and proxy checks. Every change also needs the Super Admin's password for that action
// (step-up) and is audit-logged. Accounts are made only from verified employees (their company
// Google sign-in), never from an arbitrary address. Super Admin accounts and your own account
// can't be changed here, so the last Super Admin can never be removed or disabled.

import express from "express";
import { adminEmailReadiness } from "../../config.js";
import mongoose from "mongoose";
import { z } from "zod";
import { AdminUser, EmployeeAccount } from "../../models/index.js";
import { ASSIGNABLE_ROLES, AUTH_VERSION } from "../../models/AdminUser.js";
import { ah, conflict, forbidden, notFound, parse } from "../../lib/http.js";
import { decrypt } from "../../lib/crypto.js";
import { requirePermission, requireRecentAuth } from "../../middleware/auth.js";
import { employeeIdentity, provisionFromEmployee, revokeSessions, sendTemporaryPassword, statusFields } from "../../services/adminAccounts.js";
import { emailProviderProblem } from "../../services/mailer.js";
import { audit } from "../../services/audit.js";

const router = express.Router();
const manage = requirePermission("admin_users:manage");
const PAGE = 25;
const MAX_EMPLOYEES = 5000;

// Settings that are missing or malformed, plus a key Resend has actually rejected.
function emailDelivery() {
  const readiness = adminEmailReadiness();
  const rejected = emailProviderProblem();
  return rejected ? { ...readiness, ready: false, problems: [...readiness.problems, rejected] } : readiness;
}

const objectId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw notFound("Account not found.");
  return new mongoose.Types.ObjectId(String(id));
};

function accountJSON(a, req, now = new Date()) {
  const temp = !!a.mustChangePassword;
  return {
    id: String(a._id),
    name: a.name,
    email: a.email,
    role: a.role,
    status: a.status,
    employeeId: a.employee ? String(a.employee) : null,
    mustChangePassword: temp,
    tempPasswordExpiresAt: temp ? a.tempPasswordExpiresAt : null,
    tempPasswordExpired: temp && !(a.tempPasswordExpiresAt && new Date(a.tempPasswordExpiresAt) > now),
    invitation: {
      status: a.invitation?.status || "none",
      kind: a.invitation?.kind || "",
      sentAt: a.invitation?.sentAt || null,
      lastAttemptAt: a.invitation?.lastAttemptAt || null,
      error: a.invitation?.status === "failed" ? a.invitation?.lastError || "" : "",
    },
    twoFactorEnabled: !!a.totpEnabled,
    lastLoginAt: a.lastLoginAt || null,
    activatedAt: a.activatedAt || null,
    createdAt: a.createdAt || null,
    isSelf: String(a._id) === String(req.admin._id),
    // Super Admin accounts are never changed through this API.
    locked: a.role === "super_admin" || String(a._id) === String(req.admin._id),
  };
}

// An Admin / Manager account that may be changed by this Super Admin.
async function changeableAccount(id, req) {
  const account = await AdminUser.findOne({ _id: objectId(id), authVersion: AUTH_VERSION });
  if (!account) throw notFound("Account not found.");
  if (String(account._id) === String(req.admin._id)) throw forbidden("You can't change your own account here.");
  if (account.role === "super_admin") throw forbidden("Super Admin accounts can't be changed here.");
  return account;
}

router.get(
  "/accounts",
  manage,
  ah(async (req, res) => {
    const accounts = await AdminUser.find({ authVersion: AUTH_VERSION }).sort({ role: 1, name: 1 }).lean();
    const order = { super_admin: 0, admin: 1, manager: 2 };
    accounts.sort((a, b) => (order[a.role] ?? 9) - (order[b.role] ?? 9) || a.name.localeCompare(b.name));
    res.set("Cache-Control", "no-store");
    // Whether invitations / temporary passwords / reset links can be emailed (problems name
    // settings only, never values), so the Super Admin sees why an email would fail.
    res.json({ ok: true, roles: ASSIGNABLE_ROLES, emailDelivery: emailDelivery(), items: accounts.map((a) => accountJSON(a, req)) });
  })
);

// Employees (verified company accounts from the employee portal) with their admin role, if any.
// Searchable by name and company email. Company emails are shown in full here: they are the
// login identifiers this page assigns.
router.get(
  "/accounts/employees",
  manage,
  ah(async (req, res) => {
    const p = parse(z.object({ q: z.string().trim().max(120).optional().default(""), page: z.coerce.number().int().min(1).max(1000).default(1) }), req.query);
    const docs = await EmployeeAccount.find({}).select("+emailEnc name profile active lastLoginAt").limit(MAX_EMPLOYEES).lean();
    const q = p.q.toLowerCase();
    const rows = [];
    for (const d of docs) {
      let email = "";
      try {
        email = decrypt(d.emailEnc);
      } catch {
        continue;
      }
      const profileName = [d.profile?.firstName, d.profile?.lastName].filter(Boolean).join(" ").trim();
      const name = profileName || d.name;
      if (q && !name.toLowerCase().includes(q) && !d.name.toLowerCase().includes(q) && !email.toLowerCase().includes(q)) continue;
      rows.push({ id: String(d._id), name, email, designation: d.profile?.designation || "", portalActive: d.active, lastLoginAt: d.lastLoginAt || null });
    }
    rows.sort((a, b) => a.name.localeCompare(b.name));
    const total = rows.length;
    const pageRows = rows.slice((p.page - 1) * PAGE, p.page * PAGE);
    const accounts = await AdminUser.find({
      authVersion: AUTH_VERSION,
      $or: [{ employee: { $in: pageRows.map((r) => new mongoose.Types.ObjectId(r.id)) } }, { email: { $in: pageRows.map((r) => r.email) } }],
    }).lean();
    const byEmployee = new Map(accounts.filter((a) => a.employee).map((a) => [String(a.employee), a]));
    const byEmail = new Map(accounts.map((a) => [a.email, a]));
    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      total,
      page: p.page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
      items: pageRows.map((r) => {
        const a = byEmployee.get(r.id) || byEmail.get(r.email);
        return { ...r, account: a ? accountJSON(a, req) : null };
      }),
    });
  })
);

// Promote an employee to Admin or Manager: creates the account and emails a temporary password.
router.post(
  "/accounts",
  manage,
  requireRecentAuth,
  ah(async (req, res) => {
    const { employeeId, role } = parse(z.object({ employeeId: z.string().regex(/^[a-f0-9]{24}$/, "Choose an employee."), role: z.enum(ASSIGNABLE_ROLES) }).strict(), req.body || {});
    const { account, invitation } = await provisionFromEmployee({ employeeId, role, req });
    res.status(201).json({ ok: true, account: accountJSON(account, req), invitation });
  })
);

// Admin ⇄ Manager. Ends the account's sessions so the new permissions apply at once.
router.patch(
  "/accounts/:id/role",
  manage,
  requireRecentAuth,
  ah(async (req, res) => {
    const { role } = parse(z.object({ role: z.enum(ASSIGNABLE_ROLES) }).strict(), req.body || {});
    const account = await changeableAccount(req.params.id, req);
    if (account.role !== role) {
      const from = account.role;
      await AdminUser.updateOne({ _id: account._id }, { $set: { role, roleChangedAt: new Date(), roleChangedBy: req.admin._id } });
      await revokeSessions(account._id);
      await audit(req, "admin_user.role_changed", { targetType: "admin_user", targetId: account._id, details: { email: account.email, from, to: role } });
    }
    res.json({ ok: true, account: accountJSON(await AdminUser.findById(account._id).lean(), req) });
  })
);

router.post(
  "/accounts/:id/disable",
  manage,
  requireRecentAuth,
  ah(async (req, res) => {
    const account = await changeableAccount(req.params.id, req);
    if (account.status === "disabled") throw conflict("This account is already disabled.");
    await AdminUser.updateOne({ _id: account._id }, { $set: { ...statusFields("disabled"), disabledAt: new Date() } });
    await revokeSessions(account._id);
    await audit(req, "admin_user.disabled", { targetType: "admin_user", targetId: account._id, details: { email: account.email, role: account.role } });
    res.json({ ok: true, account: accountJSON(await AdminUser.findById(account._id).lean(), req) });
  })
);

// Back to active (or pending, if the first password change was never done). An expired
// temporary password stays expired: send a new one.
router.post(
  "/accounts/:id/enable",
  manage,
  requireRecentAuth,
  ah(async (req, res) => {
    const account = await changeableAccount(req.params.id, req);
    if (account.status !== "disabled") throw conflict("This account isn't disabled.");
    if (account.employee) await employeeIdentity(account.employee);
    const status = account.activatedAt ? "active" : "pending";
    await AdminUser.updateOne({ _id: account._id }, { $set: { ...statusFields(status), disabledAt: null, failedLoginCount: 0, lockedUntil: null } });
    await audit(req, "admin_user.enabled", { targetType: "admin_user", targetId: account._id, details: { email: account.email, role: account.role, status } });
    res.json({ ok: true, account: accountJSON(await AdminUser.findById(account._id).lean(), req) });
  })
);

// Retry a failed invitation, replace an expired temporary password, or reset the password of an
// active account: a new temporary password (valid 24 hours) is emailed; the old one stops working.
router.post(
  "/accounts/:id/temporary-password",
  manage,
  requireRecentAuth,
  ah(async (req, res) => {
    const account = await changeableAccount(req.params.id, req);
    if (account.status === "disabled") throw conflict("This account is disabled. Reactivate it first.");
    if (account.employee) await employeeIdentity(account.employee);
    const invitation = await sendTemporaryPassword(account, { kind: account.activatedAt ? "reset" : "invite", req });
    res.json({ ok: true, invitation, account: accountJSON(await AdminUser.findById(account._id).lean(), req) });
  })
);

export default router;
