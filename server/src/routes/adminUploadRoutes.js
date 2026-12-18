import path from 'node:path';
import express from 'express';
import File from '../models/File.js';
import Folder from '../models/Folder.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { saveUploadedFile, deleteStoredFile } from '../services/storageService.js';
import { recordAudit } from '../utils/auditLogger.js';
import { notifyUsers } from '../services/notificationService.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { category = '', month = '', search = '' } = req.query;
    const filter = { section: 'Admin Resources' };

    if (category) filter.category = category;
    if (month) filter.month = Number(month);
    if (search) {
      const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.originalName = new RegExp(escaped, 'i');
    }

    if (req.user.role !== 'ADMIN') {
      filter.$or = [{ isPublicToUsers: true }, { assignedUsers: req.user._id }];
    }

    const resources = await File.find(filter)
      .populate('uploadedBy', 'name email userCode')
      .populate('assignedUsers', 'name email userCode')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ resources });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, uploadMiddleware.array('files', 10), async (req, res, next) => {
  try {
    if (!req.files?.length) return res.status(400).json({ message: 'Select at least one resource file.' });

    const {
      category = 'Documents',
      workDate = new Date().toISOString(),
      assignedUsers = '[]',
      isPublicToUsers = 'false',
    } = req.body;

    let parsedUsers = [];
    try {
      parsedUsers = Array.isArray(assignedUsers) ? assignedUsers : JSON.parse(assignedUsers);
    } catch {
      parsedUsers = [];
    }

    const folder = await Folder.findOne({ section: 'Admin Resources', name: category }) ||
      await Folder.findOne({ section: 'Admin Resources', parent: null });

    const parsedWorkDate = new Date(workDate);
    const publicFlag = isPublicToUsers === 'true' || isPublicToUsers === true;

    const created = await Promise.all(
      req.files.map(async (f) => {
        const stored = await saveUploadedFile(f);
        const ext = path.extname(f.originalname).toLowerCase().replace('.', '');
        return File.create({
          originalName: f.originalname,
          storedName: stored.storedName,
          mimeType: f.mimetype,
          extension: ext,
          size: f.size,
          storageProvider: stored.storageProvider,
          url: stored.url,
          publicId: stored.publicId,
          section: 'Admin Resources',
          category,
          folder: folder?._id || null,
          uploadedBy: req.user._id,
          assignedUsers: parsedUsers,
          isPublicToUsers: publicFlag,
          workDate: parsedWorkDate,
        });
      })
    );

    if (parsedUsers.length) {
      await notifyUsers({
        recipientIds: parsedUsers,
        senderId: req.user._id,
        type: 'FILE_UPLOADED',
        title: `New Admin Resource (${category})`,
        message: `${req.user.name} shared ${created.length} resource file(s) with you.`,
        link: '/admin/uploads',
      });
    }

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'ADMIN_RESOURCE_UPLOADED',
      description: `Admin uploaded ${created.map((c) => c.originalName).join(', ')} under ${category}`,
      status: 'SUCCESS',
    });

    res.status(201).json({ resources: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/permissions', requireAdmin, async (req, res, next) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'Resource not found.' });

    if (req.body.assignedUsers !== undefined) file.assignedUsers = req.body.assignedUsers;
    if (req.body.isPublicToUsers !== undefined) file.isPublicToUsers = Boolean(req.body.isPublicToUsers);
    await file.save();

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'PERMISSION_UPDATED',
      description: `Updated resource access permissions for "${file.originalName}"`,
      status: 'SUCCESS',
    });

    res.json({ resource: file });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'Resource not found.' });
    await deleteStoredFile(file);
    await file.deleteOne();

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'ADMIN_RESOURCE_DELETED',
      description: `Deleted Admin Resource "${file.originalName}"`,
      status: 'SUCCESS',
    });

    res.json({ message: 'Resource deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
