// Employee portal API (employee.dovehealthservices.com; mounted at /api/survey/employee
// and reached through that domain's signed Netlify proxy, so the session is a
// first-party cookie on the employee subdomain only). Google sign-in only; every other
// endpoint needs an employee session and shows the signed-in employee their OWN
// surveys and history only. Identity always comes from the server-side session.

import express from "express";
import { z } from "zod";
import { config, employeePortalProblems } from "../config.js";
import { EmployeeAccount } from "../models/index.js";
import multer from "multer";
import { ah, cleanText, HttpError, notFound, parse } from "../lib/http.js";
import {
  displayName,
  googleFirstName,
  loadOwnAccount,
  openOwnPhoto,
  photoUrl,
  PHOTO_MAX_BYTES,
  PHOTO_TYPES,
  profileSchema,
  profileView,
  removePhoto,
  savePhoto,
  updateProfile,
} from "../services/employeeProfiles.js";
import { decrypt, emailIndex, encrypt, safeEqual } from "../lib/crypto.js";
import { maskEmail } from "../lib/mask.js";
import { checkCompanyIdentity } from "../lib/employeeIdentity.js";
import { exchangeCode, newAuthRequest, OidcError } from "../lib/googleOidc.js";
import {
  clearEmployeeSessionCookie,
  currentEmployeeSession,
  employeeCsrfToken,
  employeeCsrfValid,
  requireEmployee,
  revokeEmployeeSessionFromRequest,
  setOAuthCookie,
  startEmployeeSession,
  takeOAuthCookie,
} from "../middleware/employeeAuth.js";
import { employeeAuthLimiter, publicReadLimiter, submitLimiter } from "../middleware/rateLimits.js";
import { audit } from "../services/audit.js";
import { defaultFormKey, formForEmployee, formsForEmployee, historyForEmployee, loadForm, submitForm } from "../services/employeeForms.js";
import { COMMENT_MAX } from "../services/responses.js";
import { EMPLOYEE_FORMS } from "../../config/employeeForms.js";

const router = express.Router();
const enabled = () => employeePortalProblems().length === 0;
// Absolute URLs on the configured portal only (never built from request data). The
// portal's home page (dashboard, or sign-in when signed out) is its root.
const portalUrl = (path = "/") => `${config.employee.portalUrl}${path}`;
// Sign-in problems go back to the portal's sign-in page, which shows the message.
const toLogin = (res, error) => res.redirect(303, portalUrl(`/?error=${encodeURIComponent(error)}`));

// Audit entries for employee actions name the employee by masked address only.
const asEmployee = (employee) => ({ _id: null, email: `employee:${employee.emailMasked}` });

router.get("/config", publicReadLimiter, (req, res) => {
  res.json({ ok: true, enabled: enabled(), workspaceRequired: config.employee.requireWorkspace });
});

// Sign-out always works and always clears the cookie, even when the session has already
// ended (expired, revoked, or the portal switched off), so the browser never keeps a
// stale session cookie. A live session needs its CSRF token to be ended.
router.post(
  "/auth/logout",
  ah(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const session = await currentEmployeeSession(req);
    if (session && !employeeCsrfValid(req, session)) {
      return res.status(403).json({ ok: false, code: "CSRF_REJECTED", message: "This request was blocked. Please reload the page and try again." });
    }
    await revokeEmployeeSessionFromRequest(req);
    clearEmployeeSessionCookie(res);
    if (session) {
      const employee = await EmployeeAccount.findById(session.employee).lean();
      if (employee) await audit(req, "employee.logout", { actor: asEmployee(employee), targetType: "employee", targetId: employee._id });
    }
    res.json({ ok: true, signedOut: true });
  })
);

// Every other endpoint is closed until the portal is configured.
router.use((req, res, next) => {
  if (enabled()) return next();
  if (req.path.startsWith("/auth/google/")) return res.redirect(303, "/?error=unavailable");
  return res.status(503).json({ ok: false, code: "EMPLOYEE_PORTAL_DISABLED", message: "The employee portal isn't available yet." });
});

// ---------------------------------------------------------------- Google sign-in

router.get("/auth/google/start", employeeAuthLimiter, (req, res) => {
  const request = newAuthRequest();
  setOAuthCookie(res, request);
  res.set("Cache-Control", "no-store");
  res.redirect(302, request.url);
});

