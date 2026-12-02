import Joi from "joi";

export const geocodeSchema = Joi.object({
  address: Joi.string().trim().min(5).max(300).required(),
}).unknown(false);
