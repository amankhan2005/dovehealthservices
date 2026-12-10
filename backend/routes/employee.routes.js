// Employee area access.
//
// The shared employee password lives only on the server (EMPLOYEE_PORTAL_PASSWORD)
// and is never sent to browsers. A correct password returns the employee forms;
// the website keeps them for the browser tab session (as before).

import express from "express";
import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import { EMPLOYEE_FORMS } from "../config/employeeForms.js";

const router = express.Router();

// Constant-time comparison (hashing first equalises length).
function matches(given, expected) {
  const a = crypto.createHash("sha256").update(String(given)).digest();
  const b = crypto.createHash("sha256").update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

// Only failed attempts count, so staff are never throttled after unlocking.
const failedAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.EMPLOYEE_ACCESS_MAX_FAILS) || 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { ok: false, error: "Too many attempts. Please wait 15 minutes and try again." },
});

router.post("/access", failedAttemptLimiter, (req, res) => {
  res.set("Cache-Control", "no-store");
  const expected = process.env.EMPLOYEE_PORTAL_PASSWORD;
  if (!expected) {
    console.error("❌ EMPLOYEE_PORTAL_PASSWORD is not configured: employee area is locked.");
    return res.status(503).json({ ok: false, error: "Employee access is not available right now." });
  }

  const password = req.body?.password;
  if (typeof password !== "string" || !password || password.length > 200) {
    return res.status(400).json({ ok: false, error: "Enter the employee password." });
  }

  if (!matches(password, expected)) {
    return res.status(401).json({ ok: false, error: "That password doesn't match. Check with your supervisor and try again." });
  }

  return res.json({ ok: true, forms: EMPLOYEE_FORMS });
});

export default router;
