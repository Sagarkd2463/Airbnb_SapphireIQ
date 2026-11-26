import {
  createReviewService,
  getListingReviewsService,
  respondToReviewService,
  deleteReviewService,
} from "../services/reviewService.js";

export const createReview = async (req, res) => {
  const { bookingId, rating, comment = "" } = req.body || {};

  const review = await createReviewService({
    bookingId,
    rating,
    comment,
    userId: req.user._id,
  });

  return res.status(201).json({
    success: true,
    message: "Review submitted successfully",
    data: review,
  });
};

export const getListingReviews = async (req, res) => {
  const result = await getListingReviewsService({
    listingId: req.params.listingId,
    query: req.query,
  });

  return res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
};

export const respondToReview = async (req, res) => {
  const { response } = req.body || {};

  const review = await respondToReviewService({
    reviewId: req.params.reviewId,
    response,
    userId: req.user._id,
  });

  return res.status(200).json({
    success: true,
    message: "Response saved successfully",
    data: review,
  });
};

export const deleteReview = async (req, res) => {
  await deleteReviewService({
    reviewId: req.params.reviewId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Review deleted successfully",
  });
};
