import Joi from "joi";

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),

  email: Joi.string().trim().lowercase().email().max(254).required(),

  password: Joi.string().min(8).max(128).required(),

  phone: Joi.string().trim().allow("").max(20).optional(),

  role: Joi.string().valid("guest", "host").default("guest"),
}).unknown(false);

export const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),

  password: Joi.string().required(),
}).unknown(false);
