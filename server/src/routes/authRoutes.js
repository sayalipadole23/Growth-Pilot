import crypto from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import User from '../models/User.js';
import Role from '../models/Role.js';
import UserSession from '../models/UserSession.js';
import AuditLog from '../models/AuditLog.js';
import SystemSetting from '../models/SystemSetting.js';
import { requireAuth, requireAdmin, getJwtSecret } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { recordAudit } from '../utils/auditLogger.js';
import { extractClientIp, parseDeviceInfo } from '../utils/requestMeta.js';
import { notifyAdmins } from '../services/notificationService.js';

const router = express.Router();

function setAuthCookie(res, token, maxAgeMs) {
  res.cookie('gp_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAgeMs,
  });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    userCode: user.userCode,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    jobTitle: user.jobTitle,
    phone: user.phone,
    avatar: user.avatar,
    themePreference: user.themePreference,
    notificationPreferences: user.notificationPreferences,
    lastLogin: user.lastLogin,
    isActive: user.isActive,
  };
}

router.get('/team-members', async (_req, res, next) => {
  try {
    const members = await User.find({ isActive: true })
      .select('name email role jobTitle department userCode')
      .sort({ role: 1, name: 1 })
      .lean();
    res.json({ members });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Name must be 2–120 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('role').optional().isIn(['ADMIN', 'USER']).withMessage('Role must be ADMIN or USER'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, email, password, department, jobTitle, role = 'USER' } = req.body;
      const existing = await User.findOne({ email });
      if (existing) {
        await recordAudit({
          req,
          userCode: existing.userCode,
          userName: email,
          userRole: existing.role,
          category: 'AUTH',
          activityType: 'REGISTER_FAILED',
          description: `Registration failed: duplicate email (${email})`,
          status: 'FAILURE',
        });
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      const normalizedRole = role === 'ADMIN' ? 'ADMIN' : 'USER';
      const roleDoc = await Role.findOne({ name: normalizedRole });
      const user = await User.create({
        name,
        email,
        password,
        role: normalizedRole,
        roleRef: roleDoc?._id,
        department: department || 'Digital Marketing',
        jobTitle: jobTitle?.trim() || (normalizedRole === 'ADMIN' ? 'Workspace Administrator' : 'Team Member'),
      });

      await recordAudit({
        req,
        user,
        category: 'AUTH',
        activityType: 'USER_REGISTERED',
        description: `Registered ${normalizedRole} account (${user.email})`,
        status: 'SUCCESS',
      });

      res.status(201).json({
        message: `${normalizedRole} account created successfully. Please sign in.`,
        user: sanitizeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { email, password, rememberMe = false, expectedRole = '' } = req.body;
      const settings = (await SystemSetting.findOne({ key: 'global' })) || {
        security: { maxFailedLogins: 5, lockoutMinutes: 15, sessionTimeoutHours: 24, rememberMeDays: 14, suspiciousLoginThreshold: 3 },
      };

      const user = await User.findOne({ email }).select('+password');
      if (!user) {
        await recordAudit({
          req,
          userCode: 'UNKNOWN',
          userName: email,
          userRole: 'GUEST',
          category: 'AUTH',
          activityType: 'LOGIN_FAILED',
          description: `Failed login attempt for unknown email (${email})`,
          status: 'FAILURE',
          isSuspicious: true,
        });
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      if (expectedRole && ['ADMIN', 'USER'].includes(expectedRole) && user.role !== expectedRole) {
        await recordAudit({
          req,
          user,
          category: 'AUTH',
          activityType: 'LOGIN_FAILED',
          description: `Login blocked: selected ${expectedRole} portal for ${user.role} account (${user.email})`,
          status: 'FAILURE',
          isSuspicious: true,
        });
        return res.status(403).json({
          message: `This account is registered as ${user.role}. Please select "${user.role}" on the login screen.`,
        });
      }

      if (!user.isActive) {
        await recordAudit({
          req,
          user,
          category: 'AUTH',
          activityType: 'LOGIN_FAILED',
          description: 'Login blocked: account is deactivated',
          status: 'FAILURE',
        });
        return res.status(403).json({ message: 'Your account has been deactivated. Contact an Administrator.' });
      }

      if (user.lockUntil && user.lockUntil > new Date()) {
        await recordAudit({
          req,
          user,
          category: 'SECURITY',
          activityType: 'LOGIN_LOCKED',
          description: 'Login blocked due to temporary account lockout',
          status: 'FAILURE',
          isSuspicious: true,
        });
        return res.status(423).json({ message: 'Account temporarily locked due to multiple failed attempts. Try again later.' });
      }

      const valid = await user.comparePassword(password);
      if (!valid) {
        user.failedLoginAttempts += 1;
        const maxAttempts = settings.security?.maxFailedLogins || 5;
        const suspiciousThreshold = settings.security?.suspiciousLoginThreshold || 3;
        const isSuspicious = user.failedLoginAttempts >= suspiciousThreshold;

        if (user.failedLoginAttempts >= maxAttempts) {
          const lockMins = settings.security?.lockoutMinutes || 15;
          user.lockUntil = new Date(Date.now() + lockMins * 60 * 1000);
        }
        await user.save();

        await recordAudit({
          req,
          user,
          category: 'AUTH',
          activityType: 'LOGIN_FAILED',
          description: `Invalid password attempt #${user.failedLoginAttempts} for ${user.email}`,
          status: 'FAILURE',
          isSuspicious,
        });

        if (isSuspicious) {
          await notifyAdmins({
            type: 'SECURITY_ALERT',
            title: 'Suspicious Login Activity Detected',
            message: `${user.failedLoginAttempts} failed login attempts for ${user.email} from IP ${extractClientIp(req)}.`,
            link: '/admin/security-audit',
          });
        }

        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      if (expectedRole && ['ADMIN', 'USER'].includes(expectedRole) && user.role !== expectedRole) {
        await recordAudit({
          req,
          user,
          category: 'AUTH',
          activityType: 'LOGIN_FAILED',
          description: `Login blocked: selected ${expectedRole} portal for ${user.role} account (${user.email})`,
          status: 'FAILURE',
          isSuspicious: true,
        });
        return res.status(403).json({
          message: `This account is registered as ${user.role}. Please select "${user.role}" on the login screen.`,
        });
      }

      const clientIp = extractClientIp(req);
      const isNewIp = Boolean(user.lastLoginIp && user.lastLoginIp !== clientIp);

      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      user.lastLogin = new Date();
      user.lastLoginIp = clientIp;
      await user.save();

      const sessionHours = settings.security?.sessionTimeoutHours || 24;
      const rememberDays = settings.security?.rememberMeDays || 14;
      const ttlMs = rememberMe ? rememberDays * 24 * 60 * 60 * 1000 : sessionHours * 60 * 60 * 1000;
      const expiresAt = new Date(Date.now() + ttlMs);
      const sessionId = uuidv4();

      await UserSession.create({
        sessionId,
        user: user._id,
        ipAddress: clientIp,
        userAgent: String(req.headers['user-agent'] || 'Unknown'),
        deviceLabel: parseDeviceInfo(req),
        rememberMe: Boolean(rememberMe),
        expiresAt,
      });

      const token = jwt.sign(
        { id: user._id, role: user.role, sessionId },
        getJwtSecret(),
        { expiresIn: Math.floor(ttlMs / 1000) }
      );

      setAuthCookie(res, token, ttlMs);

      await recordAudit({
        req,
        user,
        category: 'AUTH',
        activityType: 'LOGIN_SUCCESS',
        description: `User signed in (${rememberMe ? 'Remember Me' : 'Standard Session'})${isNewIp ? ' from new IP' : ''}`,
        status: 'SUCCESS',
        isSuspicious: isNewIp,
      });

      if (isNewIp && settings.audit?.alertOnUnknownIp) {
        await notifyAdmins({
          type: 'SECURITY_ALERT',
          title: 'Login From New IP Address',
          message: `${user.name} (${user.userCode}) logged in from new IP ${clientIp}.`,
          link: '/admin/security-audit',
        });
      }

      res.json({
        token,
        sessionId,
        user: sanitizeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/impersonate/:userId', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const target = await User.findById(req.params.userId);
    if (!target || !target.isActive) {
      return res.status(404).json({ message: 'Active team member not found.' });
    }

    const settings = (await SystemSetting.findOne({ key: 'global' })) || {
      security: { sessionTimeoutHours: 24 },
    };
    const ttlMs = (settings.security?.sessionTimeoutHours || 24) * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + ttlMs);
    const sessionId = uuidv4();

    await UserSession.create({
      sessionId,
      user: target._id,
      ipAddress: extractClientIp(req),
      userAgent: String(req.headers['user-agent'] || 'Unknown'),
      deviceLabel: `${parseDeviceInfo(req)} (Admin Switch)`,
      rememberMe: false,
      expiresAt,
    });

    const token = jwt.sign(
      { id: target._id, role: target.role, sessionId },
      getJwtSecret(),
      { expiresIn: Math.floor(ttlMs / 1000) }
    );

    setAuthCookie(res, token, ttlMs);

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'ADMIN_SWITCHED_TO_MEMBER',
      description: `Admin ${req.user.name} switched into ${target.name} (${target.jobTitle || target.role})`,
      status: 'SUCCESS',
    });

    res.json({
      token,
      sessionId,
      user: sanitizeUser(target),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    if (req.sessionId) {
      await UserSession.findOneAndUpdate(
        { sessionId: req.sessionId },
        { isActive: false, revokedAt: new Date() }
      );
    }
    res.clearCookie('gp_token');

    await recordAudit({
      req,
      user: req.user,
      category: 'AUTH',
      activityType: 'LOGOUT',
      description: `User logged out (${req.user.email})`,
      status: 'SUCCESS',
    });

    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required')],
  validateRequest,
  async (req, res, next) => {
    try {
      const user = await User.findOne({ email: req.body.email });
      let devResetToken = null;
      if (user) {
        const rawToken = crypto.randomBytes(24).toString('hex');
        user.resetPasswordTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
        await user.save();
        if (process.env.NODE_ENV !== 'production') {
          devResetToken = rawToken;
        }
        await recordAudit({
          req,
          user,
          category: 'AUTH',
          activityType: 'PASSWORD_RESET_REQUEST',
          description: `Password reset requested for ${user.email}`,
          status: 'SUCCESS',
        });
      }
      res.json({
        message: 'If an account matches that email, password reset instructions have been issued.',
        ...(devResetToken ? { devResetToken } : {}),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const hash = crypto.createHash('sha256').update(req.body.token).digest('hex');
      const user = await User.findOne({
        resetPasswordTokenHash: hash,
        resetPasswordExpires: { $gt: new Date() },
      }).select('+resetPasswordTokenHash +resetPasswordExpires');

      if (!user) {
        return res.status(400).json({ message: 'Invalid or expired password reset token.' });
      }

      user.password = req.body.newPassword;
      user.resetPasswordTokenHash = undefined;
      user.resetPasswordExpires = undefined;
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();

      await recordAudit({
        req,
        user,
        category: 'AUTH',
        activityType: 'PASSWORD_RESET',
        description: `Password reset completed for ${user.email}`,
        status: 'SUCCESS',
      });

      res.json({ message: 'Password has been reset successfully. You can now log in.' });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user), sessionId: req.sessionId || null });
});

router.put(
  '/profile',
  requireAuth,
  [body('name').optional().trim().isLength({ min: 2, max: 120 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const allowed = ['name', 'department', 'jobTitle', 'phone', 'themePreference', 'notificationPreferences'];
      for (const field of allowed) {
        if (req.body[field] !== undefined) {
          req.user[field] = req.body[field];
        }
      }
      await req.user.save();

      await recordAudit({
        req,
        user: req.user,
        category: 'USER_ACTIVITY',
        activityType: 'PROFILE_UPDATED',
        description: `Updated personal profile and preferences`,
        status: 'SUCCESS',
      });

      res.json({ user: sanitizeUser(req.user) });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/change-password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user._id).select('+password');
      const ok = await user.comparePassword(req.body.currentPassword);
      if (!ok) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
      user.password = req.body.newPassword;
      await user.save();

      await recordAudit({
        req,
        user,
        category: 'AUTH',
        activityType: 'PASSWORD_CHANGED',
        description: 'User changed their account password',
        status: 'SUCCESS',
      });

      res.json({ message: 'Password updated successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/sessions', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const sessions = await UserSession.find({})
      .populate('user', 'name email userCode role')
      .sort({ lastActivityAt: -1 })
      .limit(50);
    res.json({ sessions, currentSessionId: _req.sessionId });
  } catch (err) {
    next(err);
  }
});

router.delete('/sessions/:sessionId', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const session = await UserSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    session.isActive = false;
    session.revokedAt = new Date();
    await session.save();

    await recordAudit({
      req,
      user: req.user,
      category: req.user.role === 'ADMIN' ? 'ADMIN_ACTIVITY' : 'AUTH',
      activityType: 'SESSION_REVOKED',
      description: `Revoked session ${session.sessionId}`,
      status: 'SUCCESS',
    });

    res.json({ message: 'Session revoked.' });
  } catch (err) {
    next(err);
  }
});

export default router;
