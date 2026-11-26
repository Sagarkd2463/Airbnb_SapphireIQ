import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/admin.js";

import {
  getAdminDashboard,
  listAdminUsers,
  setUserBlocked,
  listAdminReports,
  updateReport,
  listAuditLogs,
} from "../controllers/adminController.js";

const router = express.Router();

// Apply authentication and admin authorization
router.use(authenticateUser, requireAdmin);

// Admin Dashboard
router.get("/dashboard", getAdminDashboard);

// User Management
router.get("/users", listAdminUsers);

router.patch("/users/:id/status", setUserBlocked);

// Report Management
router.get("/reports", listAdminReports);

router.patch("/reports/:id", updateReport);

// Audit Logs
router.get("/audit-logs", listAuditLogs);

export default router;
