 import express from "express";
import { getSettings, updateSettings } from "../controllers/settings.controllers.js";
import { uploadLogo } from "../middleware/uploadLogo.js";
import { requireSiteAdmin } from "../middleware/authEnv.js";

const router = express.Router();

router.get("/", getSettings);

router.post(
  "/update",
  ...requireSiteAdmin,
  uploadLogo.single("logo"),   // multer logo upload
  updateSettings
);

export default router;