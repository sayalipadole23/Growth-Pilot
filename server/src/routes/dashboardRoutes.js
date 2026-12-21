import express from 'express';
import User from '../models/User.js';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import Client from '../models/Client.js';
import File from '../models/File.js';
import Task from '../models/Task.js';
import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { MONTH_NAMES } from '../services/workspaceBootstrap.js';

const router = express.Router();
router.use(requireAuth);

router.get('/admin', requireAdmin, async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const month = req.query.month ? Number(req.query.month) : null;
    const { startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.createdAt.$lte = end;
      }
    } else if (month) {
      dateFilter.year = year;
      dateFilter.month = month;
    }

    const [
      totalUsers,
      activeUsers,
      totalProjects,
      activeProjects,
      completedProjects,
      pendingProjects,
      totalClients,
      totalFiles,
      recentLogins,
      recentFiles,
      recentClients,
      securityAlerts,
      projectMonthlyAgg,
      fileMonthlyAgg,
      userOverview,
      teamMembers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Project.countDocuments(dateFilter),
      Project.countDocuments({ ...dateFilter, status: { $in: ['In Progress', 'Under Review'] } }),
      Project.countDocuments({ ...dateFilter, status: 'Completed' }),
      Project.countDocuments({ ...dateFilter, status: 'Pending' }),
      Client.countDocuments(dateFilter.createdAt ? { createdAt: dateFilter.createdAt } : {}),
      File.countDocuments(dateFilter),
      AuditLog.find({ activityType: { $in: ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGIN_LOCKED'] } })
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      File.find().populate('uploadedBy', 'name userCode').sort({ createdAt: -1 }).limit(6).lean(),
      Client.find().sort({ createdAt: -1 }).limit(5).lean(),
      AuditLog.find({ $or: [{ isSuspicious: true }, { status: 'FAILURE' }, { status: 'ALERT' }] })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Project.aggregate([
        { $match: { year } },
        {
          $group: {
            _id: '$month',
            projects: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          },
        },
      ]),
      File.aggregate([
        { $match: { year } },
        { $group: { _id: '$month', files: { $sum: 1 } } },
      ]),
      User.find().select('name userCode role lastLogin isActive').sort({ lastLogin: -1 }).limit(6).lean(),
      User.find({ isActive: true }).select('name userCode email role department jobTitle lastLogin isActive').sort({ role: 1, name: 1 }).lean(),
    ]);

    const projectByMonth = new Map(projectMonthlyAgg.map((r) => [r._id, r]));
    const fileByMonth = new Map(fileMonthlyAgg.map((r) => [r._id, r.files]));

    const monthlyAnalytics = MONTH_NAMES.map((mName, idx) => {
      const m = idx + 1;
      const pStats = projectByMonth.get(m);
      return {
        month: mName.slice(0, 3),
        monthNumber: m,
        projects: pStats?.projects || 0,
        completed: pStats?.completed || 0,
        files: fileByMonth.get(m) || 0,
      };
    });

    res.json({
      stats: {
        totalUsers,
        activeUsers,
        totalProjects,
        activeProjects,
        completedProjects,
        pendingProjects,
        totalClients,
        totalFiles,
      },
      monthlyAnalytics,
      completionBreakdown: [
        { name: 'Completed', value: completedProjects, color: '#10B981' },
        { name: 'Active', value: activeProjects, color: '#2563EB' },
        { name: 'Pending', value: pendingProjects, color: '#F59E0B' },
      ],
      userOverview,
      teamMembers,
      recentLogins,
      recentFiles,
      recentClients,
      securityAlerts,
    });
  } catch (err) {
    next(err);
  }
});

async function buildMemberDashboard(targetUser, includeNotifications = false) {
  const memberships = await ProjectMember.find({ user: targetUser._id }).select('project').lean();
  const memberProjectIds = memberships.map((m) => m.project);

  const projectFilter = {
    $or: [{ owner: targetUser._id }, { _id: { $in: memberProjectIds } }],
  };

  const myProjects = await Project.find(projectFilter).sort({ updatedAt: -1 }).lean();
  const myProjectIds = myProjects.map((p) => p._id);

  const docFilter =
    targetUser.role === 'ADMIN'
      ? { uploadedBy: targetUser._id }
      : {
          $or: [
            { uploadedBy: targetUser._id },
            { project: { $in: myProjectIds } },
            { assignedUsers: targetUser._id },
            { isPublicToUsers: true },
          ],
        };

  const [pendingTasks, completedTasks, recentActivities, recentDocuments, yearUploadedFiles, notifications, teamMembers] = await Promise.all([
    Task.find({ assignedTo: targetUser._id, status: { $ne: 'Completed' } }).sort({ dueDate: 1 }).limit(12).lean(),
    Task.find({ assignedTo: targetUser._id, status: 'Completed' }).sort({ updatedAt: -1 }).limit(12).lean(),
    AuditLog.find({ user: targetUser._id }).sort({ createdAt: -1 }).limit(10).lean(),
    File.find(docFilter)
      .populate('uploadedBy', 'name userCode')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    File.find({ ...docFilter, year: new Date().getFullYear() })
      .select('month')
      .lean(),
    includeNotifications
      ? Notification.find({ recipient: targetUser._id }).sort({ createdAt: -1 }).limit(6).lean()
      : Promise.resolve([]),
    User.find({ isActive: true })
      .select('name userCode email role department jobTitle lastLogin')
      .sort({ role: 1, name: 1 })
      .lean(),
  ]);

  const year = new Date().getFullYear();
  const monthlySummary = MONTH_NAMES.map((mName, idx) => {
    const m = idx + 1;
    return {
      month: mName.slice(0, 3),
      projects: myProjects.filter((p) => p.year === year && p.month === m).length,
      documents: yearUploadedFiles.filter((d) => d.month === m).length,
    };
  });

  return {
    member: {
      _id: targetUser._id,
      userCode: targetUser.userCode,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      department: targetUser.department,
      jobTitle: targetUser.jobTitle,
    },
    stats: {
      myTotalProjects: myProjects.length,
      activeProjects: myProjects.filter((p) => ['In Progress', 'Under Review'].includes(p.status)).length,
      completedProjects: myProjects.filter((p) => p.status === 'Completed').length,
      pendingTasks: pendingTasks.length,
      completedTasks: completedTasks.length,
    },
    myProjects: myProjects.slice(0, 8),
    projectDeadlines: myProjects.filter((p) => p.deadline && p.status !== 'Completed').slice(0, 5),
    pendingTasks,
    completedTasks,
    recentActivities,
    recentDocuments,
    monthlySummary,
    notifications,
    teamMembers,
  };
}

router.get('/user', async (req, res, next) => {
  try {
    const payload = await buildMemberDashboard(req.user, true);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

router.get('/member/:userId', async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.userId).lean();
    if (!targetUser || !targetUser.isActive) {
      return res.status(404).json({ message: 'Team member not found.' });
    }
    const payload = await buildMemberDashboard(targetUser, false);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

export default router;
