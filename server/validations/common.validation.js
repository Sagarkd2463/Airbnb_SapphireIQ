import Joi from "joi";
import mongoose from "mongoose";

export const objectIdSchema = Joi.string()
  .custom((value, helpers) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return helpers.error("any.invalid");
    }

    return value;
  })
  .messages({
    "any.invalid": "Invalid MongoDB ID",
  });

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),

  sort: Joi.string().valid("asc", "desc").default("desc"),
});

export const mongoIdParamsSchema = Joi.object({
  id: objectIdSchema.required(),
});
