import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { authenticate, getJwtSecret } from '../middleware/auth.js';
import { logActivity } from '../utils/activityLogger.js';
import { isCloudinaryConfigured } from '../services/storageService.js';
import { isOpenAIConfigured, isFFmpegAvailable } from '../services/aiService.js';

const router = express.Router();

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    avatar: user.avatar,
    isActive: user.isActive,
    lastLogin: user.lastLogin,
    createdAt: user.createdAt,
  };
}

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: 'Account is deactivated. Contact administrator.' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign(
      { id: user._id, role: user.role },
      getJwtSecret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    await logActivity({
      userId: user._id,
      action: 'logged into WorkSpace AI',
      entityType: 'user',
      entityId: user._id,
    });

    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.post('/logout', authenticate, async (req, res) => {
  await logActivity({
    userId: req.user._id,
    action: 'logged out',
    entityType: 'user',
    entityId: req.user._id,
  });
  res.json({ message: 'Logged out successfully' });
});

router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { name, department } = req.body;
    if (name?.trim()) req.user.name = name.trim();
    if (department !== undefined) req.user.department = department.trim();
    await req.user.save();
    res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    next(err);
  }
});

router.put('/password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

router.get('/status', authenticate, (_req, res) => {
  const cloudinaryConfigured = isCloudinaryConfigured();
  res.json({
    cloudinaryConfigured,
    storageMode: cloudinaryConfigured ? 'Cloudinary Cloud Storage' : 'Local Persistent Storage (Configure Cloudinary in .env)',
    openaiConfigured: isOpenAIConfigured(),
    ffmpegAvailable: isFFmpegAvailable(),
  });
});

export default router;
