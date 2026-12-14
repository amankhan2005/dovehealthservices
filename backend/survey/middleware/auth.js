import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config, SESSION_COOKIE } from "../config.js";
import { AdminSession, AdminUser } from "../models/index.js";
import { can, permissionsFor } from "../lib/permissions.js";
import { accessProblem, sessionTag } from "../services/adminAccounts.js";

const TOUCH_EVERY_MS = 60_000;
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// ---------------------------------------------------------------- cookies
//
// The admin session lives only in an HttpOnly cookie. In production the dashboard
// calls the API through the website's own origin (Netlify proxies
// https://dovehealthservices.com/api/survey/* to Render), so it is a first-party cookie
// on dovehealthservices.com. Page scripts can't read it; SameSite=Strict keeps other
// sites from sending it; "__Host-" + no Domain keeps subdomains from setting or replacing it.

export function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function cookieAttributes(maxAgeSeconds) {
  return [
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    ...(config.cookieSecure ? ["Secure"] : []),
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ].join("; ");
}

export function setSessionCookie(res, token, expiresAt) {
  const maxAge = (new Date(expiresAt).getTime() - Date.now()) / 1000;
  res.append("Set-Cookie", `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieAttributes(maxAge)}`);
}

export function clearSessionCookie(res) {
  res.append("Set-Cookie", `${SESSION_COOKIE}=; ${cookieAttributes(0)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`);
}

// ---------------------------------------------------------------- CSRF
//
// Per-session token derived from the session id (nothing extra stored). The
// dashboard keeps it in memory and sends it as X-CSRF-Token on every state-changing
// request; a cross-site page can't read it, and can't send the header without
// passing the CORS allow-list.

export function csrfTokenFor(session) {
  return crypto.createHmac("sha256", config.jwtSecret).update(`csrf:${session.tokenId}`).digest("base64url");
}

function csrfValid(req, session) {
  const sent = String(req.headers["x-csrf-token"] || "");
  const expected = csrfTokenFor(session);
  return sent.length === expected.length && crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));
}

// Rejects state-changing requests from browsers on origins outside the allow-list
// (defence in depth with SameSite and the CSRF token). Requests without an Origin
// header (servers, curl) carry no ambient browser cookies and are left to the
// session and CSRF checks.
export function originGuard(isAllowedOrigin) {
  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) return next();
    const origin = req.headers.origin;
    const fetchSite = req.headers["sec-fetch-site"];
    if ((origin && !isAllowedOrigin(origin)) || fetchSite === "cross-site") {
      return res.status(403).json({ ok: false, code: "ORIGIN_REJECTED", message: "This request was blocked." });
    }
    return next();
  };
}

// ---------------------------------------------------------------- sessions

// The admin session named by the request's cookie (signature, audience and a server-side
// record that isn't revoked), or null. Used by sign-out, which must work even when the
// session has otherwise ended. Expiry is ignored here on purpose: ending an expired
// session is harmless and lets sign-out always clean up.
export async function presentedAdminSession(req) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"], audience: "dove-survey-admin", issuer: "dove-survey", ignoreExpiration: true });
    return await AdminSession.findOne({ tokenId: payload.jti, user: payload.sub, revokedAt: null });
  } catch {
    return null;
  }
}

export { csrfValid as adminCsrfValid };

const expired = (res) => res.status(401).json({ ok: false, message: "Your session has expired. Please sign in again." });

// Verifies the session cookie, the matching server-side session and the user.
export async function requireAdmin(req, res, next) {
  try {
    const token = readCookie(req, SESSION_COOKIE);
    if (!token) return res.status(401).json({ ok: false, message: "Please sign in." });

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret, {
        algorithms: ["HS256"],
        audience: "dove-survey-admin",
        issuer: "dove-survey",
      });
    } catch {
      return expired(res);
    }

    const session = await AdminSession.findOne({ tokenId: payload.jti, user: payload.sub });
    const now = Date.now();
    const idleLimit = config.sessionIdleMinutes * 60_000;
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= now ||
      now - session.lastSeenAt.getTime() > idleLimit
    ) {
      return expired(res);
    }

    // The account must still be allowed in (MongoDB account, current role, not disabled, a
    // temporary password not expired, linked employee still active), and the session must
    // have been issued under its CURRENT password: any password change ends every session.
    const user = await AdminUser.findById(payload.sub).select("+passwordHash");
    if (!user || !session.credentialTag || session.credentialTag !== sessionTag(user)) return expired(res);
    const problem = await accessProblem(user, new Date(now));
    if (problem) {
      return res.status(401).json({ ok: false, ...(problem.code ? { code: problem.code } : {}), message: problem.code ? problem.message : "This account is not active." });
    }

    if (!SAFE_METHODS.has(req.method) && !csrfValid(req, session)) {
      return res.status(403).json({ ok: false, code: "CSRF_REJECTED", message: "This request was blocked. Please reload the page and try again." });
    }

    if (now - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
      await AdminSession.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
    }

    req.admin = user;
    req.adminSession = session;
    req.permissions = permissionsFor(user);
    return next();
  } catch (err) {
    return next(err);
  }
}

// Until a temporary password is replaced, only sign-out, /auth/me and the password change
// are reachable: every Admin Panel API (and step-up / two-factor set-up) is refused.
export function requirePasswordCurrent(req, res, next) {
  if (req.admin?.mustChangePassword) {
    return res.status(403).json({
      ok: false,
      code: "PASSWORD_CHANGE_REQUIRED",
      message: "Please set a new password before continuing.",
    });
  }
  return next();
}

// With SURVEY_REQUIRE_2FA=true, the dashboard is closed until two-factor sign-in is set up.
export function requireTwoFactorSetup(req, res, next) {
  if (config.require2fa && !req.admin?.totpEnabled) {
    return res.status(403).json({
      ok: false,
      code: "TWO_FACTOR_SETUP_REQUIRED",
      message: "Please set up two-factor sign-in before continuing.",
    });
  }
  return next();
}

// Sensitive actions need the password re-entered for THAT action. POST /auth/reauth
// returns a one-time step-up token, kept only in the memory of the dashboard code that
// asked for it and sent back as X-Reauth-Token. It is single-use, short-lived and bound
// to the session, so a script elsewhere on the domain can't ride an earlier confirmation.
export function stepUpHash(token) {
  return crypto.createHash("sha256").update(`dove-step-up:${token}`).digest("hex");
}

export async function consumeStepUp(req) {
  const token = String(req.headers["x-reauth-token"] || "");
  if (!token || !req.adminSession) return false;
  const res = await AdminSession.updateOne(
    { _id: req.adminSession._id, reauthTokenHash: stepUpHash(token), reauthUntil: { $gt: new Date() } },
    { $set: { reauthTokenHash: null, reauthUntil: null } }
  );
  return res.modifiedCount === 1;
}

export function reauthRequired(res) {
  return res.status(403).json({ ok: false, code: "REAUTH_REQUIRED", message: "Please confirm your password to continue." });
}

export async function requireRecentAuth(req, res, next) {
  try {
    return (await consumeStepUp(req)) ? next() : reauthRequired(res);
  } catch (err) {
    return next(err);
  }
}

export function requirePermission(...permissions) {
  return (req, res, next) => {
    const missing = permissions.filter((p) => !can(req.admin, p));
    if (missing.length) {
      return res.status(403).json({ ok: false, message: "You do not have permission to do this." });
    }
    return next();
  };
}
