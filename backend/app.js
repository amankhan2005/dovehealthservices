// app.js — builds the Express application (imported by server.js and tests).

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";

// Routes
import contactRoutes from "./routes/contact.routes.js";
import careerRoutes from "./routes/career.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import mapRoutes from "./routes/map.routes.js";
import heroRoutes from "./routes/hero.routes.js";
import requestRoutes from "./routes/request.routes.js";
import enquiryRoutes from "./routes/enquiry.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";

// Employee & Client Feedback Survey Portal (served by the main website at /survey and /admin)
import { createSurveyRouter } from "./survey/index.js";
import { netlifyProxyContext } from "./survey/middleware/proxy.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The origin of SURVEY_PUBLIC_URL (e.g. https://dovehealthservices.com/survey → https://dovehealthservices.com).
function originOf(url) {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

const list = (value) =>
  String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export function redactUrl(url) {
  return String(url).replace(/(\/api\/survey\/public\/invitations\/)[^/?#]+/, "$1[redacted]");
}

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  // Requests forwarded by Netlify's signed proxy (/api/survey/* on the website's domain):
  // verify the signature and use the visitor's real IP. Unsigned requests are unaffected.
  app.use(netlifyProxyContext);

  /* ================= CORS (FIRST) ================= */

  const allowedOrigins = [
    "https://dovehealthservices.com",
    "https://www.dovehealthservices.com",
    "https://dovehealthservices.netlify.app",
    // The survey portal and admin dashboard run on the main website's domain.
    originOf(process.env.SURVEY_PUBLIC_URL),
    ...list(process.env.SURVEY_PORTAL_ORIGINS),
    ...list(process.env.CORS_EXTRA_ORIGINS),
  ].filter(Boolean);
  const isDev = process.env.NODE_ENV !== "production";
  // Local development servers are allowed only outside production.
  const isLocalDev = (origin) => isDev && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
  // Netlify deploys of THIS site only — deploy permalinks (<deploy id>--site), deploy previews
  // (deploy-preview-N--site) and branch deploys (<branch>--site). netlify.app is a public suffix
  // and site names are unique, so no other Netlify site can use these hosts.
  const netlifySite = String(process.env.NETLIFY_SITE_NAME || "dovehealthservices").replace(/[^a-z0-9-]/gi, "");
  const netlifyDeploy = new RegExp(`^https://[a-z0-9]+(?:-[a-z0-9]+)*--${netlifySite}\\.netlify\\.app$`);

  // Browser calls to the API (public website/survey endpoints): production origins, this
  // site's Netlify deploys, local development.
  const isAllowedOrigin = (origin) => allowedOrigins.includes(origin) || netlifyDeploy.test(origin) || isLocalDev(origin);
  // Super Admin sign-in and dashboard changes: production origins (and local development)
  // only — never a preview, whose code comes from a branch.
  const isAdminOrigin = (origin) => allowedOrigins.includes(origin) || isLocalDev(origin);
  const loggedBlocked = new Set();

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);

        if (isAllowedOrigin(origin)) {
          return callback(null, true);
        }

        // Logged once per origin (not on every request).
        if (!loggedBlocked.has(origin) && loggedBlocked.size < 200) {
          loggedBlocked.add(origin);
          console.log("❌ CORS BLOCKED:", String(origin).slice(0, 200));
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      exposedHeaders: ["Content-Disposition"],
    })
  );

  /* ================= SECURITY ================= */

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false,
    })
  );

  if (process.env.NODE_ENV !== "test") {
    // Personal survey invitation tokens must never reach access logs.
    morgan.token("url", (req) => redactUrl(req.originalUrl || req.url));
    app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
  }

  /* ================= RATE LIMIT ================= */

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: 100,
      // The survey API applies its own, endpoint-specific limits.
      skip: (req) => req.path.startsWith("/api/survey/"),
    })
  );

  /* ================= SURVEY PORTAL API ================= */
  // Mounted before the global 10kb body parser: it uses its own parsers and limits.

  app.use("/api/survey", createSurveyRouter({ isAllowedOrigin: isAdminOrigin }));

  /* ================= CSP REPORTS (main website, Report-Only) ================= */
  // Browsers post Content-Security-Policy violation reports here while the main
  // website's policy is in Report-Only mode. Logged in summary form only (no query
  // strings, no page content), size- and rate-limited.

  app.post(
    "/api/csp-report",
    rateLimit({ windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false }),
    express.json({ type: ["application/csp-report", "application/reports+json", "application/json"], limit: "16kb" }),
    (req, res) => {
      const reports = Array.isArray(req.body) ? req.body.map((r) => r?.body || {}) : [req.body?.["csp-report"] || {}];
      for (const r of reports.slice(0, 10)) {
        const clean = (v) => String(v || "").split("?")[0].slice(0, 200);
        console.warn(
          `[csp-report] directive=${clean(r["violated-directive"] || r.effectiveDirective || r["effective-directive"])}` +
            ` blocked=${clean(r["blocked-uri"] || r.blockedURL)} page=${clean(r["document-uri"] || r.documentURL)}` +
            ` source=${clean(r["source-file"] || r.sourceFile)}:${Number(r["line-number"] || r.lineNumber) || 0}`
        );
      }
      res.status(204).end();
    },
    // Oversized or malformed reports: answer briefly, never reach the global error handler.
    // eslint-disable-next-line no-unused-vars
    (err, req, res, next) => res.status(err.status || err.statusCode || 400).end()
  );

  /* ================= BODY ================= */

  app.use(express.json({ limit: "10kb" }));
  app.use(express.urlencoded({ extended: true }));

  /* ================= STATIC ================= */

  // Only the public image folders are served. Job-application résumés (stored in
  // uploads/ and uploads/resumes/) contain personal data and are never public.
  app.use("/uploads/hero", express.static(path.join(__dirname, "uploads", "hero")));
  app.use("/uploads/settings", express.static(path.join(__dirname, "uploads", "settings")));

  /* ================= ROUTES ================= */

  app.use("/api/contact", contactRoutes);
  app.use("/api/career", careerRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/map", mapRoutes);
  app.use("/api/hero", heroRoutes);
  app.use("/api/request", requestRoutes);
  app.use("/api/enquiry", enquiryRoutes);
  app.use("/api/appointment", appointmentRoutes);
  // The Employee page signs staff in with Google (/api/survey/employee); the former
  // shared-password endpoint (/api/employee/access) has been removed.

  /* ================= HEALTH ================= */

  app.get("/", (req, res) => {
    res.json({
      ok: true,
      service: "Zenithcare Backend API",
      env: process.env.NODE_ENV || "dev",
    });
  });

  /* ================= 404 ================= */

  app.use((req, res) => {
    res.status(404).json({
      ok: false,
      message: "Route not found",
    });
  });

  /* ================= ERROR ================= */

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error("SERVER ERROR:", err);

    res.status(500).json({
      ok: false,
      message: "Server error",
    });
  });

  return app;
}
