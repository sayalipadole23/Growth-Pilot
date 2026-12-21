import express from 'express';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import File from '../models/File.js';
import Folder from '../models/Folder.js';
import Client from '../models/Client.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ projects: [], files: [], folders: [], clients: [] });

    const escaped = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    let projectFilter = { name: regex };
    let fileFilter = { originalName: regex };
    let folderFilter = { name: regex };
    let clientFilter = { $or: [{ companyName: regex }, { clientName: regex }, { projectName: regex }] };

    if (req.user.role !== 'ADMIN' || req.query.scope !== 'all') {
      const memberships = await ProjectMember.find({ user: req.user._id }).select('project').lean();
      const pids = memberships.map((m) => m.project);
      projectFilter = { $and: [projectFilter, { $or: [{ owner: req.user._id }, { _id: { $in: pids } }] }] };
      fileFilter = {
        $and: [
          fileFilter,
          { $or: [{ uploadedBy: req.user._id }, { project: { $in: pids } }, { assignedUsers: req.user._id }, { isPublicToUsers: true }] },
        ],
      };
      folderFilter = {
        $and: [
          folderFilter,
          { $or: [{ owner: req.user._id }, { project: { $in: pids } }, { assignedUsers: req.user._id }, { isPublicToUsers: true }] },
        ],
      };
      clientFilter = { $and: [clientFilter, { assignedUsers: req.user._id }] };
    }

    const [projects, files, folders, clients] = await Promise.all([
      Project.find(projectFilter).limit(8),
      File.find(fileFilter).limit(10),
      Folder.find(folderFilter).limit(8),
      Client.find(clientFilter).limit(6),
    ]);

    res.json({ projects, files, folders, clients });
  } catch (err) {
    next(err);
  }
});

export default router;
