import express from "express";
import rateLimit from "express-rate-limit";

import { createAppointment, getFormToken } from "../controllers/appointment.controllers.js";

const router = express.Router();

// Per-IP limit for this public form (on top of the site-wide limit). Off in automated tests.
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { ok: false, message: "Too many requests from this device. Please wait a few minutes, or call us at +1 (410) 988-2335." },
});

// Form tokens are cheap to issue but not unlimited.
const tokenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { ok: false, message: "Too many requests from this device. Please wait a few minutes." },
});

router.get("/form-token", tokenLimiter, getFormToken);
router.post("/", submitLimiter, createAppointment);

export default router;
