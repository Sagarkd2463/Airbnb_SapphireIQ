import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Listing from "../models/Listing.js";
import Review from "../models/Review.js";

import { getPagination, paginationMeta } from "../utils/pagination.js";

import { createNotification } from "../utils/notification.js";
import { validateId } from "../utils/helper.js";

export const refreshListingRatingService = async (listingId) => {
  const [stats] = await Review.aggregate([
    {
      $match: {
        listing: new mongoose.Types.ObjectId(listingId),
      },
    },
    {
      $group: {
        _id: "$listing",
        average: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  await Listing.findByIdAndUpdate(listingId, {
    $set: {
      averageRating: stats ? Number(stats.average.toFixed(2)) : 0,
      reviewCount: stats?.count || 0,
    },
  });
};

export const createReviewService = async ({
  bookingId,
  rating,
  comment,
  userId,
}) => {
  if (!validateId(bookingId)) {
    throw Error("Valid bookingId is required");
  }

  const score = Number(rating);

  if (!Number.isInteger(score) || score < 1 || score > 5) {
    throw Error("Rating must be an integer from 1 to 5");
  }

  if (typeof comment !== "string" || comment.trim().length > 1000) {
    throw Error("Comment must be 1000 characters or fewer");
  }

  const booking = await Booking.findById(bookingId).populate(
    "listing",
    "host title",
  );

  if (!booking) {
    throw Error("Booking not found");
  }

  if (!booking.guest.equals(userId)) {
    throw Error("You can review only your own booking");
  }

  if (!booking.listing) {
    throw Error("Associated listing not found");
  }

  if (booking.status !== "completed" || booking.checkOut > new Date()) {
    throw Error("Only completed stays can be reviewed");
  }

  let review;

  try {
    review = await Review.create({
      listing: booking.listing._id,
      guest: userId,
      booking: booking._id,
      rating: score,
      comment: comment.trim(),
    });
  } catch (error) {
    // The unique booking + guest index prevents
    // multiple reviews for the same booking.
    if (error.code === 11000) {
      throw Error("You have already reviewed this booking");
    }

    throw error;
  }

  await refreshListingRatingService(booking.listing._id);

  // Notify listing host.
  if (booking.listing.host) {
    await createNotification({
      user: booking.listing.host,
      title: "New guest review",
      message: `A guest reviewed ${booking.listing.title}.`,
      type: "review",
      relatedId: review._id,
    });
  }

  return review;
};

export const getListingReviewsService = async ({ listingId, query }) => {
  if (!validateId(listingId)) {
    throw Error("Invalid listing ID");
  }

  const listingExists = await Listing.exists({
    _id: listingId,
  });

  if (!listingExists) {
    throw Error("Listing not found");
  }

  const { page, limit, skip } = getPagination(query, {
    limit: 10,
    maxLimit: 50,
  });

  const filter = {
    listing: listingId,
  };

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate("guest", "name profileImage")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Review.countDocuments(filter),
  ]);

  return {
    items,
    pagination: paginationMeta(total, page, limit),
  };
};

export const respondToReviewService = async ({
  reviewId,
  response,
  userId,
}) => {
  if (!validateId(reviewId)) {
    throw Error("Invalid review ID");
  }

  if (
    typeof response !== "string" ||
    !response.trim() ||
    response.trim().length > 1500
  ) {
    throw Error("Response is required and must be 1500 characters or fewer");
  }

  const review = await Review.findById(reviewId).populate(
    "listing",
    "host title",
  );

  if (!review) {
    throw Error("Review not found");
  }

  if (!review.listing) {
    throw Error("Associated listing not found");
  }

  if (!review.listing.host || !review.listing.host.equals(userId)) {
    throw Error("Only the listing host can respond");
  }

  review.hostResponse = {
    message: response.trim(),
    respondedAt: new Date(),
  };

  await review.save();

  // Notify the guest.
  await createNotification({
    user: review.guest,
    title: "Host responded to your review",
    message: `The host responded to your review for ${review.listing.title}.`,
    type: "review",
    relatedId: review._id,
  });

  return review;
};

export const deleteReviewService = async ({ reviewId, user }) => {
  if (!validateId(reviewId)) {
    throw Error("Invalid review ID");
  }

  const review = await Review.findById(reviewId);

  if (!review) {
    throw Error("Review not found");
  }

  const isOwner = review.guest.equals(user._id);
  const isAdmin = user.role === "admin";

  if (!isOwner && !isAdmin) {
    throw Error("You cannot delete this review");
  }

  const listingId = review.listing;

  await review.deleteOne();

  await refreshListingRatingService(listingId);

  return true;
};
