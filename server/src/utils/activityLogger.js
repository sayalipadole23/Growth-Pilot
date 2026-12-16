import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { getYearMonth } from './dateHelpers.js';

export async function logActivity({ userId, action, entityType, entityId = null, details = '' }) {
  try {
    const { year, month } = getYearMonth();
    await ActivityLog.create({
      user: userId,
      action,
      entityType,
      entityId,
      details,
      year,
      month,
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

export async function createNotification({
  recipient,
  sender = null,
  type = 'announcement',
  title,
  message,
  link = '',
}) {
  if (!recipient) return null;
  try {
    return await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      link,
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}
