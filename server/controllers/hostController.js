import {
  getHostDashboardService,
  getHostListingsService,
  getHostBookingsService,
  updateHostBookingStatusService,
} from "../services/hostService.js";

// 1. Get Host Dashboard
export const getHostDashboard = async (req, res) => {
  const dashboard = await getHostDashboardService(req.user._id);

  res.status(200).json({
    success: true,
    data: dashboard,
  });
};

// 2. Get Host Listings
export const getHostListings = async (req, res) => {
  const listings = await getHostListingsService(req.user._id);

  res.status(200).json({
    success: true,
    data: listings,
  });
};

// 3. Get Host Bookings
export const getHostBookings = async (req, res) => {
  const result = await getHostBookingsService(req.user._id, req.query);

  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
};

// 4. Update Host Booking Status
export const updateHostBookingStatus = async (req, res) => {
  const { status } = req.body;

  // Validate booking status
  if (!["completed", "cancelled"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Status must be completed or cancelled",
    });
  }

  const booking = await updateHostBookingStatusService({
    bookingId: req.params.bookingId,
    hostId: req.user._id,
    status,
    auditor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: "Booking status updated",
    data: booking,
  });
};
