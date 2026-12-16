import express from 'express';
import Project from '../models/Project.js';
import Client from '../models/Client.js';
import AdminUpload from '../models/AdminUpload.js';
import ActivityLog from '../models/ActivityLog.js';
import { authenticate } from '../middleware/auth.js';
import { MONTHS } from '../utils/dateHelpers.js';

const router = express.Router();
router.use(authenticate);

router.get('/monthly', async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const year = Number(req.query.year) || new Date().getFullYear();
    const month = req.query.month && req.query.month !== 'All' ? req.query.month : null;

    const projectFilter = { year };
    if (month) projectFilter.month = month;
    if (!isAdmin) {
      projectFilter.$or = [{ assignedTo: req.user._id }, { createdBy: req.user._id }];
    }

    const yearProjectFilter = { year };
    if (!isAdmin) {
      yearProjectFilter.$or = [{ assignedTo: req.user._id }, { createdBy: req.user._id }];
    }

    const clientFilter = { onboardedYear: year };
    if (month) clientFilter.onboardedMonth = month;
    if (!isAdmin) clientFilter.assignedTo = req.user._id;

    const uploadFilter = { year };
    if (month) uploadFilter.month = month;
    if (!isAdmin) uploadFilter.sharedWith = req.user._id;

    const actFilter = { year };
    if (month) actFilter.month = month;
    if (!isAdmin) actFilter.user = req.user._id;

    const [projects, yearProjects, clients, adminUploadsCount, userActivitiesCount] =
      await Promise.all([
        Project.find(projectFilter).populate('assignedTo', 'name email').sort({ createdAt: -1 }),
        Project.find(yearProjectFilter).select('month status'),
        Client.find(clientFilter).sort({ createdAt: -1 }),
        AdminUpload.countDocuments(uploadFilter),
        ActivityLog.countDocuments(actFilter),
      ]);

    const completedProjects = projects.filter((p) => p.status === 'Completed').length;
    const pendingProjects = projects.filter((p) => p.status === 'Pending').length;
    const inProgressProjects = projects.filter((p) => p.status === 'In Progress').length;

    const monthlyChart = MONTHS.map((m) => {
      const mList = yearProjects.filter((p) => p.month === m);
      return {
        month: m.slice(0, 3),
        created: mList.length,
        completed: mList.filter((p) => p.status === 'Completed').length,
        pending: mList.filter((p) => p.status === 'Pending').length,
      };
    });

    // User-wise project statistics
    const userMap = new Map();
    projects.forEach((p) => {
      const uid = p.assignedTo?._id ? String(p.assignedTo._id) : 'unassigned';
      const name = p.assignedTo?.name || 'Unassigned';
      if (!userMap.has(uid)) {
        userMap.set(uid, { userId: uid, name, total: 0, completed: 0, inProgress: 0, pending: 0 });
      }
      const entry = userMap.get(uid);
      entry.total += 1;
      if (p.status === 'Completed') entry.completed += 1;
      else if (p.status === 'In Progress') entry.inProgress += 1;
      else entry.pending += 1;
    });

    res.json({
      year,
      month: month || 'All',
      summary: {
        projectsCreated: projects.length,
        completedProjects,
        pendingProjects,
        inProgressProjects,
        clientOnboardings: clients.length,
        adminUploads: adminUploadsCount,
        userActivities: userActivitiesCount,
      },
      monthlyChart,
      userStats: Array.from(userMap.values()),
      projects,
      clients,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
