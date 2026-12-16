import express from 'express';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const filter = { recipient: req.user._id };
    if (req.query.unreadOnly === 'true') filter.isRead = false;
    const limit = Math.min(Number(req.query.limit) || 50, 100);

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(limit),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json({ notification });
  } catch (err) {
    next(err);
  }
});

router.put('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
});

router.post('/announcement', requireAdmin, async (req, res, next) => {
  try {
    const { title, message, userIds } = req.body;
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ message: 'Title and message are required' });
    }

    const recipients = Array.isArray(userIds) && userIds.length
      ? await User.find({ _id: { $in: userIds }, isActive: true }).select('_id')
      : await User.find({ isActive: true }).select('_id');

    const docs = recipients.map((u) => ({
      recipient: u._id,
      sender: req.user._id,
      type: 'announcement',
      title: title.trim(),
      message: message.trim(),
      link: '/notifications',
    }));

    await Notification.insertMany(docs);
    res.status(201).json({ count: docs.length, message: 'Announcement sent' });
  } catch (err) {
    next(err);
  }
});

export default router;
