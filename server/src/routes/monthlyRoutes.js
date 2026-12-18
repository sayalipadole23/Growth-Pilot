import express from 'express';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import File from '../models/File.js';
import Task from '../models/Task.js';
import MonthlyRecord from '../models/MonthlyRecord.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { MONTH_NAMES } from '../services/workspaceBootstrap.js';
import { recordAudit } from '../utils/auditLogger.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const month = Number(req.query.month) || new Date().getMonth() + 1;

    let projectAccessFilter = {};
    let fileAccessFilter = {};
    let taskAccessFilter = {};
    let recordAccessFilter = {};

    if (req.user.role !== 'ADMIN') {
      const memberships = await ProjectMember.find({ user: req.user._id }).select('project');
      const projectIds = memberships.map((m) => m.project);
      projectAccessFilter = { $or: [{ owner: req.user._id }, { _id: { $in: projectIds } }] };
      fileAccessFilter = {
        $or: [
          { uploadedBy: req.user._id },
          { project: { $in: projectIds } },
          { assignedUsers: req.user._id },
          { isPublicToUsers: true },
        ],
      };
      taskAccessFilter = { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] };
      recordAccessFilter = { $or: [{ createdBy: req.user._id }, { project: { $in: projectIds } }] };
    }

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const [
      projectsCreated,
      projectsCompleted,
      uploadedFiles,
      tasks,
      monthlyRecords,
      allYearProjects,
      allYearFiles,
    ] = await Promise.all([
      Project.find({ ...projectAccessFilter, year, month }).populate('owner', 'name').sort({ workDate: -1 }),
      Project.find({
        ...projectAccessFilter,
        status: 'Completed',
        completedAt: { $gte: startOfMonth, $lte: endOfMonth },
      }).populate('owner', 'name'),
      File.find({ ...fileAccessFilter, year, month }).populate('uploadedBy', 'name').sort({ workDate: -1 }),
      Task.find({ ...taskAccessFilter, year, month }).populate('assignedTo', 'name').sort({ workDate: 1 }),
      MonthlyRecord.find({ ...recordAccessFilter, year, month }).populate('createdBy', 'name').sort({ workDate: -1 }),
      Project.find({ ...projectAccessFilter, year }),
      File.find({ ...fileAccessFilter, year }),
    ]);

    const annualChart = MONTH_NAMES.map((mName, idx) => {
      const m = idx + 1;
      return {
        month: mName.slice(0, 3),
        monthNumber: m,
        created: allYearProjects.filter((p) => p.month === m).length,
        completed: allYearProjects.filter((p) => p.month === m && p.status === 'Completed').length,
        files: allYearFiles.filter((f) => f.month === m).length,
      };
    });

    const calendarEvents = [
      ...projectsCreated.map((p) => ({ date: p.workDate, kind: 'project', title: p.name, status: p.status })),
      ...tasks.map((t) => ({ date: t.dueDate || t.workDate, kind: 'task', title: t.title, status: t.status })),
      ...monthlyRecords.map((r) => ({ date: r.workDate, kind: r.recordType.toLowerCase(), title: r.title, status: r.recordType })),
    ];

    res.json({
      year,
      month,
      monthName: MONTH_NAMES[month - 1],
      summary: {
        projectsCreatedCount: projectsCreated.length,
        projectsCompletedCount: projectsCompleted.length,
        clientActivitiesCount: monthlyRecords.filter((r) => r.recordType === 'CLIENT_ACTIVITY').length,
        uploadedFilesCount: uploadedFiles.length,
        meetingNotesCount: monthlyRecords.filter((r) => r.recordType === 'NOTE').length,
        tasksCount: tasks.length,
      },
      projectsCreated,
      projectsCompleted,
      uploadedFiles,
      tasks,
      monthlyRecords,
      calendarEvents,
      annualChart,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/records', requireAdmin, async (req, res, next) => {
  try {
    const { title, summary = '', recordType = 'NOTE', workDate = new Date().toISOString(), projectId = null, clientId = null } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'Record title is required.' });

    const record = await MonthlyRecord.create({
      recordType,
      title: title.trim(),
      summary,
      workDate: new Date(workDate),
      project: projectId || null,
      client: clientId || null,
      createdBy: req.user._id,
    });

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'MONTHLY_RECORD_CREATED',
      description: `Added monthly ${recordType} "${record.title}" for ${MONTH_NAMES[record.month - 1]} ${record.year}`,
      status: 'SUCCESS',
    });

    res.status(201).json({ record });
  } catch (err) {
    next(err);
  }
});

router.post('/tasks', async (req, res, next) => {
  try {
    const { title, description = '', priority = 'Medium', workDate = new Date().toISOString(), dueDate = null, assignedTo = null, projectId = null } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'Task title is required.' });

    const task = await Task.create({
      title: title.trim(),
      description,
      priority,
      workDate: new Date(workDate),
      dueDate: dueDate ? new Date(dueDate) : new Date(workDate),
      assignedTo: assignedTo || req.user._id,
      createdBy: req.user._id,
      project: projectId || null,
    });

    await recordAudit({
      req,
      user: req.user,
      category: req.user.role === 'ADMIN' ? 'ADMIN_ACTIVITY' : 'USER_ACTIVITY',
      activityType: 'TASK_CREATED',
      description: `Created task "${task.title}" (${task.priority} priority)`,
      status: 'SUCCESS',
    });

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

router.patch('/tasks/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    if (req.user.role !== 'ADMIN' && String(task.assignedTo) !== String(req.user._id) && String(task.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const prevStatus = task.status;
    if (req.body.status) task.status = req.body.status;
    await task.save();

    if (req.body.status && prevStatus !== task.status) {
      await recordAudit({
        req,
        user: req.user,
        category: req.user.role === 'ADMIN' ? 'ADMIN_ACTIVITY' : 'USER_ACTIVITY',
        activityType: 'TASK_STATUS_UPDATED',
        description: `Updated task "${task.title}" status: ${prevStatus} -> ${task.status}`,
        status: 'SUCCESS',
      });
    }

    res.json({ task });
  } catch (err) {
    next(err);
  }
});

export default router;
