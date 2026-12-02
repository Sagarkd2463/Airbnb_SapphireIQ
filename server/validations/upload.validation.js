import Joi from "joi";

export const deleteListingImagesSchema = Joi.object({
  images: Joi.array()
    .items(Joi.string().uri())
    .min(1)
    .max(10)
    .required(),
}).unknown(false);