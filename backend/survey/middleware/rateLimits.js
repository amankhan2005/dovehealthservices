import rateLimit from "express-rate-limit";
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

export const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: scale(10),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: message("Too many sign-in attempts. Please wait 15 minutes and try again."),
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
