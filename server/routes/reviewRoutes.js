import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";

import {
  createReview,
  getListingReviews,
  respondToReview,
  deleteReview,
} from "../controllers/reviewController.js";

const router = express.Router();

// Get all reviews for a listing (public)
router.get("/listing/:listingId", getListingReviews);

// Create review (authenticated user)
router.post("/", authenticateUser, createReview);

// Respond to review (listing host only, checked in service)
router.patch("/:reviewId/response", authenticateUser, respondToReview);

// Delete review (review owner or admin)
router.delete("/:reviewId", authenticateUser, deleteReview);

export default router;
