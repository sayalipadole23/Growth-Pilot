import express from 'express';
import AdminUpload from '../models/AdminUpload.js';
import Folder from '../models/Folder.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { getYearMonth } from '../utils/dateHelpers.js';
import { logActivity, createNotification } from '../utils/activityLogger.js';
import { storeUploadedFile, removeStoredFile } from '../services/storageService.js';

const router = express.Router();
router.use(authenticate);

router.get('/folders', requireAdmin, async (req, res, next) => {
  try {
    const filter = { scope: 'admin_uploads' };
    if (req.query.year) filter.year = Number(req.query.year);
    const folders = await Folder.find(filter).sort({ month: 1, name: 1 });
    res.json({ folders });
  } catch (err) {
    next(err);
  }
});

router.post('/folders', requireAdmin, async (req, res, next) => {
  try {
    const { name, year, month, parentId } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Folder name is required' });

    const { year: curYear, month: curMonth } = getYearMonth();
    const targetYear = Number(year) || curYear;
    const targetMonth = month || curMonth;

    let pathPrefix = `Admin Uploads/${targetYear}/${targetMonth}`;
    if (parentId) {
      const parent = await Folder.findById(parentId);
      if (parent?.path) pathPrefix = parent.path;
    }

    const folder = await Folder.create({
      name: name.trim(),
      scope: 'admin_uploads',
      year: targetYear,
      month: targetMonth,
      parentFolder: parentId || null,
      path: `${pathPrefix}/${name.trim()}`,
      createdBy: req.user._id,
    });

    res.status(201).json({ folder });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const { year, month, folderId, search, tag } = req.query;

    const filter = isAdmin ? {} : { sharedWith: req.user._id };
    if (isAdmin && year) filter.year = Number(year);
    if (isAdmin && month && month !== 'All') filter.month = month;
    if (isAdmin && folderId && folderId !== 'All') filter.folder = folderId;
    if (tag) filter.tags = { $in: [new RegExp(tag, 'i')] };
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ originalName: rx }, { description: rx }, { tags: rx }] },
      ];
    }

    const files = await AdminUpload.find(filter)
      .populate('folder', 'name path month year')
      .populate('uploadedBy', 'name')
      .populate('sharedWith', 'name email')
      .sort({ createdAt: -1 });

    res.json({ files });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, upload.array('files', 20), async (req, res, next) => {
  try {
    const { description, tags, folderId } = req.body;
    if (!req.files?.length) {
      return res.status(400).json({ message: 'Please upload at least one file' });
    }

    const { year, month } = getYearMonth();
    const parsedTags = tags
      ? String(tags)
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const created = [];
    for (const f of req.files) {
      const stored = await storeUploadedFile(f, `workspace-ai/admin-uploads/${year}/${month}`);
      const doc = await AdminUpload.create({
        originalName: f.originalname,
        mimeType: f.mimetype,
        size: f.size,
        url: stored.url,
        publicId: stored.publicId,
        storageProvider: stored.storageProvider,
        description: description || '',
        tags: parsedTags,
        year,
        month,
        folder: folderId || null,
        uploadedBy: req.user._id,
      });
      created.push(doc);
    }

    await logActivity({
      userId: req.user._id,
      action: `uploaded ${created.length} file(s) to Admin Uploads`,
      entityType: 'admin_upload',
      details: `${month} ${year}`,
    });

    res.status(201).json({ files: created });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/move', requireAdmin, async (req, res, next) => {
  try {
    const file = await AdminUpload.findByIdAndUpdate(
      req.params.id,
      { folder: req.body.folderId || null },
      { new: true }
    );
    if (!file) return res.status(404).json({ message: 'File not found' });
    res.json({ file });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/share', requireAdmin, async (req, res, next) => {
  try {
    const userIds = Array.isArray(req.body.userIds) ? req.body.userIds : [];
    const file = await AdminUpload.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found' });

    const prevSet = new Set(file.sharedWith.map(String));
    file.sharedWith = userIds;
    await file.save();

    for (const uid of userIds) {
      if (!prevSet.has(String(uid))) {
        await createNotification({
          recipient: uid,
          sender: req.user._id,
          type: 'file_shared',
          title: 'New File Shared With You',
          message: `Admin shared "${file.originalName}" with you.`,
          link: '/admin-uploads',
        });
      }
    }

    await logActivity({
      userId: req.user._id,
      action: `updated sharing for "${file.originalName}"`,
      entityType: 'admin_upload',
      entityId: file._id,
    });

    res.json({ file });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const file = await AdminUpload.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found' });
    await removeStoredFile(file);
    await file.deleteOne();
    res.json({ message: 'Admin upload deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
