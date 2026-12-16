import express from 'express';
import User from '../models/User.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { logActivity } from '../utils/activityLogger.js';

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/', async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = {};
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$or = [{ name: rx }, { email: rx }, { department: rx }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, email, password, role, department, isActive } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role === 'admin' ? 'admin' : 'user',
      department: department || 'General',
      isActive: isActive !== false,
    });

    await logActivity({
      userId: req.user._id,
      action: `created user account for ${user.name}`,
      entityType: 'user',
      entityId: user._id,
      details: `Role: ${user.role}`,
    });

    const sanitized = await User.findById(user._id);
    res.status(201).json({ user: sanitized });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, email, password, role, department, isActive } = req.body;
    const user = await User.findById(req.params.id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined) user.name = name.trim();
    if (email !== undefined) user.email = email.toLowerCase().trim();
    if (role !== undefined) user.role = role === 'admin' ? 'admin' : 'user';
    if (department !== undefined) user.department = department;
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (password && password.length >= 6) user.password = password;

    await user.save();
    await logActivity({
      userId: req.user._id,
      action: `updated user ${user.name}`,
      entityType: 'user',
      entityId: user._id,
    });

    const updated = await User.findById(user._id);
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot delete your own admin account' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await logActivity({
      userId: req.user._id,
      action: `deleted user ${user.name}`,
      entityType: 'user',
      entityId: user._id,
    });

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
