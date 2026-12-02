import express from "express";

import { authenticateUser } from "../middleware/authMiddleware.js";

import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from "../controllers/notificationController.js";

import {
  notificationIdSchema,
  notificationQuerySchema,
} from "../validations/notification.validation.js";

const router = express.Router();

// All notification routes require authentication
router.use(authenticateUser);

// Get logged-in user's notifications
router.get("/", notificationQuerySchema, listNotifications);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsRead);

// Mark a specific notification as read
router.patch("/:id/read", notificationIdSchema, markNotificationRead);

// Delete a specific notification
router.delete("/:id", notificationIdSchema, deleteNotification);

export default router;
