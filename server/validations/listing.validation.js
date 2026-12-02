import Joi from "joi";

import { objectIdSchema, paginationSchema } from "./common.validation.js";

const coordinatesSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90),

  longitude: Joi.number().min(-180).max(180),
})
  .unknown(false)
  .messages({
    "object.coordinates": "Latitude and longitude must be provided together",
  });

const locationSchema = Joi.object({
  address: Joi.string().trim().min(5).max(300).required(),

  city: Joi.string().trim().min(2).max(100).required(),

  country: Joi.string().trim().min(2).max(100).required(),

  coordinates: coordinatesSchema.optional(),
}).unknown(false);

export const createListingSchema = Joi.object({
  title: Joi.string().trim().min(5).max(150).required(),

  description: Joi.string().trim().min(20).max(5000).required(),

  propertyType: Joi.string()
    .valid("Apartment", "House", "Villa", "Hotel", "Guesthouse", "Other")
    .default("Apartment"),

  pricePerNight: Joi.number().min(1).required(),

  location: locationSchema.required(),

  images: Joi.array().items(Joi.string().uri()).max(10).default([]),

  amenities: Joi.array()
    .items(Joi.string().trim().min(1).max(100))
    .max(50)
    .unique()
    .default([]),

  maxGuests: Joi.number().integer().min(1).max(100).required(),

  bedrooms: Joi.number().min(0).default(1),

  bathrooms: Joi.number().min(0).default(1),

  isAvailable: Joi.boolean().default(true),
}).unknown(false);

export const updateListingSchema = Joi.object({
  title: Joi.string().trim().min(5).max(150),

  description: Joi.string().trim().min(20).max(5000),

  propertyType: Joi.string().valid(
    "Apartment",
    "House",
    "Villa",
    "Hotel",
    "Guesthouse",
    "Other",
  ),

  pricePerNight: Joi.number().min(1),

  location: locationSchema,

  images: Joi.array().items(Joi.string().uri()).max(10),

  amenities: Joi.array()
    .items(Joi.string().trim().min(1).max(100))
    .max(50)
    .unique(),

  maxGuests: Joi.number().integer().min(1).max(100),

  bedrooms: Joi.number().min(0),

  bathrooms: Joi.number().min(0),

  isAvailable: Joi.boolean(),
})
  .min(1)
  .unknown(false);

export const listingIdSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const listingQuerySchema = paginationSchema.keys({
  city: Joi.string().trim().max(100),

  country: Joi.string().trim().max(100),

  minPrice: Joi.number().min(1),

  maxPrice: Joi.number().min(Joi.ref("minPrice")),

  guests: Joi.number().integer().min(1),

  propertyType: Joi.string().valid(
    "Apartment",
    "House",
    "Villa",
    "Hotel",
    "Guesthouse",
    "Other",
  ),
});
