import { createReportService } from "../services/reportService.js";

// POST /api/reports
export const createReport = async (req, res) => {
  const { listingId, reportedUserId, reason, description } = req.body || {};

  const report = await createReportService({
    reporterId: req.user._id,
    listingId,
    reportedUserId,
    reason,
    description,
  });

  return res.status(201).json({
    success: true,
    message: "Report submitted for review",
    data: report,
  });
};
