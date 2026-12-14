// Dove Health Employee & Client Feedback Survey Portal — API module.
// Mounted by the main Express app at /api/survey.

import express from "express";
import { adminEmailReadiness, config, validateConfig } from "./config.js";
import { errorHandler } from "./lib/http.js";
import { originGuard, requireAdmin, requirePasswordCurrent, requirePermission, requireTwoFactorSetup } from "./middleware/auth.js";
import { requireNetlifyProxy } from "./middleware/proxy.js";
import { checkSuperAdmin } from "./services/adminAccounts.js";
import { adminLimiter } from "./middleware/rateLimits.js";
import publicRoutes from "./routes/public.js";
import authRoutes from "./routes/auth.js";
import webhookRoutes from "./routes/webhooks.js";
import insightRoutes from "./routes/admin/insights.js";
import questionRoutes from "./routes/admin/questions.js";
import recipientRoutes from "./routes/admin/recipients.js";
import campaignRoutes from "./routes/admin/campaigns.js";
import userRoutes from "./routes/admin/users.js";
import managementRoutes from "./routes/admin/management.js";
import appointmentRoutes from "./routes/admin/appointments.js";
import employeePortalRoutes from "./routes/admin/employeePortal.js";
import accountRoutes from "./routes/admin/accounts.js";
import employeeRoutes from "./routes/employee.js";
import { employeeOriginGuard } from "./middleware/employeeAuth.js";
import { ensureEmployeeForms } from "./services/employeeForms.js";
import { ensureSurveyDefaults } from "./services/defaults.js";
import { startScheduler, stopScheduler } from "./services/scheduler.js";
import { SchedulerStatus } from "./models/index.js";

const configProblems = validateConfig();
export const surveyConfigured = configProblems.length === 0;

// isAllowedOrigin: the main app's CORS allow-list, reused to reject state-changing
// requests sent by browsers on other origins.
export function createSurveyRouter({ isAllowedOrigin = () => false } = {}) {
  const router = express.Router();

  if (!surveyConfigured) {
    console.warn(`[survey] portal API disabled until configured:\n  - ${configProblems.join("\n  - ")}`);
    router.use((req, res) =>
      res.status(503).json({ ok: false, message: "The feedback portal is not configured on this server yet." })
    );
    return router;
  }

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  router.use("/webhooks", express.raw({ type: "*/*", limit: "256kb" }), webhookRoutes);
  router.use("/public", express.json({ limit: "64kb" }), publicRoutes);
  router.use("/auth", requireNetlifyProxy, originGuard(isAllowedOrigin), express.json({ limit: "8kb" }), authRoutes);
  // Employee portal (employee.dovehealthservices.com, Google sign-in): its own sessions,
  // CSRF and origin rule; through the signed proxy only, like sign-in and the dashboard.
  router.use("/employee", requireNetlifyProxy, employeeOriginGuard, express.json({ limit: "64kb" }), employeeRoutes);

  const admin = express.Router();
  admin.use(requireNetlifyProxy, adminLimiter, originGuard(isAllowedOrigin), express.json({ limit: "2mb" }), requireAdmin, requirePasswordCurrent, requireTwoFactorSetup);
  admin.get("/system", requirePermission("system:read"), async (req, res, next) => {
    try {
      const sources = await SchedulerStatus.find({}).lean();
      const last = sources.reduce((a, s) => (!a || (s.lastSuccessAt && s.lastSuccessAt > a) ? s.lastSuccessAt : a), null);
      res.json({
      ok: true,
      emailTransport: config.emailTransport,
      schedulerEnabled: config.schedulerEnabled,
      publicUrl: config.publicUrl,
      defaultIntervalDays: config.defaultIntervalDays,
      invitationTtlDays: config.invitationTtlDays,
      responseRetentionDays: config.responseRetentionDays,
      webhookConfigured: !!config.resendWebhookSecret,
        scheduler: {
          lastSuccessAt: last,
          // No successful tick from any source for 30 minutes (or ever).
          stale: !last || Date.now() - new Date(last).getTime() > 30 * 60_000,
          sources: sources.map((s) => ({ source: s._id, lastTickAt: s.lastTickAt, lastSuccessAt: s.lastSuccessAt, lastError: s.lastError, lastErrorAt: s.lastErrorAt, ticks: s.ticks, sent: s.sent })),
        },
      });
    } catch (err) {
      next(err);
    }
  });
  admin.use(insightRoutes, questionRoutes, recipientRoutes, campaignRoutes, userRoutes, managementRoutes, appointmentRoutes, employeePortalRoutes, accountRoutes);
  router.use("/admin", admin);

  router.use((req, res) => res.status(404).json({ ok: false, message: "Not found." }));
  router.use(errorHandler);
  return router;
}

// Call after MongoDB is connected.
export async function initSurvey({ scheduler = config.schedulerEnabled, source = "in-process" } = {}) {
  if (!surveyConfigured) return;
  // Creates nothing: the Super Admin is made once with `npm run seed:super-admin`. Warns if it
  // is missing and switches off a Super Admin password that is the website tool's ADMIN_PASS.
  await checkSuperAdmin();
  const email = adminEmailReadiness();
  if (!email.ready) console.warn(`[admin] Admin Panel emails can't be delivered yet:\n  - ${email.problems.join("\n  - ")}`);
  await ensureSurveyDefaults();
  await ensureEmployeeForms();
  if (scheduler) startScheduler({ source });
}

export { stopScheduler };
