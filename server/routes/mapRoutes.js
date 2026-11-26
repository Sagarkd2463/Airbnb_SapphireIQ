import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";
import { geocodeAddress } from "../controllers/mapController.js";

const router = express.Router();

// Geocode an address
router.post("/geocode", authenticateUser, geocodeAddress);

export default router;
