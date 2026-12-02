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

import {
  updateUserBlockedSchema,
  updateReportAdminSchema,
  adminUserParamsSchema,
  adminReportParamsSchema,
  adminQuerySchema,
} from "../validations/admin.validation.js";

const router = express.Router();

// Apply authentication and admin authorization
router.use(authenticateUser, requireAdmin);

// Admin Dashboard
router.get("/dashboard", getAdminDashboard);

// User Management
router.get("/users", adminQuerySchema, listAdminUsers);

router.patch(
  "/users/:id/status",
  adminUserParamsSchema,
  updateUserBlockedSchema,
  setUserBlocked,
);

// Report Management
router.get("/reports", adminQuerySchema, listAdminReports);

router.patch(
  "/reports/:id",
  adminReportParamsSchema,
  updateReportAdminSchema,
  updateReport,
);

// Audit Logs
router.get("/audit-logs", adminQuerySchema, listAuditLogs);

export default router;
