// Admin check for the website's management endpoints.
//
// Credentials come from the x-admin-user / x-admin-pass headers (or, for JSON
// requests, username / password in the body) and are compared with ADMIN_USER /
// ADMIN_PASS from the environment. Behaviour is unchanged from the original
// middleware (401 when missing, 403 when wrong); this version also:
//   - compares in constant time,
//   - fails closed when ADMIN_USER / ADMIN_PASS are not configured,
//   - works before multer on multipart routes (req.body may be undefined),
//   - is paired with a limiter on failed attempts (adminCredsLimiter).

import crypto from "node:crypto";
import rateLimit from "express-rate-limit";

function safeEqual(a, b) {
  const ab = crypto.createHash("sha256").update(String(a)).digest();
  const bb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ab, bb) && String(a) === String(b);
}

export default function checkAdminCreds(req, res, next) {
  const envUser = process.env.ADMIN_USER;
  const envPass = process.env.ADMIN_PASS;

  if (!envUser || !envPass) {
    console.error("❌ ADMIN_USER / ADMIN_PASS not configured: management endpoints are locked.");
    return res.status(503).json({ error: "Admin access is not configured" });
  }

  const username = req.headers["x-admin-user"] || req.body?.username;
  const password = req.headers["x-admin-pass"] || req.body?.password;

  if (!username || !password) {
    return res.status(401).json({ error: "Admin credentials required" });
  }

  const userOk = safeEqual(username, envUser);
  const passOk = safeEqual(password, envPass);
  if (!userOk || !passOk) {
    return res.status(403).json({ error: "Invalid admin credentials" });
  }

  // remove creds from body for security
  if (req.body?.username) delete req.body.username;
  if (req.body?.password) delete req.body.password;
  next();
}

// Slows down password guessing against the management endpoints: only failed
// (4xx) responses count, so legitimate admin use is never throttled.
export const adminCredsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === "test" ? 1000 : 20,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many failed admin attempts. Try again in 15 minutes." },
});

// Use on every management route, before any upload middleware.
export const requireSiteAdmin = [adminCredsLimiter, checkAdminCreds];
