import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";

import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from "../controllers/notificationController.js";

const router = express.Router();

// All notification routes require authentication
router.use(authenticateUser);

// Get logged-in user's notifications
router.get("/", listNotifications);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsRead);

// Mark a specific notification as read
router.patch("/:id/read", markNotificationRead);

// Delete a specific notification
router.delete("/:id", deleteNotification);

export default router;
