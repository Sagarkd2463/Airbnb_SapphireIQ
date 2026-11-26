import AuditLog from "../models/AuditLog.js";

export const writeAudit = async ({
  auditor,
  action,
  targetType,
  targetId,
  details = {},
  req,
}) => {
  try {
    await AuditLog.create({
      auditor: auditor?._id || auditor,
      action,
      targetType,
      targetId: targetId ? String(targetId) : "",
      details,
      ip: req?.ip || "",
      userAgent: req?.get?.("user-agent") || "",
    });
  } catch (error) {
    console.error("Audit log write failed:", error.message);
  }
};
