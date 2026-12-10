 import express from "express";
import {
  createContact,
  getAllContacts,
  getContactById,
  updateContactStatus,
  deleteContact,
} from "../controllers/contact.controllers.js";
import { requireSiteAdmin } from "../middleware/authEnv.js";

const router = express.Router();

/* ------------------------------------------------ */
/* PUBLIC ROUTES                                    */
/* ------------------------------------------------ */
router.post("/", createContact); 
// POST /api/contact
// body: { firstName, lastName, email, phone, message }

/* ------------------------------------------------ */
/* ADMIN ROUTES (x-admin-user / x-admin-pass)       */
/* ------------------------------------------------ */
router.get("/", requireSiteAdmin, getAllContacts); 
// GET /api/contact

router.get("/:id", requireSiteAdmin, getContactById); 
// GET /api/contact/:id

router.patch("/:id/status", requireSiteAdmin, updateContactStatus); 
// PATCH /api/contact/:id/status
// body: { status: "new" | "replied" | "closed" }

router.delete("/:id", requireSiteAdmin, deleteContact); 
// DELETE /api/contact/:id

export default router;
