import {
  listNotificationsService,
  markNotificationReadService,
  markAllNotificationsReadService,
  deleteNotificationService,
} from "../services/notificationService.js";
import { validateId } from "../utils/helper.js";

// GET /api/notifications
export const listNotifications = async (req, res) => {
  const result = await listNotificationsService(req.user._id, req.query);

  return res.status(200).json({
    success: true,
    data: result.items,
    unreadCount: result.unreadCount,
    pagination: result.pagination,
  });
};

// PATCH /api/notifications/:id/read
export const markNotificationRead = async (req, res) => {
  const { id } = req.params;

  if (!validateId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid notification ID",
    });
  }

  const notification = await markNotificationReadService(id, req.user._id);

  return res.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: notification,
  });
};

// PATCH /api/notifications/read-all
export const markAllNotificationsRead = async (req, res) => {
  const result = await markAllNotificationsReadService(req.user._id);

  return res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: result,
  });
};

// DELETE /api/notifications/:id
export const deleteNotification = async (req, res) => {
  const { id } = req.params;

  if (!validateId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid notification ID",
    });
  }

  await deleteNotificationService(id, req.user._id);

  return res.status(200).json({
    success: true,
    message: "Notification deleted successfully",
  });
};
