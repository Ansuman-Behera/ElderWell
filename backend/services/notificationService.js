const Notification = require('../models/Notification');

const createUserNotification = async ({
  userId,
  title,
  message,
  type = 'SYSTEM',
  link = '/dashboard/bookings',
}) => {
  try {
    if (!userId) return null;
    return await Notification.create({
      user: userId,
      title,
      message,
      type,
      link,
    });
  } catch (err) {
    console.warn('[Notification] Non-blocking create error:', err.message);
    return null;
  }
};

module.exports = { createUserNotification };