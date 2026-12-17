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
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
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
      yearProjects,
      yearFiles,
      userOverview,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Project.countDocuments(dateFilter.year ? { year: dateFilter.year, month: dateFilter.month } : {}),
      Project.countDocuments({ status: { $in: ['In Progress', 'Under Review'] } }),
      Project.countDocuments({ status: 'Completed' }),
      Project.countDocuments({ status: 'Pending' }),
      Client.countDocuments(),
      File.countDocuments(dateFilter.year ? { year: dateFilter.year, month: dateFilter.month } : {}),
      AuditLog.find({ activityType: { $in: ['LOGIN_SUCCESS', 'LOGIN_FAILED'] } })
        .sort({ createdAt: -1 })
        .limit(8),
      File.find().populate('uploadedBy', 'name userCode').sort({ createdAt: -1 }).limit(6),
      Client.find().sort({ createdAt: -1 }).limit(5),
      AuditLog.find({ $or: [{ isSuspicious: true }, { status: 'FAILURE' }, { status: 'ALERT' }] })
        .sort({ createdAt: -1 })
        .limit(6),
      Project.find({ year }),
      File.find({ year }),
      User.find().select('name userCode role lastLogin isActive').sort({ lastLogin: -1 }).limit(6),
    ]);

    const monthlyAnalytics = MONTH_NAMES.map((mName, idx) => {
      const m = idx + 1;
      return {
        month: mName.slice(0, 3),
        monthNumber: m,
        projects: yearProjects.filter((p) => p.month === m).length,
        completed: yearProjects.filter((p) => p.month === m && p.status === 'Completed').length,
        files: yearFiles.filter((f) => f.month === m).length,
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
      recentLogins,
      recentFiles,
      recentClients,
      securityAlerts,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/user', async (req, res, next) => {
  try {
    const memberships = await ProjectMember.find({ user: req.user._id }).select('project');
    const memberProjectIds = memberships.map((m) => m.project);

    const projectFilter = {
      $or: [{ owner: req.user._id }, { _id: { $in: memberProjectIds } }],
    };

    const myProjects = await Project.find(projectFilter).sort({ updatedAt: -1 });
    const myProjectIds = myProjects.map((p) => p._id);

    const [pendingTasks, recentActivities, recentDocuments, notifications] = await Promise.all([
      Task.find({ assignedTo: req.user._id, status: { $ne: 'Completed' } }).sort({ dueDate: 1 }).limit(8),
      AuditLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(8),
      File.find({
        $or: [
          { uploadedBy: req.user._id },
          { project: { $in: myProjectIds } },
          { assignedUsers: req.user._id },
          { isPublicToUsers: true },
        ],
      })
        .populate('uploadedBy', 'name')
        .sort({ createdAt: -1 })
        .limit(6),
      Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(6),
    ]);

    const year = new Date().getFullYear();
    const monthlySummary = MONTH_NAMES.map((mName, idx) => {
      const m = idx + 1;
      return {
        month: mName.slice(0, 3),
        projects: myProjects.filter((p) => p.year === year && p.month === m).length,
        documents: recentDocuments.filter((d) => d.year === year && d.month === m).length,
      };
    });

    res.json({
      stats: {
        myTotalProjects: myProjects.length,
        activeProjects: myProjects.filter((p) => ['In Progress', 'Under Review'].includes(p.status)).length,
        completedProjects: myProjects.filter((p) => p.status === 'Completed').length,
        pendingTasks: pendingTasks.length,
      },
      projectDeadlines: myProjects.filter((p) => p.deadline && p.status !== 'Completed').slice(0, 5),
      pendingTasks,
      recentActivities,
      recentDocuments,
      monthlySummary,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
