import Joi from "joi";

import { objectIdSchema, paginationSchema } from "./common.validation.js";

export const updateUserRoleSchema = Joi.object({
  role: Joi.string().valid("guest", "host", "admin").required(),
}).unknown(false);

export const updateUserBlockedSchema = Joi.object({
  isBlocked: Joi.boolean().required(),
}).unknown(false);

export const updateReportAdminSchema = Joi.object({
  status: Joi.string().valid("reviewing", "resolved", "rejected").required(),

  adminNote: Joi.string().trim().max(2000).allow("").default(""),
}).unknown(false);

export const adminUserParamsSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const adminReportParamsSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const adminQuerySchema = paginationSchema.keys({
  role: Joi.string().valid("guest", "host", "admin"),

  isBlocked: Joi.boolean(),

  status: Joi.string().valid("pending", "reviewing", "resolved", "rejected"),

  search: Joi.string().trim().max(100).allow(""),
});
