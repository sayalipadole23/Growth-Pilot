import Notification from '../models/Notification.js';
import User from '../models/User.js';

export async function notifyUser({ recipientId, senderId = null, type = 'ANNOUNCEMENT', title, message, link = '' }) {
  if (!recipientId) return null;
  return Notification.create({
    recipient: recipientId,
    sender: senderId,
    type,
    title,
    message,
    link,
  });
}

export async function notifyUsers({ recipientIds = [], senderId = null, type = 'ANNOUNCEMENT', title, message, link = '' }) {
  const uniqueIds = [...new Set(recipientIds.map((id) => String(id)))];
  if (!uniqueIds.length) return [];
  return Notification.insertMany(
    uniqueIds.map((recipient) => ({
      recipient,
      sender: senderId,
      type,
      title,
      message,
      link,
    }))
  );
}

export async function notifyAdmins({ senderId = null, type = 'SECURITY_ALERT', title, message, link = '' }) {
  const admins = await User.find({ role: 'ADMIN', isActive: true }).select('_id');
  return notifyUsers({
    recipientIds: admins.map((a) => a._id),
    senderId,
    type,
    title,
    message,
    link,
  });
}
