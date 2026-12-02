import Joi from "joi";

import { objectIdSchema } from "./common.validation.js";

export const createReportSchema = Joi.object({
  listing: objectIdSchema.allow(null).optional(),

  reportedUser: objectIdSchema.allow(null).optional(),

  reason: Joi.string()
    .valid(
      "fraud",
      "safety",
      "misleading_listing",
      "harassment",
      "payment",
      "other",
    )
    .required(),

  description: Joi.string().trim().min(10).max(3000).required(),
})
  .messages({
    "object.missingTarget": "A listing or reported user must be provided",
  })
  .unknown(false);

export const updateReportSchema = Joi.object({
  status: Joi.string().valid("reviewing", "resolved", "rejected").required(),

  adminNote: Joi.string().trim().max(2000).allow("").default(""),
}).unknown(false);

export const reportIdSchema = Joi.object({
  id: objectIdSchema.required(),
});