const callbackSchema = z.object({
  code: z.string().min(1).max(2048).optional(),
  state: z.string().min(1).max(200).optional(),
  error: z.string().max(200).optional(),
});

router.get(
  "/auth/google/callback",
  employeeAuthLimiter,
  ah(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const q = callbackSchema.safeParse(req.query);
    const pending = takeOAuthCookie(req, res);
    if (!q.success) return toLogin(res, "google");
    if (q.data.error) return toLogin(res, q.data.error === "access_denied" ? "cancelled" : "google");
    if (!pending || !q.data.state || !q.data.code || !safeEqual(q.data.state, pending.state)) {
      await audit(req, "employee.login_failed", { details: { reason: "state_mismatch" } });
      return toLogin(res, "expired");
    }

    let claims;
    try {
      claims = await exchangeCode({ code: q.data.code, verifier: pending.verifier, nonce: pending.nonce });
    } catch (err) {
      const reason = err instanceof OidcError ? err.reason : "token_error";
      await audit(req, "employee.login_failed", { details: { reason } });
      return toLogin(res, "google");
    }

    const identity = checkCompanyIdentity(claims, config.employee);
    if (!identity.ok) {
      // The address itself is not recorded: personal accounts are outside the organisation.
      await audit(req, "employee.login_rejected", { details: { reason: identity.reason, domain: identity.domain || "" } });
      const error = { email_not_verified: "unverified", not_workspace_account: "workspace" }[identity.reason] || "domain";
      return toLogin(res, error);
    }

    const name = cleanText(claims.name || [claims.given_name, claims.family_name].filter(Boolean).join(" ") || identity.email.split("@")[0], 120);
    const now = new Date();
    const employee = await EmployeeAccount.findOneAndUpdate(
      { googleSub: claims.sub },
      {
        $set: {
          name,
          emailEnc: encrypt(identity.email),
          emailHash: emailIndex(identity.email),
          emailMasked: maskEmail(identity.email),
          domain: identity.domain,
          lastLoginAt: now,
          // Defaults for My Profile (the employee's own edits are stored separately).
          googleGivenName: cleanText(claims.given_name || "", 60),
          googleFamilyName: cleanText(claims.family_name || "", 60),
        },
        $setOnInsert: { googleSub: claims.sub, firstLoginAt: now, active: true },
      },
      { upsert: true, new: true }
    );
    if (!employee.active) {
      await audit(req, "employee.login_rejected", { actor: asEmployee(employee), targetType: "employee", targetId: employee._id, details: { reason: "account_disabled" } });
      return toLogin(res, "disabled");
    }

    // Session fixation: whatever session the browser presented is ended; a new session
    // id is issued only now, after Google has verified the person.
    await revokeEmployeeSessionFromRequest(req);
    await startEmployeeSession(employee, req, res);
    await audit(req, "employee.login", { actor: asEmployee(employee), targetType: "employee", targetId: employee._id });
    // signed_in=1 only asks the page to greet the employee once; it carries no identity.
    return res.redirect(303, portalUrl("/?signed_in=1"));
  })
);

// ---------------------------------------------------------------- session

router.get(
  "/me",
  requireEmployee,
  ah(async (req, res) => {
    const account = await EmployeeAccount.findById(req.employee._id).select("+emailEnc").lean();
    res.json({
      ok: true,
      // name: the verified Google name; displayName: My Profile's name when set.
      // givenName: Google's verified first name, for the one-time welcome after sign-in.
      employee: { name: account.name, givenName: googleFirstName(account), displayName: displayName(account), email: decrypt(account.emailEnc), photoUrl: photoUrl(account) },
      csrfToken: employeeCsrfToken(req.employeeSession),
      sessionExpiresAt: req.employeeSession.expiresAt,
    });
  })
);

// ---------------------------------------------------------------- My Profile
// Always the signed-in employee's OWN profile: there is no id in these URLs, and the
// account comes from the server-side session only.

const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PHOTO_MAX_BYTES, files: 1, fields: 0, parts: 1 },
}).single("photo");

function receivePhoto(req, res, next) {
  photoUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") return next(new HttpError(413, "Photos must be 2 MB or smaller.", { code: "PHOTO_TOO_LARGE" }));
    return next(new HttpError(400, "Upload one image in the \"photo\" field.", { code: "BAD_UPLOAD" }));
  });
}

