import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";

import {
  createReview,
  getListingReviews,
  respondToReview,
  deleteReview,
} from "../controllers/reviewController.js";

import {
  createReviewSchema,
  hostResponseSchema,
  reviewIdSchema,
  listingReviewParamsSchema,
} from "../validations/review.validation.js";

const router = express.Router();

// Get all reviews for a listing (public)
router.get("/listing/:listingId", listingReviewParamsSchema, getListingReviews);

// Create review (authenticated user)
router.post("/", authenticateUser, createReviewSchema, createReview);

// Respond to review (listing host only, checked in service)
router.patch(
  "/:reviewId/response",
  authenticateUser,
  reviewIdSchema,
  hostResponseSchema,
  respondToReview,
);

// Delete review (review owner or admin)
router.delete("/:reviewId", authenticateUser, reviewIdSchema, deleteReview);

export default router;
