import Notification from "../models/Notification.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

// Get logged-in user's notifications
export const listNotificationsService = async (userId, query) => {
  const { page, limit, skip } = getPagination(query, {
    limit: 20,
    maxLimit: 100,
  });

  const filter = { user: userId };

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      ...filter,
      isRead: false,
    }),
  ]);

  return {
    items,
    unreadCount,
    pagination: paginationMeta(total, page, limit),
  };
};

// Mark one notification as read
export const markNotificationReadService = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      user: userId,
    },
    {
      $set: { isRead: true },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!notification) {
    throw Error("Notification not found");
  }

  return notification;
};

// Mark all notifications as read
export const markAllNotificationsReadService = async (userId) => {
  const result = await Notification.updateMany(
    {
      user: userId,
      isRead: false,
    },
    {
      $set: { isRead: true },
    },
  );

  return {
    modifiedCount: result.modifiedCount,
  };
};

// Delete one notification
export const deleteNotificationService = async (notificationId, userId) => {
  const notification = await Notification.findOneAndDelete({
    _id: notificationId,
    user: userId,
  });

  if (!notification) {
    throw Error("Notification not found");
  }

  return notification;
};
