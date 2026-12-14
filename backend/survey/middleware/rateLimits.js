import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { config } from "../config.js";

const message = (text) => ({ ok: false, message: text });

// Tests run many requests from one address; limits are kept but raised.
const scale = (n) => (config.isTest ? n * 100 : n);

export const publicReadLimiter = rateLimit({
  windowMs: 60_000,
  limit: scale(Number(process.env.SURVEY_PUBLIC_READS_PER_MIN) || 300),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many requests. Please wait a moment and try again."),
});

// Staff often share one office IP, so this allows a burst after a campaign
// email; each invitation link can still only be used once.
export const submitLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(Number(process.env.SURVEY_SUBMIT_LIMIT_PER_15MIN) || 60),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many submissions from this network. Please try again later."),
});

// Admin Panel sign-in (/auth/login, /auth/login/2fa): a per-IP flood backstop only. The real
// brute-force protection is services/loginThrottle.js (per IP + account, per account, per IP,
// with growing lock times), which doesn't block a whole office for one person's typos. This
// limit is far above it, so it only stops floods of requests from one address.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(100),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: message("Too many sign-in attempts. Wait a few minutes and try again."),
});

// Signed-in actions that check the user's own password (re-authentication, password change):
// counted per account, not per IP, so colleagues on one office network don't share a budget.
// Wrong passwords also count towards the account's own lockout (routes/auth.js).
const perAccount = (req) => (req.admin?._id ? `admin:${req.admin._id}` : ipKeyGenerator(req.ip || ""));

export const reauthLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(20),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: perAccount,
  message: message("Too many password attempts. Wait 15 minutes and try again."),
});

export const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(20),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: perAccount,
  message: message("Too many password change attempts. Please wait 15 minutes and try again."),
});

// "Forgot password" requests, per IP; every request counts. Each account also gets at most 3
// reset emails an hour (services/passwordReset.js), whoever asks, so this only needs to stop
// floods: an office of colleagues can each reset their password.
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(30),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many password reset requests. Please wait 15 minutes and try again."),
});

// Opening and using reset links, per IP. The tokens are 256-bit random values (guessing is
// hopeless), so this is generous and only stops floods; failed attempts are what count.
export const resetLinkLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(60),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: message("Too many password reset attempts. Please wait 15 minutes and try again."),
});

export const adminLimiter = rateLimit({
  windowMs: 60_000,
  limit: scale(300),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many requests. Please slow down."),
});

// Employee portal Google sign-in round trips (start + callback) per address.
export const employeeAuthLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(60),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many sign-in attempts. Please wait a few minutes and try again."),
});
