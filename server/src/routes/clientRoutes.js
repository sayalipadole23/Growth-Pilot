import path from 'node:path';
import express from 'express';
import { body } from 'express-validator';
import Client from '../models/Client.js';
import ClientRequirement from '../models/ClientRequirement.js';
import Folder from '../models/Folder.js';
import File from '../models/File.js';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import MonthlyRecord from '../models/MonthlyRecord.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { saveUploadedFile } from '../services/storageService.js';
import { recordAudit } from '../utils/auditLogger.js';
import { notifyAdmins, notifyUsers } from '../services/notificationService.js';

const router = express.Router();
router.use(requireAuth);

const CLIENT_SUBFOLDERS = ['Requirements', 'Reference Files', 'Deliverables'];

function canViewClient(user, client) {
  if (user.role === 'ADMIN') return true;
  if (String(client.createdBy) === String(user._id)) return true;
  return client.assignedUsers?.some((id) => String(id) === String(user._id));
}

router.get('/', async (req, res, next) => {
  try {
    const { search = '', status = '', category = '' } = req.query;
    const filter = {};
    if (req.user.role !== 'ADMIN') {
      filter.$or = [{ assignedUsers: req.user._id }, { createdBy: req.user._id }];
    }
    if (status) filter.status = status;
    if (category) filter.projectCategory = category;
    if (search) {
      const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      filter.$or = [
        { clientName: rx },
        { companyName: rx },
        { projectName: rx },
        { clientCode: rx },
      ];
    }

    const clients = await Client.find(filter)
      .populate('assignedUsers', 'name email userCode role')
      .sort({ updatedAt: -1 });
    res.json({ clients });
  } catch (err) {
    next(err);
  }
});

