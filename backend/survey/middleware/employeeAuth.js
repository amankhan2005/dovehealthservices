// Employee portal sessions (employee.dovehealthservices.com). Same protections as the admin dashboard, kept fully
// separate from it: a different cookie, JWT audience, session store and CSRF key, so an
// employee session can never reach an admin API and an admin session can never act as
// an employee.
//
//   session cookie  __Host-dove_employee_session  HttpOnly, Secure, SameSite=Strict, host-only
//   OAuth cookie    __Host-dove_employee_oauth    HttpOnly, Secure, SameSite=Lax (it must
//                   come back on Google's top-level redirect), 10 minutes, single use
//   both cookies are host-only on the employee subdomain; the admin cookie lives on the main domain
//   session         persistent (Max-Age = EMPLOYEE_SESSION_HOURS) so it survives closing the browser;
//                   validated on the server on every request; idle limit EMPLOYEE_SESSION_IDLE_MINUTES
//   CSRF            X-CSRF-Token derived from the session id, on every state-changing request
//   origin          state-changing requests from a browser must come from the employee portal

import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config, EMPLOYEE_OAUTH_COOKIE, EMPLOYEE_SESSION_COOKIE, employeePortalOrigin } from "../config.js";
import { EmployeeAccount, EmployeeSession } from "../models/index.js";
import { readCookie } from "./auth.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const TOUCH_EVERY_MS = 60_000;
const AUDIENCE = "dove-employee-portal";
const OAUTH_AUDIENCE = "dove-employee-oauth";
const ISSUER = "dove-survey";

function cookie(name, value, { maxAgeSeconds, sameSite }) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    `SameSite=${sameSite}`,
    ...(config.cookieSecure ? ["Secure"] : []),
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
    ...(maxAgeSeconds <= 0 ? ["Expires=Thu, 01 Jan 1970 00:00:00 GMT"] : []),
  ].join("; ");
}

// ---------------------------------------------------------------- OAuth round trip

export function setOAuthCookie(res, { state, nonce, verifier }) {
  const token = jwt.sign({ s: state, n: nonce, v: verifier }, config.jwtSecret, {
    algorithm: "HS256",
    expiresIn: "10m",
    audience: OAUTH_AUDIENCE,
    issuer: ISSUER,
  });
  res.append("Set-Cookie", cookie(EMPLOYEE_OAUTH_COOKIE, token, { maxAgeSeconds: 600, sameSite: "Lax" }));
}

// Reads and always clears the OAuth cookie (single use).
export function takeOAuthCookie(req, res) {
  res.append("Set-Cookie", cookie(EMPLOYEE_OAUTH_COOKIE, "", { maxAgeSeconds: 0, sameSite: "Lax" }));
  const raw = readCookie(req, EMPLOYEE_OAUTH_COOKIE);
  if (!raw) return null;
  try {
    const p = jwt.verify(raw, config.jwtSecret, { algorithms: ["HS256"], audience: OAUTH_AUDIENCE, issuer: ISSUER });
    return { state: p.s, nonce: p.n, verifier: p.v };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- sessions

export async function startEmployeeSession(employee, req, res) {
  const tokenId = crypto.randomBytes(18).toString("base64url");
  const expiresAt = new Date(Date.now() + config.employee.sessionHours * 3600_000);
  const session = await EmployeeSession.create({
    employee: employee._id,
    tokenId,
    expiresAt,
    lastSeenAt: new Date(),
    ip: String(req.ip || "").slice(0, 64),
    userAgent: String(req.headers["user-agent"] || "").slice(0, 300),
  });
  const token = jwt.sign({ sub: String(employee._id), jti: tokenId }, config.jwtSecret, {
    algorithm: "HS256",
    expiresIn: `${config.employee.sessionHours}h`,
    audience: AUDIENCE,
    issuer: ISSUER,
  });
  const maxAge = (expiresAt.getTime() - Date.now()) / 1000;
  res.append("Set-Cookie", cookie(EMPLOYEE_SESSION_COOKIE, token, { maxAgeSeconds: maxAge, sameSite: "Strict" }));
  return session;
}

export function clearEmployeeSessionCookie(res) {
  res.append("Set-Cookie", cookie(EMPLOYEE_SESSION_COOKIE, "", { maxAgeSeconds: 0, sameSite: "Strict" }));
}

export function employeeCsrfToken(session) {
  return crypto.createHmac("sha256", config.jwtSecret).update(`employee-csrf:${session.tokenId}`).digest("base64url");
}

function csrfValid(req, session) {
  const sent = String(req.headers["x-csrf-token"] || "");
  const expected = employeeCsrfToken(session);
  return sent.length === expected.length && crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));
}

