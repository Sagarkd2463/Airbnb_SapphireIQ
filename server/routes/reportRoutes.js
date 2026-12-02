import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";
import { createReport } from "../controllers/reportController.js";
import { createReportSchema } from "../validations/report.validation.js";

const router = express.Router();

// All report submissions require authentication.
router.post("/", authenticateUser, createReportSchema, createReport);

export default router;