router.get('/requirements/all', requireAdmin, async (req, res, next) => {
  try {
    const { status = '' } = req.query;
    const filter = status ? { status } : {};
    const requirements = await ClientRequirement.find(filter)
      .populate('client', 'clientCode companyName projectName status')
      .populate('createdBy', 'name email userCode role')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ requirements });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('assignedUsers', 'name email userCode role')
      .populate('linkedProject', 'name status progress');
    if (!client) return res.status(404).json({ message: 'Client not found.' });
    if (!canViewClient(req.user, client)) {
      return res.status(403).json({ message: 'Forbidden: you are not assigned to this client.' });
    }

    const [requirements, files] = await Promise.all([
      ClientRequirement.find({ client: client._id })
        .populate('assignedTo', 'name email userCode')
        .sort({ createdAt: -1 }),
      File.find({ client: client._id })
        .populate('uploadedBy', 'name userCode')
        .sort({ createdAt: -1 }),
    ]);

    res.json({ client, requirements, files });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAdmin,
  [
    body('clientName').trim().notEmpty().withMessage('Client name is required'),
    body('companyName').trim().notEmpty().withMessage('Company name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid client email is required'),
    body('projectName').trim().notEmpty().withMessage('Project name is required'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const {
        clientName,
        companyName,
        email,
        phoneNumber,
        website,
        projectName,
        projectDescription,
        projectCategory,
        budget,
        expectedDeadline,
        requiredTechnologies = [],
        status = 'New',
        assignedUsers = [],
        initialRequirements = [],
        workDate = new Date().toISOString(),
      } = req.body;

      const techArray = Array.isArray(requiredTechnologies)
        ? requiredTechnologies
        : String(requiredTechnologies)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

      const client = await Client.create({
        clientName,
        companyName,
        email,
        phoneNumber: phoneNumber || '',
        website: website || '',
        projectName,
        projectDescription: projectDescription || '',
        projectCategory: projectCategory || 'Web Application',
        budget: Number(budget) || 0,
        expectedDeadline: expectedDeadline || null,
        requiredTechnologies: techArray,
        status,
        assignedUsers,
        createdBy: req.user._id,
        workDate: new Date(workDate),
        history: [{ action: 'Client onboarded into GROWTHPILOT', actorName: req.user.name }],
      });

      // Create Client Workspace folder + 3 subfolders
      const clientRootFolder = await Folder.create({
        name: `${companyName} - ${projectName}`,
        section: 'Client Workspace',
        parent: null,
        client: client._id,
        owner: req.user._id,
        assignedUsers,
      });

      await Folder.insertMany(
        CLIENT_SUBFOLDERS.map((sub) => ({
          name: sub,
          section: 'Client Workspace',
          parent: clientRootFolder._id,
          client: client._id,
          owner: req.user._id,
          assignedUsers,
        }))
      );

      // Create linked Project & assign members
      const project = await Project.create({
        name: projectName,
        description: projectDescription || `Client project for ${companyName}`,
        status: status === 'Completed' ? 'Completed' : status === 'In Progress' ? 'In Progress' : 'Pending',
        owner: req.user._id,
        client: client._id,
        deadline: expectedDeadline || null,
        workDate: new Date(workDate),
      });

      await ProjectMember.create({ project: project._id, user: req.user._id, accessRole: 'OWNER', assignedBy: req.user._id });
      for (const uid of assignedUsers) {
        if (String(uid) !== String(req.user._id)) {
          await ProjectMember.findOneAndUpdate(
            { project: project._id, user: uid },
            { $setOnInsert: { project: project._id, user: uid, accessRole: 'EDITOR', assignedBy: req.user._id } },
            { upsert: true }
          );
        }
      }

      client.rootFolder = clientRootFolder._id;
      client.linkedProject = project._id;
      await client.save();

      if (Array.isArray(initialRequirements) && initialRequirements.length) {
        const validReqs = initialRequirements.filter((r) => r?.title?.trim() || r?.description?.trim());
        if (validReqs.length) {
          await ClientRequirement.insertMany(
            validReqs.map((r) => ({
              client: client._id,
              title: (r.title || 'Project Requirement').trim(),
              description: (r.description || '').trim(),
              priority: ['Low', 'Medium', 'High', 'Critical'].includes(r.priority) ? r.priority : 'Medium',
              status: 'Pending',
              dueDate: r.dueDate || null,
              createdBy: req.user._id,
            }))
          );
          client.history.unshift({
            action: `Recorded ${validReqs.length} initial project requirement(s) during onboarding`,
            actorName: req.user.name,
          });
          await client.save();
        }
      }

      await MonthlyRecord.create({
        recordType: 'CLIENT_ACTIVITY',
        title: `Client Onboarded: ${companyName}`,
        summary: `Project "${projectName}" created for ${clientName}`,
        workDate: new Date(workDate),
        client: client._id,
        project: project._id,
        createdBy: req.user._id,
      });

      if (assignedUsers.length) {
        await notifyUsers({
          recipientIds: assignedUsers,
          senderId: req.user._id,
          type: 'PROJECT_ASSIGNED',
          title: `Assigned to Client: ${companyName}`,
          message: `You were assigned to client project "${projectName}".`,
          link: '/clients',
        });
      }

      await recordAudit({
        req,
        user: req.user,
        category: 'ADMIN_ACTIVITY',
        activityType: 'CLIENT_ONBOARDED',
        description: `Admin onboarded client "${companyName}" (${projectName})`,
        status: 'SUCCESS',
      });

      res.status(201).json({ client });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/:id', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found.' });
    if (!canViewClient(req.user, client)) return res.status(403).json({ message: 'Forbidden' });

    const { status, progress, assignedUsers, expectedDeadline, budget, projectDescription } = req.body;
    const changes = [];
    if (status !== undefined && status !== client.status) {
      changes.push(`Status: ${client.status} -> ${status}`);
      client.status = status;
    }
    if (progress !== undefined) {
      client.progress = Number(progress);
      changes.push(`Progress: ${client.progress}%`);
    }
    if (expectedDeadline !== undefined) client.expectedDeadline = expectedDeadline;
    if (budget !== undefined) client.budget = Number(budget);
    if (projectDescription !== undefined) client.projectDescription = projectDescription;

    if (Array.isArray(assignedUsers) && req.user.role === 'ADMIN') {
      client.assignedUsers = assignedUsers;
      await Folder.updateMany({ client: client._id }, { assignedUsers });
      if (client.linkedProject) {
        for (const uid of assignedUsers) {
          await ProjectMember.findOneAndUpdate(
            { project: client.linkedProject, user: uid },
            { $setOnInsert: { project: client.linkedProject, user: uid, accessRole: 'EDITOR', assignedBy: req.user._id } },
            { upsert: true }
          );
        }
      }
      changes.push('Updated assigned team members');
    }

    if (changes.length) {
      client.history.unshift({ action: changes.join(' · '), actorName: req.user.name });
    }
    await client.save();

    await recordAudit({
      req,
      user: req.user,
      category: req.user.role === 'ADMIN' ? 'ADMIN_ACTIVITY' : 'USER_ACTIVITY',
      activityType: 'CLIENT_UPDATED',
      description: `Updated client ${client.companyName}: ${changes.join(', ') || 'details saved'}`,
      status: 'SUCCESS',
    });

    res.json({ client });
  } catch (err) {
    next(err);
  }
});

