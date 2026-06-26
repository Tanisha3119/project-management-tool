const Notification = require('../models/Notification');
const { getIO } = require('../socket');

/**
 * Create a notification and emit it in real-time
 */
const createNotification = async ({ recipient, sender, type, title, message, link, project, task }) => {
  try {
    const notification = await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      link: link || '',
      project,
      task,
    });

    await notification.populate('sender', 'name avatarColor avatar');

    // Emit to recipient's personal socket room
    const io = getIO();
    if (io) {
      io.to(`user:${recipient}`).emit('notification:new', { notification });
    }

    return notification;
  } catch (error) {
    console.error('Failed to create notification:', error.message);
    // Don't throw — notifications are non-critical
  }
};

module.exports = { createNotification };
