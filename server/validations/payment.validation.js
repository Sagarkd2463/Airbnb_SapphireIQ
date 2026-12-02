import Joi from "joi";

import { objectIdSchema } from "./common.validation.js";

export const bookingPaymentParamsSchema = Joi.object({
  bookingId: objectIdSchema.required(),
});

export const checkoutVerificationSchema = Joi.object({
  sessionId: Joi.string().trim().min(1).max(255).required(),
}).unknown(false);

export const refundPaymentSchema = Joi.object({
  reason: Joi.string().trim().min(3).max(1000).required(),

  amount: Joi.number().positive().optional(),
}).unknown(false);
