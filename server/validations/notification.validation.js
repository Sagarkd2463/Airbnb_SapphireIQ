import Joi from "joi";

import { objectIdSchema } from "./common.validation.js";

export const notificationIdSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const notificationQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),

  isRead: Joi.boolean(),

  type: Joi.string().valid("booking", "payment", "review", "report", "system"),
}).unknown(false);
