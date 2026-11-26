import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";
import { createReport } from "../controllers/reportController.js";

const router = express.Router();

// All report submissions require authentication.
router.post("/", authenticateUser, createReport);

export default router;