const signedOut = (res, message = "Please sign in with your Dove Health Google account.") =>
  res.status(401).json({ ok: false, code: "EMPLOYEE_SIGN_IN_REQUIRED", message });

// The live server-side session named by the request's cookie, or null (missing,
// tampered, expired, idle too long or revoked).
export async function currentEmployeeSession(req) {
  const token = readCookie(req, EMPLOYEE_SESSION_COOKIE);
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"], audience: AUDIENCE, issuer: ISSUER });
  } catch {
    return null;
  }
  const session = await EmployeeSession.findOne({ tokenId: payload.jti, employee: payload.sub });
  const now = Date.now();
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt.getTime() <= now ||
    now - session.lastSeenAt.getTime() > config.employee.sessionIdleMinutes * 60_000
  ) {
    return null;
  }
  return session;
}

// Ends whatever session the browser presents (sign-out; and before a new sign-in, so a
// session id planted before authentication is never carried into the signed-in state).
export async function revokeEmployeeSessionFromRequest(req) {
  const token = readCookie(req, EMPLOYEE_SESSION_COOKIE);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"], audience: AUDIENCE, issuer: ISSUER, ignoreExpiration: true });
    const r = await EmployeeSession.findOneAndUpdate({ tokenId: payload.jti, employee: payload.sub, revokedAt: null }, { $set: { revokedAt: new Date() } });
    return r;
  } catch {
    return null;
  }
}

export { csrfValid as employeeCsrfValid };

export async function requireEmployee(req, res, next) {
  try {
    const session = await currentEmployeeSession(req);
    if (!session) {
      return readCookie(req, EMPLOYEE_SESSION_COOKIE) ? signedOut(res, "Your session has ended. Please sign in again.") : signedOut(res);
    }
    const employee = await EmployeeAccount.findById(session.employee);
    // The domain list can change: an account outside it no longer has access.
    if (!employee || !employee.active || !config.employee.allowedDomains.includes(employee.domain)) {
      return res.status(403).json({ ok: false, code: "EMPLOYEE_DISABLED", message: "This account doesn't have access to the employee portal." });
    }
    if (!SAFE_METHODS.has(req.method) && !csrfValid(req, session)) {
      return res.status(403).json({ ok: false, code: "CSRF_REJECTED", message: "This request was blocked. Please reload the page and try again." });
    }
    if (Date.now() - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
      await EmployeeSession.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
    }
    req.employee = employee;
    req.employeeSession = session;
    return next();
  } catch (err) {
    return next(err);
  }
}

// State-changing requests sent by a browser must come from the employee portal itself
// (EMPLOYEE_PORTAL_URL; in development also localhost and *.localhost). The main
// website's origins are NOT accepted: employee cookies live only on the employee
// subdomain. Defence in depth with SameSite=Strict and the CSRF token.
export function employeeOriginGuard(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.headers.origin;
  const allowed =
    origin === employeePortalOrigin() ||
    (!config.isProduction && /^http:\/\/((?:[a-z0-9-]+\.)?localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || ""));
  if ((origin && !allowed) || req.headers["sec-fetch-site"] === "cross-site") {
    return res.status(403).json({ ok: false, code: "ORIGIN_REJECTED", message: "This request was blocked." });
  }
  return next();
}