router.get(
  "/profile",
  requireEmployee,
  ah(async (req, res) => {
    const account = await loadOwnAccount(req.employee._id);
    res.set("Cache-Control", "no-store");
    res.json({ ok: true, profile: profileView(account), limits: { photoMaxBytes: PHOTO_MAX_BYTES, photoTypes: PHOTO_TYPES } });
  })
);

router.put(
  "/profile",
  requireEmployee,
  ah(async (req, res) => {
    const data = parse(profileSchema, req.body || {});
    const account = await updateProfile(req.employee._id, data);
    await audit(req, "employee.profile_updated", { actor: asEmployee(req.employee), targetType: "employee", targetId: req.employee._id });
    res.json({ ok: true, profile: profileView(account) });
  })
);

router.post(
  "/profile/photo",
  submitLimiter,
  requireEmployee,
  receivePhoto,
  ah(async (req, res) => {
    const account = await savePhoto(req.employee._id, req.file);
    await audit(req, "employee.photo_updated", { actor: asEmployee(req.employee), targetType: "employee", targetId: req.employee._id });
    res.status(201).json({ ok: true, profile: profileView(account) });
  })
);

router.delete(
  "/profile/photo",
  requireEmployee,
  ah(async (req, res) => {
    const account = await removePhoto(req.employee._id);
    res.json({ ok: true, profile: profileView(account) });
  })
);

router.get(
  "/profile/photo",
  requireEmployee,
  ah(async (req, res) => {
    const photo = await openOwnPhoto(req.employee._id);
    if (!photo) throw notFound("No profile photo.");
    res.set({
      "Content-Type": photo.file.metadata.contentType,
      "Content-Length": String(photo.file.length),
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      // Never cached: on a shared computer the next person to sign in must not be shown
      // the previous employee's photo from the browser cache (same URL for everyone).
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    });
    photo.stream.on("error", () => res.destroy());
    photo.stream.pipe(res);
  })
);

// ---------------------------------------------------------------- forms

// Staff documents shown with QR codes on the Employee page (external links). Previously
// unlocked by the shared password; now only for a signed-in employee.
router.get(
  "/resources",
  requireEmployee,
  (req, res) => {
    res.json({ ok: true, forms: EMPLOYEE_FORMS });
  }
);

router.get(
  "/forms",
  requireEmployee,
  ah(async (req, res) => {
    const [forms, history, defaultForm] = await Promise.all([formsForEmployee(req.employee._id), historyForEmployee(req.employee._id), defaultFormKey()]);
    // defaultForm: the survey opened at the portal's /survey address.
    res.json({ ok: true, timeZone: config.employee.timeZone, forms, history, defaultForm });
  })
);

router.get(
  "/forms/:key",
  requireEmployee,
  ah(async (req, res) => {
    const form = await loadForm(req.params.key);
    const view = form && (await formForEmployee(form, req.employee._id));
    if (!view) throw notFound("This form isn't available.");
    res.json({ ok: true, timeZone: config.employee.timeZone, commentMaxLength: COMMENT_MAX, ...view });
  })
);

const submissionSchema = z.object({
  answers: z.record(z.string(), z.unknown()).default({}),
  comment: z.string().max(COMMENT_MAX, `Please keep comments under ${COMMENT_MAX} characters.`).optional().default(""),
  consent: z.literal(true, { error: "Please confirm you have read the privacy notice." }),
});

router.post(
  "/forms/:key/submissions",
  submitLimiter,
  requireEmployee,
  ah(async (req, res) => {
    const form = await loadForm(req.params.key);
    if (!form) throw notFound("This form isn't available.");
    const body = parse(submissionSchema, req.body || {});
    const result = await submitForm({ employee: req.employee, form, answers: body.answers, comment: body.comment });
    await audit(req, "employee_form.submitted", {
      actor: asEmployee(req.employee),
      targetType: "employee_submission",
      targetId: result.submission._id,
      details: { form: form.key },
    });
    res.status(201).json({ ok: true, id: String(result.submission._id), thankYouMessage: result.thankYouMessage, form: { key: form.key, name: form.name, ...result.status } });
  })
);

export default router;
