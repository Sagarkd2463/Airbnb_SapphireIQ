import express from "express";

import {
  authenticateUser,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

import { imageUpload } from "../middleware/upload.js";

import {
  uploadListingImages,
  deleteListingImages,
} from "../controllers/uploadcontroller.js";

const router = express.Router();

// All upload routes require host authentication.
router.use(authenticateUser, authorizeRoles("host"));

// Upload up to 10 listing images.
router.post("/images", imageUpload.array("images", 10), uploadListingImages);

// Delete listing images.
router.delete("/images", deleteListingImages);

export default router;
