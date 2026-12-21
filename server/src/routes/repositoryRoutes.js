import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import Folder from '../models/Folder.js';
import File from '../models/File.js';
import ProjectMember from '../models/ProjectMember.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { saveUploadedFile, deleteStoredFile, getLocalFilePath } from '../services/storageService.js';
import { recordAudit } from '../utils/auditLogger.js';
import { notifyUsers } from '../services/notificationService.js';

const router = express.Router();
router.use(requireAuth);

async function getAccessibleProjectIds(user) {
  if (user.role === 'ADMIN') return null;
  const memberships = await ProjectMember.find({ user: user._id }).select('project');
  return memberships.map((m) => m.project);
}

async function canAccessFolder(user, folder) {
  if (user.role === 'ADMIN') return true;
  if (String(folder.owner) === String(user._id)) return true;
  if (folder.isPublicToUsers) return true;
  if (folder.assignedUsers?.some((u) => String(u) === String(user._id))) return true;
  if (folder.project) {
    const member = await ProjectMember.findOne({ project: folder.project, user: user._id });
    if (member) return true;
  }
  return false;
}

async function canAccessFile(user, file) {
  if (user.role === 'ADMIN') return true;
  if (String(file.uploadedBy) === String(user._id)) return true;
  if (file.isPublicToUsers) return true;
  if (file.assignedUsers?.some((u) => String(u) === String(user._id))) return true;
  if (file.project) {
    const member = await ProjectMember.findOne({ project: file.project, user: user._id });
    if (member) return true;
  }
  return false;
}

router.get('/browse', async (req, res, next) => {
  try {
    const {
      section = 'My Projects',
      folderId = '',
      search = '',
      fileType = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      scope = 'mine',
    } = req.query;

    // Scope repository items to the signed-in member's own/assigned work unless explicitly viewing all
    const targetUserId = req.user._id;
    const memberships = await ProjectMember.find({ user: targetUserId }).select('project').lean();
    const projectIds = memberships.map((m) => m.project);

    const folderFilter = { section };
    if (folderId) {
      folderFilter.parent = folderId;
    } else if (!search) {
      folderFilter.parent = null;
    }

    if (req.user.role !== 'ADMIN' || scope !== 'all') {
      folderFilter.$or = [
        { owner: targetUserId },
        { isPublicToUsers: true },
        { isSystem: true },
        { assignedUsers: targetUserId },
        ...(projectIds?.length ? [{ project: { $in: projectIds } }] : []),
      ];
    }

    const folders = await Folder.find(folderFilter).sort({ name: 1 });

    const fileFilter = { section };
    if (folderId) {
      fileFilter.folder = folderId;
    } else if (!search) {
      fileFilter.folder = null;
    }
    if (search) {
      const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      fileFilter.originalName = new RegExp(escaped, 'i');
    }
    if (fileType) fileFilter.extension = fileType.toLowerCase().replace('.', '');

    if (req.user.role !== 'ADMIN' || scope !== 'all') {
      fileFilter.$or = [
        { uploadedBy: targetUserId },
        { isPublicToUsers: true },
        { assignedUsers: targetUserId },
        ...(projectIds?.length ? [{ project: { $in: projectIds } }] : []),
      ];
    }

    const sortDir = sortOrder === 'asc' ? 1 : -1;
    const sortMap = {
      name: { originalName: sortDir },
      date: { createdAt: sortDir },
      createdAt: { createdAt: sortDir },
      type: { extension: sortDir },
      size: { size: sortDir },
    };

    const files = await File.find(fileFilter)
      .populate('uploadedBy', 'name email userCode')
      .populate('folder', 'name')
      .sort(sortMap[sortBy] || { createdAt: -1 });

    // Breadcrumbs
    const breadcrumbs = [];
    let currId = folderId || null;
    while (currId) {
      const f = await Folder.findById(currId).select('name parent section');
      if (!f) break;
      breadcrumbs.unshift({ _id: f._id, name: f.name });
      currId = f.parent;
    }

    res.json({ folders, files, breadcrumbs, section });
  } catch (err) {
    next(err);
  }
});

router.post('/folders', requireAdmin, async (req, res, next) => {
  try {
    const { name, section = 'My Projects', parentId = null, projectId = null } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Folder name is required.' });

    let resolvedProjectId = projectId;
    if (parentId) {
      const parentFolder = await Folder.findById(parentId);
      if (!parentFolder) return res.status(404).json({ message: 'Parent folder not found.' });
      if (!(await canAccessFolder(req.user, parentFolder))) {
        return res.status(403).json({ message: 'Forbidden: no access to parent folder.' });
      }
      resolvedProjectId = resolvedProjectId || parentFolder.project;
    }

    const folder = await Folder.create({
      name: name.trim(),
      section,
      parent: parentId || null,
      project: resolvedProjectId || null,
      owner: req.user._id,
      isPublicToUsers: section === 'Admin Resources' && req.user.role === 'ADMIN',
    });

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'FOLDER_CREATED',
      description: `Created folder "${folder.name}" in ${section}`,
      status: 'SUCCESS',
    });

    res.status(201).json({ folder });
  } catch (err) {
    next(err);
  }
});

