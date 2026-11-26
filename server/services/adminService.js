import User from "../models/User.js";
import Listing from "../models/Listing.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Report from "../models/Report.js";
import AuditLog from "../models/AuditLog.js";

import { getPagination, paginationMeta } from "../utils/pagination.js";
import { writeAudit } from "../utils/audit.js";
import { createNotification } from "../utils/notification.js";
import { validateId } from "../utils/helper.js";

// Escape special regex characters
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 1. Admin Dashboard
export const getAdminDashboardService = async () => {
  const [users, hosts, listings, bookings, paid, pendingReports] =
    await Promise.all([
      User.countDocuments(),

      User.countDocuments({
        role: "host",
      }),

      Listing.countDocuments(),

      Booking.countDocuments(),

      Payment.aggregate([
        {
          $match: {
            status: "paid",
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: "$amount",
            },
            count: {
              $sum: 1,
            },
          },
        },
      ]),

      Report.countDocuments({
        status: "pending",
      }),
    ]);

  return {
    users,
    hosts,
    listings,
    bookings,
    paidPayments: paid[0]?.count || 0,
    grossPaymentVolume: paid[0]?.total || 0,
    pendingReports,
  };
};

// 2. Get All Users
export const listAdminUsersService = async (query) => {
  const { page, limit, skip } = getPagination(query, {
    limit: 20,
    maxLimit: 100,
  });

  const filter = {};

  // Filter by role
  if (["guest", "host", "admin"].includes(query.role)) {
    filter.role = query.role;
  }

  // Search by name or email
  if (query.search) {
    const search = String(query.search).slice(0, 120);
    const safeSearch = escapeRegex(search);

    filter.$or = [
      {
        name: {
          $regex: safeSearch,
          $options: "i",
        },
      },
      {
        email: {
          $regex: safeSearch,
          $options: "i",
        },
      },
    ];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .select("name email role avatarUrl isBlocked createdAt")
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit),

    User.countDocuments(filter),
  ]);

  return {
    items,
    pagination: paginationMeta(total, page, limit),
  };
};

// 3. Block / Unblock User
export const setUserBlockedService = async ({
  userId,
  isBlocked,
  auditor,
  req,
}) => {
  if (!validateId(userId)) {
    throw Error("Invalid user ID");
  }

  if (String(userId) === String(auditor._id)) {
    throw Error("You cannot block your own admin account");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw Error("User not found");
  }

  if (user.role === "admin") {
    throw Error("Admin accounts cannot be blocked through this endpoint");
  }

  user.isBlocked = isBlocked;

  await user.save();

  // Write audit log
  await writeAudit({
    auditor,
    action: isBlocked ? "user.block" : "user.unblock",
    targetType: "User",
    targetId: user._id,
    req,
  });

  // Notify user
  await createNotification({
    user: user._id,
    title: "Account status updated",
    message: isBlocked
      ? "Your account has been restricted. Contact support for assistance."
      : "Your account restriction has been removed.",
    type: "system",
  });

  return {
    id: user._id,
    isBlocked: user.isBlocked,
  };
};

// 4. Get All Reports
export const listAdminReportsService = async (query) => {
  const { page, limit, skip } = getPagination(query, {
    limit: 20,
    maxLimit: 100,
  });

  const filter = {};

  if (["pending", "reviewing", "resolved", "rejected"].includes(query.status)) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    Report.find(filter)
      .populate("reportedBy", "name email")
      .populate("reportedUser", "name email")
      .populate("listing", "title")
      .populate("reviewedBy", "name")
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit),

    Report.countDocuments(filter),
  ]);

  return {
    items,
    pagination: paginationMeta(total, page, limit),
  };
};

// 5. Update Report Status
export const updateReportService = async ({
  reportId,
  status,
  adminNote,
  auditor,
  req,
}) => {
  if (!validateId(reportId)) {
    throw Error("Invalid report ID");
  }

  const report = await Report.findById(reportId);

  if (!report) {
    throw Error("Report not found");
  }

  report.status = status;
  report.adminNote = adminNote.trim();
  report.reviewedBy = auditor._id;
  report.reviewedAt = new Date();

  await report.save();

  // Audit log
  await writeAudit({
    auditor,
    action: `report.${status}`,
    targetType: "Report",
    targetId: report._id,
    req,
  });

  // Notify report creator
  await createNotification({
    user: report.reportedBy,
    title: "Report status updated",
    message: `Your report is now ${status}.`,
    type: "report",
    relatedId: report._id,
  });

  return report;
};

// 6. Get Audit Logs
export const listAuditLogsService = async (query) => {
  const { page, limit, skip } = getPagination(query, {
    limit: 50,
    maxLimit: 200,
  });

  const [items, total] = await Promise.all([
    AuditLog.find()
      .populate("actor", "name email role")
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit),

    AuditLog.countDocuments(),
  ]);

  return {
    items,
    pagination: paginationMeta(total, page, limit),
  };
};
