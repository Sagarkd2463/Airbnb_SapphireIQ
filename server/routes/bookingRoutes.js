import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";

import {
  checkAvailability,
  createBooking,
  getMyBookings,
  getHostBookings,
  cancelBooking,
} from "../controllers/bookingController.js";

import {
  createBookingSchema,
  cancelBookingSchema,
  bookingIdSchema,
  availabilitySchema,
  availabilityParamsSchema,
} from "../validations/booking.validation.js";

const router = express.Router();

// Public: Check property availability
router.get(
  "/availability/:listingId",
  availabilityParamsSchema,
  availabilitySchema,
  checkAvailability,
);

// All routes below require authentication
router.use(authenticateUser);

// Guest routes
router.post("/", createBookingSchema, createBooking);

router.get("/my-bookings", getMyBookings);

router.patch(
  "/:id/cancel",
  bookingIdSchema,
  cancelBookingSchema,
  cancelBooking,
);

// Host routes
router.get("/host", getHostBookings);

export default router;
