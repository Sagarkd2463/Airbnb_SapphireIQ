import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";
import { geocodeAddress } from "../controllers/mapController.js";
import { geocodeSchema } from "../validations/map.validation.js";

const router = express.Router();

// Geocode an address
router.post("/geocode", authenticateUser, geocodeSchema, geocodeAddress);

export default router;
