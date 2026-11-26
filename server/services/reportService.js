import Report from "../models/Report.js";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import { validateId } from "../utils/helper.js";

const VALID_REASONS = [
  "fraud",
  "safety",
  "misleading_listing",
  "harassment",
  "payment",
  "other",
];

export const createReportService = async ({
  reporterId,
  listingId,
  reportedUserId,
  reason,
  description,
}) => {
  // Validate reason
  if (!VALID_REASONS.includes(reason)) {
    throw Error("Invalid report reason");
  }

  // Validate description
  if (
    typeof description !== "string" ||
    description.trim().length < 10 ||
    description.trim().length > 3000
  ) {
    throw Error("Description must be 10–3000 characters");
  }

  // At least one target is required.
  if (!listingId && !reportedUserId) {
    throw Error("Report must reference a listing or user");
  }

  // Validate listing ID
  if (listingId && !validateId(listingId)) {
    throw Error("Invalid listingId");
  }

  // Validate reported user ID
  if (reportedUserId && !validateId(reportedUserId)) {
    throw Error("Invalid reportedUserId");
  }

  // Prevent reporting yourself.
  if (reportedUserId && String(reportedUserId) === String(reporterId)) {
    throw Error("You cannot report yourself");
  }

  // Validate that the referenced resources exist.
  const [listing, reportedUser] = await Promise.all([
    listingId ? Listing.exists({ _id: listingId }) : Promise.resolve(true),

    reportedUserId
      ? User.exists({ _id: reportedUserId })
      : Promise.resolve(true),
  ]);

  if (!listing) {
    throw Error("Listing not found");
  }

  if (!reportedUser) {
    throw Error("Reported user not found");
  }

  // Create report.
  const report = await Report.create({
    reportedBy: reporterId,
    listing: listingId || null,
    reportedUser: reportedUserId || null,
    reason,
    description: description.trim(),
  });

  return report;
};
