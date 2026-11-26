import {
  getAdminDashboardService,
  listAdminUsersService,
  setUserBlockedService,
  listAdminReportsService,
  updateReportService,
  listAuditLogsService,
} from "../services/adminService.js";

// 1. Admin Dashboard
export const getAdminDashboard = async (req, res) => {
  const dashboard = await getAdminDashboardService();

  res.status(200).json({
    success: true,
    data: dashboard,
  });
};

// 2. Get All Users
export const listAdminUsers = async (req, res) => {
  const result = await listAdminUsersService(req.query);

  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
};

// 3. Block / Unblock User
export const setUserBlocked = async (req, res) => {
  const { isBlocked } = req.body;

  if (typeof isBlocked !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "isBlocked must be boolean",
    });
  }

  const result = await setUserBlockedService({
    userId: req.params.id,
    isBlocked,
    auditor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: "User status updated",
    data: result,
  });
};

// 4. Get All Reports
export const listAdminReports = async (req, res) => {
  const result = await listAdminReportsService(req.query);

  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
};

// 5. Update Report
export const updateReport = async (req, res) => {
  const { status, adminNote = "" } = req.body;

  const allowedStatuses = ["reviewing", "resolved", "rejected"];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid report status",
    });
  }

  if (typeof adminNote !== "string" || adminNote.length > 2000) {
    return res.status(400).json({
      success: false,
      message: "Admin note must be 2000 characters or fewer",
    });
  }

  const report = await updateReportService({
    reportId: req.params.id,
    status,
    adminNote,
    auditor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: "Report updated",
    data: report,
  });
};

// 6. Get Audit Logs
export const listAuditLogs = async (req, res) => {
  const result = await listAuditLogsService(req.query);

  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
};
