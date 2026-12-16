import express from 'express';
import Project from '../models/Project.js';
import Folder from '../models/Folder.js';
import File from '../models/File.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { MONTHS, getYearMonth } from '../utils/dateHelpers.js';
import { logActivity, createNotification } from '../utils/activityLogger.js';
import { storeUploadedFile, removeStoredFile } from '../services/storageService.js';

const router = express.Router();
router.use(authenticate);

function buildScopeFilter(user, scope) {
  if (scope === 'all' && user.role === 'admin') {
    return {};
  }
  if (user.role === 'admin' && scope !== 'my') {
    return {};
  }
  return { $or: [{ assignedTo: user._id }, { createdBy: user._id }] };
}

async function ensureProjectFolder({ name, year, month, projectId, userId }) {
  return Folder.create({
    name,
    scope: 'projects',
    year,
    month,
    path: `Projects/${year}/${month}/${name}`,
    project: projectId,
    createdBy: userId,
  });
}

function canAccessProject(user, project) {
  if (user.role === 'admin') return true;
  const uid = String(user._id);
  return (
    String(project.createdBy?._id || project.createdBy) === uid ||
    String(project.assignedTo?._id || project.assignedTo) === uid
  );
}

router.get('/folders/tree', async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const filter = {
      ...buildScopeFilter(req.user, req.query.scope),
      year,
    };
    const projects = await Project.find(filter).select('month');
    const monthCounts = {};
    MONTHS.forEach((m) => {
      monthCounts[m] = 0;
    });
    projects.forEach((p) => {
      if (monthCounts[p.month] !== undefined) {
        monthCounts[p.month] += 1;
      }
    });
    res.json({ year, monthCounts });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { scope, year, month, status, search } = req.query;
    const filter = buildScopeFilter(req.user, scope);
    if (year) filter.year = Number(year);
    if (month && month !== 'All') filter.month = month;
    if (status && status !== 'All') filter.status = status;
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ name: rx }, { description: rx }, { category: rx }] },
      ];
    }

    const projects = await Project.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ projects });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .populate('notes.author', 'name role');

    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ message: 'Access denied for this project' });
    }

    const files = await File.find({ project: project._id })
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ project: { ...project.toObject(), files } });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, description, category, creationDate, assignedTo, status, client } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const { date, year, month } = getYearMonth(creationDate);
    const assignee = req.user.role === 'admin' && assignedTo ? assignedTo : req.user._id;

    const project = await Project.create({
      name: name.trim(),
      description: description || '',
      category: category || 'General',
      creationDate: date,
      year,
      month,
      assignedTo: assignee,
      createdBy: req.user._id,
      client: client || null,
      status: status || 'Pending',
      completedAt: status === 'Completed' ? new Date() : null,
    });

    const folder = await ensureProjectFolder({
      name: project.name,
      year,
      month,
      projectId: project._id,
      userId: req.user._id,
    });
    project.folder = folder._id;
    await project.save();

    await logActivity({
      userId: req.user._id,
      action: `created project "${project.name}"`,
      entityType: 'project',
      entityId: project._id,
      details: `${month} ${year}`,
    });

    if (String(assignee) !== String(req.user._id)) {
      await createNotification({
        recipient: assignee,
        sender: req.user._id,
        type: 'project_assignment',
        title: 'New Project Assigned',
        message: `You have been assigned to "${project.name}" (${month} ${year}).`,
        link: `/my-projects?project=${project._id}`,
      });
    }

    const populated = await Project.findById(project._id)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    res.status(201).json({ project: populated });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { name, description, category, creationDate, assignedTo, status } = req.body;
    const prevAssignee = String(project.assignedTo || '');

    if (name?.trim()) project.name = name.trim();
    if (description !== undefined) project.description = description;
    if (category !== undefined) project.category = category;
    if (creationDate) {
      const { date, year, month } = getYearMonth(creationDate);
      project.creationDate = date;
      project.year = year;
      project.month = month;
    }
    if (req.user.role === 'admin' && assignedTo !== undefined) {
      project.assignedTo = assignedTo || null;
    }
    if (status) {
      project.status = status;
      project.completedAt = status === 'Completed' ? new Date() : null;
    }

    await project.save();

    if (project.folder) {
      await Folder.findByIdAndUpdate(project.folder, {
        name: project.name,
        year: project.year,
        month: project.month,
        path: `Projects/${project.year}/${project.month}/${project.name}`,
      });
    }

    if (
      req.user.role === 'admin' &&
      assignedTo &&
      String(assignedTo) !== prevAssignee &&
      String(assignedTo) !== String(req.user._id)
    ) {
      await createNotification({
        recipient: assignedTo,
        sender: req.user._id,
        type: 'project_assignment',
        title: 'Project Assigned to You',
        message: `You were assigned to project "${project.name}".`,
        link: `/my-projects?project=${project._id}`,
      });
    }

    await logActivity({
      userId: req.user._id,
      action: `updated project "${project.name}"`,
      entityType: 'project',
      entityId: project._id,
      details: `Status: ${project.status}`,
    });

    const updated = await Project.findById(project._id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .populate('notes.author', 'name role');
    const files = await File.find({ project: project._id }).populate('uploadedBy', 'name');

    res.json({ project: { ...updated.toObject(), files } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/notes', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (!req.body.content?.trim()) {
      return res.status(400).json({ message: 'Note content is required' });
    }

    project.notes.unshift({ content: req.body.content.trim(), author: req.user._id });
    await project.save();

    const updated = await Project.findById(project._id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .populate('notes.author', 'name role');
    const files = await File.find({ project: project._id }).populate('uploadedBy', 'name');

    res.status(201).json({ project: { ...updated.toObject(), files } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/files', upload.array('files', 15), async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const uploaded = [];
    for (const f of req.files || []) {
      const stored = await storeUploadedFile(
        f,
        `workspace-ai/projects/${project.year}/${project.month}/${project._id}`
      );
      const doc = await File.create({
        originalName: f.originalname,
        mimeType: f.mimetype,
        size: f.size,
        url: stored.url,
        publicId: stored.publicId,
        storageProvider: stored.storageProvider,
        project: project._id,
        folder: project.folder,
        uploadedBy: req.user._id,
        year: project.year,
        month: project.month,
      });
      uploaded.push(doc);
    }

    await logActivity({
      userId: req.user._id,
      action: `uploaded ${uploaded.length} file(s) to "${project.name}"`,
      entityType: 'file',
      entityId: project._id,
    });

    res.status(201).json({ files: uploaded });
  } catch (err) {
    next(err);
  }
});

router.delete('/:projectId/files/:fileId', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    const file = await File.findOne({ _id: req.params.fileId, project: project._id });
    if (!file) return res.status(404).json({ message: 'File not found' });

    if (req.user.role !== 'admin' && String(file.uploadedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not permitted to delete this file' });
    }

    await removeStoredFile(file);
    await file.deleteOne();
    res.json({ message: 'File deleted' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (req.user.role !== 'admin' && String(project.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only admin or project creator can delete' });
    }

    const files = await File.find({ project: project._id });
    for (const f of files) {
      await removeStoredFile(f);
    }
    await File.deleteMany({ project: project._id });
    if (project.folder) await Folder.findByIdAndDelete(project.folder);
    await project.deleteOne();

    await logActivity({
      userId: req.user._id,
      action: `deleted project "${project.name}"`,
      entityType: 'project',
      entityId: project._id,
    });

    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
