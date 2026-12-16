import express from 'express';
import Project from '../models/Project.js';
import Client from '../models/Client.js';
import ClientRequirement from '../models/ClientRequirement.js';
import File from '../models/File.js';
import AdminUpload from '../models/AdminUpload.js';
import ActivityLog from '../models/ActivityLog.js';
import { authenticate } from '../middleware/auth.js';
import { MONTHS } from '../utils/dateHelpers.js';

const router = express.Router();
router.use(authenticate);

router.get('/overview', async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const currentYear = new Date().getFullYear();

    const projectFilter = isAdmin
      ? {}
      : { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] };
    const clientFilter = isAdmin ? {} : { assignedTo: req.user._id };
    const reqFilter = isAdmin ? { status: { $ne: 'Completed' } } : { assignedTo: req.user._id, status: { $ne: 'Completed' } };

    const [
      allScopedProjects,
      totalClients,
      pendingRequirements,
      fileCount,
      adminUploadCount,
      recentActivities,
    ] = await Promise.all([
      Project.find(projectFilter).populate('assignedTo', 'name email').sort({ createdAt: -1 }),
      Client.countDocuments(clientFilter),
      ClientRequirement.countDocuments(reqFilter),
      isAdmin ? File.countDocuments({}) : File.countDocuments({ uploadedBy: req.user._id }),
      isAdmin ? AdminUpload.countDocuments({}) : AdminUpload.countDocuments({ sharedWith: req.user._id }),
      ActivityLog.find(isAdmin ? {} : { user: req.user._id })
        .populate('user', 'name role')
        .sort({ createdAt: -1 })
        .limit(12),
    ]);

    const totalProjects = allScopedProjects.length;
    const activeProjects = allScopedProjects.filter((p) => p.status === 'In Progress').length;
    const completedProjects = allScopedProjects.filter((p) => p.status === 'Completed').length;
    const pendingProjects = allScopedProjects.filter((p) => p.status === 'Pending').length;

    const monthlyStats = MONTHS.map((m) => {
      const monthProjects = allScopedProjects.filter(
        (p) => p.year === currentYear && p.month === m
      );
      return {
        month: m.slice(0, 3),
        created: monthProjects.length,
        completed: monthProjects.filter((p) => p.status === 'Completed').length,
      };
    });

    const statusBreakdown = [
      { name: 'Pending', value: pendingProjects },
      { name: 'In Progress', value: activeProjects },
      { name: 'Completed', value: completedProjects },
    ];

    res.json({
      stats: {
        totalProjects,
        activeProjects,
        completedProjects,
        totalClients,
        pendingRequirements,
        totalFiles: fileCount + adminUploadCount,
      },
      monthlyStats,
      statusBreakdown,
      recentProjects: allScopedProjects.slice(0, 6),
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/activities', async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const mine = req.query.mine === 'true' || !isAdmin;
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const filter = mine ? { user: req.user._id } : {};
    const activities = await ActivityLog.find(filter)
      .populate('user', 'name role')
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json({ activities });
  } catch (err) {
    next(err);
  }
});

export default router;