router.post('/submit-requirement', async (req, res, next) => {
  try {
    const {
      clientId = null,
      clientName = req.user.name,
      companyName = '',
      email = req.user.email,
      projectName = '',
      title,
      description = '',
      priority = 'Medium',
      dueDate = null,
    } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ message: 'Requirement title is required.' });
    }

    let client = null;
    if (clientId) {
      client = await Client.findById(clientId);
      if (!client || !canViewClient(req.user, client)) {
        return res.status(403).json({ message: 'Forbidden: no access to selected client.' });
      }
    } else {
      if (!companyName.trim() || !projectName.trim()) {
        return res.status(400).json({ message: 'Company name and project name are required.' });
      }
      client = await Client.create({
        clientName: clientName.trim() || req.user.name,
        companyName: companyName.trim(),
        email: email.trim().toLowerCase(),
        projectName: projectName.trim(),
        projectDescription: description.trim(),
        expectedDeadline: dueDate || null,
        status: 'Requirements Received',
        assignedUsers: [req.user._id],
        createdBy: req.user._id,
        history: [{ action: 'Client submitted initial project requirements for Admin fulfillment', actorName: req.user.name }],
      });

      const clientRootFolder = await Folder.create({
        name: `${client.companyName} - ${client.projectName}`,
        section: 'Client Workspace',
        parent: null,
        client: client._id,
        owner: req.user._id,
        assignedUsers: [req.user._id],
      });

      await Folder.insertMany(
        CLIENT_SUBFOLDERS.map((sub) => ({
          name: sub,
          section: 'Client Workspace',
          parent: clientRootFolder._id,
          client: client._id,
          owner: req.user._id,
          assignedUsers: [req.user._id],
        }))
      );
      client.rootFolder = clientRootFolder._id;
      await client.save();
    }

    const requirement = await ClientRequirement.create({
      client: client._id,
      title: title.trim(),
      description: description.trim(),
      priority: ['Low', 'Medium', 'High', 'Critical'].includes(priority) ? priority : 'Medium',
      status: 'Pending',
      dueDate: dueDate || null,
      submittedByName: req.user.name,
      createdBy: req.user._id,
    });

    client.history.unshift({
      action: `Submitted requirement "${requirement.title}" for Admin fulfillment`,
      actorName: req.user.name,
    });
    await client.save();

    await notifyAdmins({
      senderId: req.user._id,
      type: 'CLIENT_REQUIREMENT',
      title: `New Client Requirement to Fulfill (${client.companyName})`,
      message: `${req.user.name} submitted "${requirement.title}" for project "${client.projectName}".`,
      link: '/clients',
    });

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'CLIENT_REQUIREMENT_SUBMITTED',
      description: `Submitted client requirement "${requirement.title}" for ${client.companyName}`,
      status: 'SUCCESS',
    });

    res.status(201).json({ client, requirement });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/requirements', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found.' });
    if (!canViewClient(req.user, client)) return res.status(403).json({ message: 'Forbidden' });

    const { title, description, priority = 'Medium', status = 'Pending', dueDate, assignedTo } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'Requirement title is required.' });

    const requirement = await ClientRequirement.create({
      client: client._id,
      title: title.trim(),
      description: description || '',
      priority,
      status: req.user.role === 'ADMIN' ? status : 'Pending',
      dueDate: dueDate || null,
      assignedTo: assignedTo || null,
      submittedByName: req.user.name,
      createdBy: req.user._id,
    });

    client.history.unshift({ action: `Added requirement: ${requirement.title}`, actorName: req.user.name });
    if (req.user.role !== 'ADMIN' && ['New', 'Onboarding'].includes(client.status)) {
      client.status = 'Requirements Received';
    }
    await client.save();

    if (req.user.role !== 'ADMIN') {
      await notifyAdmins({
        senderId: req.user._id,
        type: 'CLIENT_REQUIREMENT',
        title: `Client Requirement Submitted (${client.companyName})`,
        message: `${req.user.name} wrote requirement: "${requirement.title}"`,
        link: '/clients',
      });
    } else if (client.assignedUsers?.length) {
      await notifyUsers({
        recipientIds: client.assignedUsers,
        senderId: req.user._id,
        type: 'CLIENT_REQUIREMENT',
        title: `New Client Requirement (${client.companyName})`,
        message: requirement.title,
        link: '/clients',
      });
    }

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'CLIENT_REQUIREMENT_UPDATED',
      description: `Added requirement "${requirement.title}" for ${client.companyName}`,
      status: 'SUCCESS',
    });

    res.status(201).json({ requirement });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/requirements/:reqId', requireAdmin, async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found.' });

    const requirement = await ClientRequirement.findOne({ _id: req.params.reqId, client: client._id });
    if (!requirement) return res.status(404).json({ message: 'Requirement not found.' });

    if (req.body.status !== undefined) {
      requirement.status = req.body.status;
      if (req.body.status === 'Completed' || req.body.status === 'Approved') {
        requirement.fulfilledAt = new Date();
      }
    }
    if (req.body.priority !== undefined) requirement.priority = req.body.priority;
    if (req.body.title !== undefined) requirement.title = req.body.title;
    if (req.body.description !== undefined) requirement.description = req.body.description;
    if (req.body.adminFulfillmentNote !== undefined) {
      requirement.adminFulfillmentNote = req.body.adminFulfillmentNote;
    }
    await requirement.save();

    client.history.unshift({
      action: `Admin updated requirement "${requirement.title}" -> ${requirement.status}`,
      actorName: req.user.name,
    });
    await client.save();

    if (client.assignedUsers?.length) {
      await notifyUsers({
        recipientIds: client.assignedUsers,
        senderId: req.user._id,
        type: 'CLIENT_REQUIREMENT',
        title: `Requirement Fulfillment Update (${client.companyName})`,
        message: `"${requirement.title}" marked ${requirement.status}.`,
        link: '/clients',
      });
    }

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'CLIENT_REQUIREMENT_UPDATED',
      description: `Updated requirement "${requirement.title}" to ${requirement.status}`,
      status: 'SUCCESS',
    });

    res.json({ requirement });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/notes', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client || !canViewClient(req.user, client)) return res.status(403).json({ message: 'Forbidden' });

    const { title, summary, meetingDate = new Date().toISOString() } = req.body;
    if (!title?.trim() || !summary?.trim()) {
      return res.status(400).json({ message: 'Meeting title and summary are required.' });
    }

    client.meetingNotes.unshift({
      title: title.trim(),
      summary: summary.trim(),
      meetingDate: new Date(meetingDate),
      createdBy: req.user._id,
    });
    client.history.unshift({ action: `Recorded meeting note: ${title}`, actorName: req.user.name });
    await client.save();

    await MonthlyRecord.create({
      recordType: 'NOTE',
      title: `Meeting Note (${client.companyName}): ${title}`,
      summary,
      workDate: new Date(meetingDate),
      client: client._id,
      createdBy: req.user._id,
    });

    res.status(201).json({ meetingNotes: client.meetingNotes });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/files', requireAdmin, uploadMiddleware.array('files', 10), async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client || !canViewClient(req.user, client)) return res.status(403).json({ message: 'Forbidden' });
    if (!req.files?.length) return res.status(400).json({ message: 'No files selected.' });

    const subfolderName = req.body.subfolder || 'Reference Files';
    const targetFolder = await Folder.findOne({
      client: client._id,
      name: subfolderName,
    });

    const uploaded = [];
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
        section: 'Client Workspace',
        category: subfolderName,
        folder: targetFolder?._id || client.rootFolder || null,
        client: client._id,
        project: client.linkedProject || null,
        uploadedBy: req.user._id,
        assignedUsers: client.assignedUsers,
      });
      uploaded.push(doc);
    }

    client.history.unshift({
      action: `Uploaded ${uploaded.length} file(s) to ${subfolderName}`,
      actorName: req.user.name,
    });
    await client.save();

    res.status(201).json({ files: uploaded });
  } catch (err) {
    next(err);
  }
});

export default router;
