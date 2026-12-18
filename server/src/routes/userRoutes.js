import express from 'express';
import { body } from 'express-validator';
import User from '../models/User.js';
import Role from '../models/Role.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { recordAudit } from '../utils/auditLogger.js';

const router = express.Router();

router.use(requireAuth);

router.get('/assignable', async (_req, res, next) => {
  try {
    const users = await User.find({ isActive: true })
      .select('userCode name email role department jobTitle')
      .sort({ name: 1 })
      .lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const { search = '', role = '' } = req.query;
    const filter = {};
    if (role) filter.role = role.toUpperCase();
    if (search) {
      const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      filter.$or = [{ name: rx }, { email: rx }, { userCode: rx }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAdmin,
  [
    body('name').trim().isLength({ min: 2, max: 120 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('role').optional().isIn(['ADMIN', 'USER']),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, email, password, role = 'USER', department, jobTitle } = req.body;
      const exists = await User.findOne({ email });
      if (exists) return res.status(409).json({ message: 'Email already registered.' });

      const roleDoc = await Role.findOne({ name: role });
      const user = await User.create({
        name,
        email,
        password,
        role,
        roleRef: roleDoc?._id,
        department: department || 'Engineering',
        jobTitle: jobTitle || (role === 'ADMIN' ? 'Workspace Administrator' : 'Project Specialist'),
      });

      await recordAudit({
        req,
        user: req.user,
        category: 'ADMIN_ACTIVITY',
        activityType: 'USER_CREATED',
        description: `Admin created ${role} user ${user.name} (${user.email})`,
        status: 'SUCCESS',
      });

      res.status(201).json({
        user: {
          _id: user._id,
          userCode: user.userCode,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          jobTitle: user.jobTitle,
          isActive: user.isActive,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found.' });

    const prevRole = target.role;
    const { name, role, department, jobTitle, isActive, unlock } = req.body;
    const isSelf = String(target._id) === String(req.user._id);
    if (isSelf && ((role && role !== req.user.role) || isActive === false)) {
      return res.status(400).json({ message: 'You cannot demote or deactivate your own active Admin account.' });
    }
    if (name !== undefined) target.name = name;
    if (department !== undefined) target.department = department;
    if (jobTitle !== undefined) target.jobTitle = jobTitle;
    if (isActive !== undefined) target.isActive = Boolean(isActive);
    if (unlock) {
      target.failedLoginAttempts = 0;
      target.lockUntil = null;
    }
    if (role && ['ADMIN', 'USER'].includes(role)) {
      target.role = role;
      const roleDoc = await Role.findOne({ name: role });
      if (roleDoc) target.roleRef = roleDoc._id;
    }

    await target.save();

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: prevRole !== target.role ? 'ROLE_CHANGED' : 'USER_UPDATED',
      description: `Admin updated user ${target.userCode} (${target.email})${prevRole !== target.role ? ` role ${prevRole} -> ${target.role}` : ''}`,
      status: 'SUCCESS',
    });

    res.json({ user: target });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot delete your own active Admin account.' });
    }
    const target = await User.findByIdAndDelete(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found.' });

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'USER_DELETED',
      description: `Admin deleted user ${target.userCode} (${target.email})`,
      status: 'SUCCESS',
    });

    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
