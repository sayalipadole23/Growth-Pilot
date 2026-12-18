import express from 'express';
import AuditLog from '../models/AuditLog.js';
import User from '../models/User.js';
import UserSession from '../models/UserSession.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

function buildAuditFilter(query) {
  const {
    userId = '',
    userName = '',
    userRole = '',
    category = '',
    activityType = '',
    ipAddress = '',
    status = '',
    startDate = '',
    endDate = '',
  } = query;

  const filter = {};
  if (userId) filter.userCode = new RegExp(userId, 'i');
  if (userName) filter.userName = new RegExp(userName, 'i');
  if (userRole) filter.userRole = userRole;
  if (category) filter.category = category;
  if (activityType) filter.activityType = activityType;
  if (ipAddress) filter.ipAddress = new RegExp(ipAddress, 'i');
  if (status) filter.status = status;
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const d = new Date(endDate);
      d.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = d;
    }
  }
  return filter;
}

router.get('/summary', async (_req, res, next) => {
  try {
    const [
      totalLoginAttempts,
      successfulLogins,
      failedLoginAttempts,
      activeSessions,
      recentLogouts,
      suspiciousActivities,
      totalFailures,
      admins,
      adminAgg,
    ] = await Promise.all([
      AuditLog.countDocuments({ activityType: { $in: ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGIN_LOCKED'] } }),
      AuditLog.countDocuments({ activityType: 'LOGIN_SUCCESS' }),
      AuditLog.countDocuments({ activityType: { $in: ['LOGIN_FAILED', 'LOGIN_LOCKED'] } }),
      UserSession.countDocuments({ isActive: true, expiresAt: { $gt: new Date() } }),
      AuditLog.countDocuments({ activityType: 'LOGOUT' }),
      AuditLog.countDocuments({ isSuspicious: true }),
      AuditLog.countDocuments({ status: { $in: ['FAILURE', 'ALERT'] } }),
      User.find({ role: 'ADMIN' }).select('userCode name email lastLogin lastLoginIp isActive').sort({ createdAt: 1 }),
      AuditLog.aggregate([
        { $match: { userRole: 'ADMIN' } },
        {
          $group: {
            _id: '$userCode',
            totalActivities: { $sum: 1 },
            adminActions: {
              $sum: { $cond: [{ $eq: ['$category', 'ADMIN_ACTIVITY'] }, 1, 0] },
            },
            loginCount: {
              $sum: { $cond: [{ $eq: ['$activityType', 'LOGIN_SUCCESS'] }, 1, 0] },
            },
            failureCount: {
              $sum: { $cond: [{ $in: ['$status', ['FAILURE', 'ALERT']] }, 1, 0] },
            },
            lastActivityAt: { $max: '$createdAt' },
          },
        },
      ]),
    ]);

    const aggMap = new Map(adminAgg.map((row) => [row._id, row]));
    const perAdminStats = admins.map((adm) => {
      const stats = aggMap.get(adm.userCode) || {};
      return {
        _id: adm._id,
        userCode: adm.userCode,
        name: adm.name,
        email: adm.email,
        isActive: adm.isActive,
        lastLogin: adm.lastLogin,
        lastLoginIp: adm.lastLoginIp || '—',
        totalActivities: stats.totalActivities || 0,
        adminActions: stats.adminActions || 0,
        loginCount: stats.loginCount || 0,
        failureCount: stats.failureCount || 0,
        lastActivityAt: stats.lastActivityAt || null,
      };
    });

    res.json({
      summary: {
        totalLoginAttempts,
        successfulLogins,
        failedLoginAttempts,
        activeSessions,
        recentLogouts,
        suspiciousActivities,
        totalFailures,
      },
      perAdminStats,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/logs', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const sortDir = req.query.sortOrder === 'asc' ? 1 : -1;
    const filter = buildAuditFilter(req.query);

    const [logs, total, activityTypes] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: sortDir })
        .skip((page - 1) * limit)
        .limit(limit),
      AuditLog.countDocuments(filter),
      AuditLog.distinct('activityType'),
    ]);

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      activityTypes,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export/csv', async (req, res, next) => {
  try {
    const filter = buildAuditFilter(req.query);
    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(5000);

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Log ID',
      'User ID',
      'User Name',
      'User Role',
      'Activity Type',
      'Description',
      'IP Address',
      'Device / Browser',
      'Timestamp',
      'Status',
      'Suspicious',
    ];

    const rows = logs.map((l) =>
      [
        l.logCode,
        l.userCode,
        l.userName,
        l.userRole,
        l.activityType,
        l.description,
        l.ipAddress,
        l.deviceInfo,
        l.createdAt?.toISOString(),
        l.status,
        l.isSuspicious ? 'YES' : 'NO',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="growthpilot-audit-logs.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// Explicitly enforce immutability at HTTP route level
router.all('/logs/:id?', (_req, res) => {
  res.status(405).json({
    message: 'Audit logs are strictly immutable and cannot be modified or deleted.',
  });
});

export default router;
