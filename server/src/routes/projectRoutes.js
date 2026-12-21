import express from 'express';
import { body } from 'express-validator';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import Folder from '../models/Folder.js';
import File from '../models/File.js';
import MonthlyRecord from '../models/MonthlyRecord.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { recordAudit } from '../utils/auditLogger.js';
import { notifyUsers } from '../services/notificationService.js';
import { deleteStoredFile } from '../services/storageService.js';

const router = express.Router();
router.use(requireAuth);

const PROJECT_SUBFOLDERS = ['Source Code', 'Documentation', 'Screenshots', 'Reports'];

async function canAccessProject(user, projectId) {
  if (user.role === 'ADMIN') return true;
  const project = await Project.findById(projectId);
  if (!project) return false;
  if (String(project.owner) === String(user._id)) return true;
  const member = await ProjectMember.findOne({ project: projectId, user: user._id });
  return Boolean(member);
}

router.get('/', async (req, res, next) => {
  try {
    const { status = '', search = '', scope = 'mine' } = req.query;
    let filter = {};
    if (req.user.role !== 'ADMIN' || scope !== 'all') {
      const memberships = await ProjectMember.find({ user: req.user._id }).select('project').lean();
      const ids = memberships.map((m) => m.project);
      filter = { $or: [{ owner: req.user._id }, { _id: { $in: ids } }] };
    }
    if (status) filter.status = status;
    if (search) {
      const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = new RegExp(escaped, 'i');
    }

    const projects = await Project.find(filter)
      .populate('owner', 'name email userCode')
      .populate('client', 'companyName clientName')
      .sort({ updatedAt: -1 });

    const memberships = await ProjectMember.find({ project: { $in: projects.map((p) => p._id) } })
      .populate('user', 'name email userCode role');

    const memberMap = {};
    for (const m of memberships) {
      const pid = String(m.project);
      if (!memberMap[pid]) memberMap[pid] = [];
      if (m.user) memberMap[pid].push({ ...m.user.toObject(), accessRole: m.accessRole });
    }

    res.json({
      projects: projects.map((p) => ({
        ...p.toObject(),
        members: memberMap[String(p._id)] || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAdmin,
  [body('name').trim().isLength({ min: 2, max: 160 }).withMessage('Project name is required')],
  validateRequest,
  async (req, res, next) => {
    try {
      const { name, description, status = 'Pending', priority = 'Medium', visibility = 'team', deadline, workDate, memberIds = [], clientId = null } = req.body;

      const project = await Project.create({
        name,
        description: description || '',
        status,
        priority,
        visibility,
        owner: req.user._id,
        client: clientId || null,
        deadline: deadline || null,
        workDate: workDate || new Date(),
      });

      const rootFolder = await Folder.create({
        name: project.name,
        section: 'My Projects',
        parent: null,
        project: project._id,
        owner: req.user._id,
        assignedUsers: memberIds,
      });

      await Folder.insertMany(
        PROJECT_SUBFOLDERS.map((sub) => ({
          name: sub,
          section: 'My Projects',
          parent: rootFolder._id,
          project: project._id,
          owner: req.user._id,
          assignedUsers: memberIds,
        }))
      );

      project.rootFolder = rootFolder._id;
      await project.save();

      await ProjectMember.create({
        project: project._id,
        user: req.user._id,
        accessRole: 'OWNER',
        assignedBy: req.user._id,
      });

      const extraMembers = [...new Set(memberIds.map(String))].filter((id) => id !== String(req.user._id));
      if (extraMembers.length) {
        await ProjectMember.insertMany(
          extraMembers.map((uid) => ({
            project: project._id,
            user: uid,
            accessRole: 'EDITOR',
            assignedBy: req.user._id,
          }))
        );
        await notifyUsers({
          recipientIds: extraMembers,
          senderId: req.user._id,
          type: 'PROJECT_ASSIGNED',
          title: `New Project Assigned: ${project.name}`,
          message: `${req.user.name} assigned you to project "${project.name}".`,
          link: '/repository',
        });
      }

      await MonthlyRecord.create({
        recordType: 'MILESTONE',
        title: `Project Created: ${project.name}`,
        summary: project.description || 'Project initialized in workspace.',
        workDate: project.workDate,
        project: project._id,
        createdBy: req.user._id,
      });

      await recordAudit({
        req,
        user: req.user,
        category: req.user.role === 'ADMIN' ? 'ADMIN_ACTIVITY' : 'USER_ACTIVITY',
        activityType: 'PROJECT_CREATED',
        description: `Created project "${project.name}"`,
        status: 'SUCCESS',
      });

      res.status(201).json({ project });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/:id', async (req, res, next) => {
  try {
    const allowed = await canAccessProject(req.user, req.params.id);
    if (!allowed) return res.status(403).json({ message: 'Forbidden: no access to this project.' });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found.' });

    const prevStatus = project.status;
    const { name, description, status, progress, priority, deadline, memberIds } = req.body;
    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (status !== undefined) project.status = status;
    if (progress !== undefined) project.progress = Number(progress);
    if (priority !== undefined) project.priority = priority;
    if (deadline !== undefined) project.deadline = deadline;
    await project.save();

    if (Array.isArray(memberIds) && (req.user.role === 'ADMIN' || String(project.owner) === String(req.user._id))) {
      for (const uid of memberIds) {
        await ProjectMember.findOneAndUpdate(
          { project: project._id, user: uid },
          { $setOnInsert: { project: project._id, user: uid, accessRole: 'EDITOR', assignedBy: req.user._id } },
          { upsert: true }
        );
      }
      await notifyUsers({
        recipientIds: memberIds,
        senderId: req.user._id,
        type: 'PROJECT_ASSIGNED',
        title: `Project Assignment Updated: ${project.name}`,
        message: `You have access to project "${project.name}".`,
        link: '/repository',
      });
    }

    if (prevStatus !== project.status) {
      const members = await ProjectMember.find({ project: project._id }).select('user');
      await notifyUsers({
        recipientIds: members.map((m) => m.user),
        senderId: req.user._id,
        type: 'STATUS_CHANGED',
        title: `Project Status Updated: ${project.name}`,
        message: `Status changed from ${prevStatus} to ${project.status}.`,
        link: '/repository',
      });
    }

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'PROJECT_UPDATED',
      description: `Updated project "${project.name}" (Status: ${project.status}, Progress: ${project.progress}%)`,
      status: 'SUCCESS',
    });

    res.json({ project });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    if (req.user.role !== 'ADMIN' && String(project.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the project owner or Admin can delete this project.' });
    }

    const files = await File.find({ project: project._id });
    for (const f of files) {
      await deleteStoredFile(f);
    }
    await File.deleteMany({ project: project._id });
    await Folder.deleteMany({ project: project._id });
    await ProjectMember.deleteMany({ project: project._id });
    await project.deleteOne();

    await recordAudit({
      req,
      user: req.user,
      category: req.user.role === 'ADMIN' ? 'ADMIN_ACTIVITY' : 'USER_ACTIVITY',
      activityType: 'PROJECT_DELETED',
      description: `Deleted project "${project.name}"`,
      status: 'SUCCESS',
    });

    res.json({ message: 'Project deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
