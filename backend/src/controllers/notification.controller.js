const asyncHandler = require('../utils/asyncHandler');
const notificationService = require('../services/notification.service');

const listMyNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listMyNotifications(req.user.id, req.query);
  res.status(200).json({
    success: true,
    count: result.notifications.length,
    unreadCount: result.unreadCount,
    pagination: result.pagination,
    data: { notifications: result.notifications, unreadCount: result.unreadCount },
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Notification marquée comme lue.',
    data: { notification },
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user.id);
  res.status(200).json({
    success: true,
    message: `${result.modifiedCount} notification(s) marquée(s) comme lue(s).`,
    data: result,
  });
});

module.exports = {
  listMyNotifications,
  markAsRead,
  markAllAsRead,
};
