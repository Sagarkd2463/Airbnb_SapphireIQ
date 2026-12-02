import Joi from "joi";

import { objectIdSchema } from "./common.validation.js";

export const createReviewSchema = Joi.object({
  listing: objectIdSchema.required(),

  booking: objectIdSchema.required(),

  rating: Joi.number().integer().min(1).max(5).required(),

  comment: Joi.string().trim().min(1).max(1000).required(),
}).unknown(false);

export const hostResponseSchema = Joi.object({
  message: Joi.string().trim().min(1).max(1500).required(),
}).unknown(false);

export const reviewIdSchema = Joi.object({
  reviewId: objectIdSchema.required(),
});

export const listingReviewParamsSchema = Joi.object({
  listingId: objectIdSchema.required(),
});
