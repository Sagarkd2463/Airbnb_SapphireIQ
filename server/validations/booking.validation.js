import Joi from "joi";

import { objectIdSchema } from "./common.validation.js";

export const createBookingSchema = Joi.object({
  listing: objectIdSchema.required(),

  checkIn: Joi.date().iso().greater("now").required(),

  checkOut: Joi.date().iso().greater(Joi.ref("checkIn")).required(),

  guests: Joi.number().integer().min(1).max(100).required(),
}).unknown(false);

export const cancelBookingSchema = Joi.object({
  reason: Joi.string().trim().max(1000).allow("").default(""),
}).unknown(false);

export const bookingIdSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const availabilityParamsSchema = Joi.object({
  listingId: objectIdSchema.required(),
});

export const availabilitySchema = Joi.object({
  checkIn: Joi.date().iso().greater("now").required(),

  checkOut: Joi.date().iso().greater(Joi.ref("checkIn")).required(),

  guests: Joi.number().integer().min(1).max(100).required(),
}).unknown(false);

export const updateBookingStatusSchema = Joi.object({
  status: Joi.string().valid("confirmed", "cancelled", "completed").required(),
}).unknown(false);
