import express from 'express';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { notifyUsers } from '../services/notificationService.js';
import { recordAudit } from '../utils/auditLogger.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { unreadOnly = 'false' } = req.query;
    const filter = { recipient: req.user._id };
    if (unreadOnly === 'true') filter.isRead = false;

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).populate('sender', 'name role').sort({ createdAt: -1 }).limit(60),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!notif) return res.status(404).json({ message: 'Notification not found.' });
    res.json({ notification: notif });
  } catch (err) {
    next(err);
  }
});

router.post('/announce', requireAdmin, async (req, res, next) => {
  try {
    const { title, message } = req.body;
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ message: 'Announcement title and message are required.' });
    }
    const activeUsers = await User.find({ isActive: true }).select('_id');
    await notifyUsers({
      recipientIds: activeUsers.map((u) => u._id),
      senderId: req.user._id,
      type: 'ANNOUNCEMENT',
      title: title.trim(),
      message: message.trim(),
      link: '/notifications',
    });

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'ANNOUNCEMENT_SENT',
      description: `Broadcast announcement "${title}" to ${activeUsers.length} users`,
      status: 'SUCCESS',
    });

    res.status(201).json({ message: `Announcement delivered to ${activeUsers.length} workspace users.` });
  } catch (err) {
    next(err);
  }
});

export default router;
