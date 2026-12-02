import express from "express";

import {
  getMyProfile,
  updateMyProfile,
  getUserById,
  getAllUsers,
  deleteUser,
  getUserByEmail,
} from "../controllers/userController.js";

import { authUser, adminOnly } from "../middleware/authMiddleware.js";

import {
  updateProfileSchema,
  userIdSchema,
  userQuerySchema,
} from "../validations/user.validation.js";

const router = express.Router();

// Logged-in user routes
router.get("/profile", authUser, getMyProfile);

router.put("/profile", authUser, updateProfileSchema, updateMyProfile);

// Admin routes
router.get("/", authUser, adminOnly, userQuerySchema, getAllUsers);

router.get("/:id", authUser, adminOnly, userIdSchema, getUserById);

router.get("/email", authUser, adminOnly, getUserByEmail);

router.delete("/:id", authUser, adminOnly, userIdSchema, deleteUser);

export default router;
