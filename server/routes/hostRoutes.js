import express from "express";

import {
  authenticateUser,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

import {
  getHostDashboard,
  getHostListings,
  getHostBookings,
  updateHostBookingStatus,
} from "../controllers/hostController.js";

const router = express.Router();

// Authentication and role authorization
router.use(authenticateUser, authorizeRoles("host"));

// Host Dashboard
router.get("/dashboard", getHostDashboard);

// Host Listings
router.get("/listings", getHostListings);

// Host Bookings
router.get("/bookings", getHostBookings);

// Update Booking Status
router.patch("/bookings/:bookingId/status", updateHostBookingStatus);

export default router;
