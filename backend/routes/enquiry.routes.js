import express from "express";
import rateLimit from "express-rate-limit";

import { createEnquiry } from "../controllers/enquiry.Controllers.js";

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

router.post("/", submitLimiter, createEnquiry);

export default router;
