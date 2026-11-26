import Booking from "../models/Booking.js";
import Listing from "../models/Listing.js";

import { getPagination, paginationMeta } from "../utils/pagination.js";
import { createNotification } from "../utils/notification.js";
import { writeAudit } from "../utils/audit.js";
import { validateId } from "../utils/helper.js";

// 1. Get Host Dashboard
export const getHostDashboardService = async (hostId) => {
  const listingIds = await Listing.find({
    host: hostId,
  }).distinct("_id");

  const match = {
    listing: {
      $in: listingIds,
    },
  };

  const startDate = new Date();
  startDate.setDate(1);
  startDate.setMonth(startDate.getMonth() - 5);
  startDate.setHours(0, 0, 0, 0);

  const now = new Date();

  const [
    listingCount,
    bookingStats,
    monthlyRevenue,
    upcomingBookings,
    occupancy,
  ] = await Promise.all([
    // Total listings
    Listing.countDocuments({
      host: hostId,
    }),

    // Booking statistics
    Booking.aggregate([
      {
        $match: match,
      },
      {
        $group: {
          _id: null,

          totalBookings: {
            $sum: 1,
          },

          confirmed: {
            $sum: {
              $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0],
            },
          },

          completed: {
            $sum: {
              $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
            },
          },

          cancelled: {
            $sum: {
              $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0],
            },
          },

          grossEarnings: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalPrice", 0],
            },
          },
        },
      },
    ]),

    // Monthly revenue for the last six calendar months
    Booking.aggregate([
      {
        $match: {
          ...match,
          paymentStatus: "paid",
          createdAt: {
            $gte: startDate,
            $lte: now,
          },
        },
      },
      {
        $group: {
          _id: {
            year: {
              $year: "$createdAt",
            },
            month: {
              $month: "$createdAt",
            },
          },

          revenue: {
            $sum: "$totalPrice",
          },

          bookings: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
        },
      },
    ]),

    // Upcoming bookings
    Booking.find({
      ...match,
      status: "confirmed",
      checkIn: {
        $gte: now,
      },
    })
      .populate("listing", "title")
      .populate("guest", "name")
      .sort({
        checkIn: 1,
      })
      .limit(8),

    // Occupancy statistics
    Booking.aggregate([
      {
        $match: {
          ...match,
          status: {
            $in: ["confirmed", "completed"],
          },
        },
      },
      {
        $group: {
          _id: "$listing",

          bookedNights: {
            $sum: "$totalNights",
          },
        },
      },
    ]),
  ]);

  const stats = bookingStats[0] || {
    totalBookings: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    grossEarnings: 0,
  };

  const bookedNights = occupancy.reduce(
    (sum, item) => sum + (item.bookedNights || 0),
    0,
  );

  return {
    listings: listingCount,
    ...stats,
    monthlyRevenue,
    upcomingBookings,
    bookedNights,
  };
};

// 2. Get Host Listings
export const getHostListingsService = async (hostId) => {
  const listings = await Listing.find({
    host: hostId,
  }).sort({
    createdAt: -1,
  });

  return listings;
};

// 3. Get Host Bookings
export const getHostBookingsService = async (hostId, query) => {
  const listingIds = await Listing.find({
    host: hostId,
  }).distinct("_id");

  const { page, limit, skip } = getPagination(query, {
    limit: 20,
    maxLimit: 100,
  });

  const filter = {
    listing: {
      $in: listingIds,
    },
  };

  if (["confirmed", "cancelled", "completed"].includes(query.status)) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate("listing", "title images location")
      .populate("guest", "name email profileImage")
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit),

    Booking.countDocuments(filter),
  ]);

  return {
    items,
    pagination: paginationMeta(total, page, limit),
  };
};

// 4. Update Host Booking Status
export const updateHostBookingStatusService = async ({
  bookingId,
  hostId,
  status,
  auditor,
  req,
}) => {
  if (!validateId(bookingId)) {
    throw Error("Invalid booking ID");
  }

  // Find booking
  const booking = await Booking.findById(bookingId).populate(
    "listing",
    "host title",
  );

  if (!booking) {
    throw Error("Booking not found");
  }

  // Verify listing ownership
  if (!booking.listing || !booking.listing.host.equals(hostId)) {
    throw Error("Not your listing");
  }

  // Only confirmed bookings can be changed
  if (booking.status !== "confirmed") {
    throw Error("Only confirmed bookings can be changed");
  }

  // Validate completion date
  if (status === "completed" && booking.checkOut > new Date()) {
    throw Error("A stay cannot be completed before check-out");
  }

  // Prevent cancellation of paid bookings
  if (status === "cancelled" && booking.paymentStatus === "paid") {
    throw Error("Paid booking must be refunded before cancellation");
  }

  booking.status = status;

  await booking.save();

  // Notify guest
  await createNotification({
    user: booking.guest,
    title: "Booking status updated",
    message: `Your booking for ${booking.listing.title} is now ${status}.`,
    type: "booking",
    relatedId: booking._id,
  });

  // Write audit log
  await writeAudit({
    auditor,
    action: `booking.${status}`,
    targetType: "Booking",
    targetId: booking._id,
    req,
  });

  return booking;
};
