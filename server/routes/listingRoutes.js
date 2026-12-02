import express from "express";

import {
  createListing,
  getListings,
  getListingById,
  updateListing,
  deleteListing,
  getMyListings,
} from "../controllers/listingController.js";

import {
  authenticateUser,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

import {
  createListingSchema,
  updateListingSchema,
  listingIdSchema,
  listingQuerySchema,
} from "../validations/listing.validation.js";

const router = express.Router();

// Public routes

// GET /api/listings
router.get("/", listingQuerySchema, getListings);

// GET /api/listings/:id
router.get("/:id", listingIdSchema, getListingById);

// Host routes

// GET /api/listings/host/my-listings
router.get(
  "/host/my-listings",
  authenticateUser,
  authorizeRoles("host"),
  getMyListings,
);

// POST /api/listings
router.post(
  "/",
  authenticateUser,
  authorizeRoles("host"),
  createListingSchema,
  createListing,
);

// PUT /api/listings/:id
router.put(
  "/:id",
  authenticateUser,
  authorizeRoles("host"),
  listingIdSchema,
  updateListingSchema,
  updateListing,
);

// DELETE /api/listings/:id
router.delete(
  "/:id",
  authenticateUser,
  authorizeRoles("host"),
  listingIdSchema,
  deleteListing,
);

export default router;