router.patch('/folders/:id', requireAdmin, async (req, res, next) => {
  try {
    const folder = await Folder.findById(req.params.id);
    if (!folder) return res.status(404).json({ message: 'Folder not found.' });
    if (req.user.role !== 'ADMIN' && String(folder.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only folder owner or Admin can rename this folder.' });
    }
    if (req.body.name?.trim()) {
      const oldName = folder.name;
      folder.name = req.body.name.trim();
      await folder.save();
      await recordAudit({
        req,
        user: req.user,
        category: 'USER_ACTIVITY',
        activityType: 'FOLDER_RENAMED',
        description: `Renamed folder "${oldName}" to "${folder.name}"`,
        status: 'SUCCESS',
      });
    }
    res.json({ folder });
  } catch (err) {
    next(err);
  }
});

router.delete('/folders/:id', requireAdmin, async (req, res, next) => {
  try {
    const folder = await Folder.findById(req.params.id);
    if (!folder) return res.status(404).json({ message: 'Folder not found.' });
    if (folder.isSystem) return res.status(400).json({ message: 'System workspace folders cannot be deleted.' });
    if (req.user.role !== 'ADMIN' && String(folder.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const files = await File.find({ folder: folder._id });
    for (const f of files) await deleteStoredFile(f);
    await File.deleteMany({ folder: folder._id });
    await Folder.deleteMany({ parent: folder._id });
    await folder.deleteOne();

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'FOLDER_DELETED',
      description: `Deleted folder "${folder.name}"`,
      status: 'SUCCESS',
    });

    res.json({ message: 'Folder deleted.' });
  } catch (err) {
    next(err);
  }
});

router.post('/files/upload', requireAdmin, uploadMiddleware.array('files', 10), async (req, res, next) => {
  try {
    if (!req.files?.length) {
      return res.status(400).json({ message: 'Please select at least one file to upload.' });
    }

    const {
      section = 'My Projects',
      folderId = null,
      projectId = null,
      clientId = null,
      category = 'General',
      workDate = new Date().toISOString(),
      assignedUsers = '[]',
      isPublicToUsers = 'false',
    } = req.body;

    let folderDoc = null;
    if (folderId) {
      folderDoc = await Folder.findById(folderId);
      if (!folderDoc) return res.status(404).json({ message: 'Destination folder not found.' });
      if (!(await canAccessFolder(req.user, folderDoc))) {
        return res.status(403).json({ message: 'Forbidden: cannot upload to this folder.' });
      }
    }

    let parsedAssigned = [];
    try {
      parsedAssigned = Array.isArray(assignedUsers) ? assignedUsers : JSON.parse(assignedUsers);
    } catch {
      parsedAssigned = [];
    }

    const createdFiles = [];
    for (const f of req.files) {
      const stored = await saveUploadedFile(f);
      const ext = path.extname(f.originalname).toLowerCase().replace('.', '');
      const doc = await File.create({
        originalName: f.originalname,
        storedName: stored.storedName,
        mimeType: f.mimetype,
        extension: ext,
        size: f.size,
        storageProvider: stored.storageProvider,
        url: stored.url,
        publicId: stored.publicId,
        section: folderDoc?.section || section,
        category,
        folder: folderDoc?._id || null,
        project: projectId || folderDoc?.project || null,
        client: clientId || folderDoc?.client || null,
        uploadedBy: req.user._id,
        assignedUsers: parsedAssigned,
        isPublicToUsers: isPublicToUsers === 'true' || isPublicToUsers === true,
        workDate: new Date(workDate),
      });
      createdFiles.push(doc);
    }

    if (parsedAssigned.length) {
      await notifyUsers({
        recipientIds: parsedAssigned,
        senderId: req.user._id,
        type: 'FILE_UPLOADED',
        title: 'New Workspace File Shared',
        message: `${req.user.name} uploaded ${createdFiles.length} file(s) to ${folderDoc?.section || section}.`,
        link: '/repository',
      });
    }

    await recordAudit({
      req,
      user: req.user,
      category: req.user.role === 'ADMIN' ? 'ADMIN_ACTIVITY' : 'USER_ACTIVITY',
      activityType: 'FILE_UPLOADED',
      description: `Uploaded ${createdFiles.map((c) => c.originalName).join(', ')}`,
      status: 'SUCCESS',
    });

    res.status(201).json({ files: createdFiles });
  } catch (err) {
    next(err);
  }
});

router.patch('/files/:id', requireAdmin, async (req, res, next) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found.' });
    if (req.user.role !== 'ADMIN' && String(file.uploadedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (req.body.name?.trim()) {
      file.originalName = req.body.name.trim();
      await file.save();
    }
    res.json({ file });
  } catch (err) {
    next(err);
  }
});

router.delete('/files/:id', requireAdmin, async (req, res, next) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found.' });
    if (req.user.role !== 'ADMIN' && String(file.uploadedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Forbidden: only uploader or Admin can delete this file.' });
    }

    await deleteStoredFile(file);
    await file.deleteOne();

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'FILE_DELETED',
      description: `Deleted file "${file.originalName}"`,
      status: 'SUCCESS',
    });

    res.json({ message: 'File deleted.' });
  } catch (err) {
    next(err);
  }
});

router.get('/files/:id/download', async (req, res, next) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found.' });
    if (!(await canAccessFile(req.user, file))) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to download this file.' });
    }

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'FILE_DOWNLOADED',
      description: `Downloaded file "${file.originalName}"`,
      status: 'SUCCESS',
    });

    if (file.storageProvider === 'cloudinary') {
      return res.redirect(file.url);
    }

    const diskPath = getLocalFilePath(file.storedName);
    if (!fs.existsSync(diskPath)) {
      return res.status(404).json({ message: 'File binary missing from storage.' });
    }
    res.download(diskPath, file.originalName);
  } catch (err) {
    next(err);
  }
});

export default router;
