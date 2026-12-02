import express from "express";

import { registerUser, loginUser } from "../controllers/authController.js";

import { registerSchema, loginSchema } from "../validations/auth.validation.js";

const router = express.Router();

// Register
router.post("/register", registerSchema, registerUser);

// Login
router.post("/login", loginSchema, loginUser);

export default router;
