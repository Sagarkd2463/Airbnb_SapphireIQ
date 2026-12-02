import Joi from "joi";

import { objectIdSchema, paginationSchema } from "./common.validation.js";

export const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),

  phone: Joi.string().trim().allow("").max(20),

  profileImage: Joi.string().trim().uri().allow(""),
})
  .min(1)
  .unknown(false);

export const userIdSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const userQuerySchema = paginationSchema.keys({
  search: Joi.string().trim().max(100).allow(""),

  role: Joi.string().valid("guest", "host", "admin"),

  isBlocked: Joi.boolean(),
});

export const updateUserStatusSchema = Joi.object({
  isBlocked: Joi.boolean().required(),
}).unknown(false);
