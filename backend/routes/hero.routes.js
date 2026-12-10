 import express from "express";
import {
  getHero,
  uploadHeroImage,
  deleteHeroImage,
  updateHeroText
} from "../controllers/hero.controllers.js";

import { uploadHero } from "../middleware/uploadHero.js";
import { requireSiteAdmin } from "../middleware/authEnv.js";

const router = express.Router();

// FULL HERO (images + text)
router.get("/", getHero);

// upload images
router.post("/upload", requireSiteAdmin, uploadHero.array("images", 10), uploadHeroImage);

// delete image
router.delete("/delete", requireSiteAdmin, deleteHeroImage);

// TEXT update
router.put("/text", requireSiteAdmin, updateHeroText);

export default router;
