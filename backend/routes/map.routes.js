import express from "express";
import { getMap, updateMap } from "../controllers/map.Controller.js";
import { requireSiteAdmin } from "../middleware/authEnv.js";

const router = express.Router();

router.get("/", getMap);        // GET map address
router.put("/", requireSiteAdmin, updateMap);     // UPDATE map address

export default router;
