import express from 'express';
import Project from '../models/Project.js';
import Client from '../models/Client.js';
import File from '../models/File.js';
import AdminUpload from '../models/AdminUpload.js';
import Folder from '../models/Folder.js';
import AIGeneratedIdea from '../models/AIGeneratedIdea.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.json({ projects: [], clients: [], files: [], adminUploads: [], folders: [], ideas: [] });
    }
    const rx = new RegExp(q, 'i');
    const isAdmin = req.user.role === 'admin';

    const projectFilter = {
      $or: [{ name: rx }, { description: rx }, { category: rx }],
      ...(!isAdmin && {
        $and: [{ $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] }],
      }),
    };

    const clientFilter = {
      $or: [{ companyName: rx }, { contactPerson: rx }, { businessCategory: rx }],
      ...(!isAdmin && { assignedTo: req.user._id }),
    };

    const fileFilter = {
      originalName: rx,
      ...(!isAdmin && { uploadedBy: req.user._id }),
    };

    const adminUploadFilter = {
      $or: [{ originalName: rx }, { description: rx }, { tags: rx }],
      ...(!isAdmin && { sharedWith: req.user._id }),
    };

    const folderFilter = {
      $or: [{ name: rx }, { path: rx }],
      ...(!isAdmin && { scope: { $ne: 'admin_uploads' }, createdBy: req.user._id }),
    };

    const ideaFilter = {
      user: req.user._id,
      $or: [{ title: rx }, { content: rx }, { keywords: rx }],
    };

    const [projects, clients, files, adminUploads, folders, ideas] = await Promise.all([
      Project.find(projectFilter).select('name status month year').limit(5),
      Client.find(clientFilter).select('companyName status').limit(5),
      File.find(fileFilter).select('originalName project client').limit(5),
      AdminUpload.find(adminUploadFilter).select('originalName').limit(5),
      Folder.find(folderFilter).select('name path scope').limit(5),
      AIGeneratedIdea.find(ideaFilter).select('title').limit(5),
    ]);

    res.json({ projects, clients, files, adminUploads, folders, ideas });
  } catch (err) {
    next(err);
  }
});

export default router;
