import express from 'express';
import Client from '../models/Client.js';
import ClientRequirement from '../models/ClientRequirement.js';
import Folder from '../models/Folder.js';
import File from '../models/File.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { getYearMonth } from '../utils/dateHelpers.js';
import { logActivity, createNotification } from '../utils/activityLogger.js';
import { storeUploadedFile, removeStoredFile } from '../services/storageService.js';

const router = express.Router();
router.use(authenticate);

const CLIENT_SUBFOLDERS = [
  'Client Details',
  'Requirements',
  'Reference Files',
  'Project Files',
  'Final Deliverables',
  'Feedback',
];

function canAccessClient(user, client) {
  if (user.role === 'admin') return true;
  return String(client.assignedTo?._id || client.assignedTo) === String(user._id);
}

router.get('/', async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const { search, status } = req.query;
    const filter = isAdmin ? {} : { assignedTo: req.user._id };

    if (status && status !== 'All') filter.status = status;
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { companyName: rx },
            { contactPerson: rx },
            { businessCategory: rx },
            { projectType: rx },
          ],
        },
      ];
    }

    const clients = await Client.find(filter)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });
    res.json({ clients });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name')
      .populate('communicationHistory.author', 'name')
      .populate('feedbackHistory.author', 'name');

    if (!client) return res.status(404).json({ message: 'Client not found' });
    if (!canAccessClient(req.user, client)) {
      return res.status(403).json({ message: 'Access denied for this client' });
    }

    const [requirements, files, folders] = await Promise.all([
      ClientRequirement.find({ client: client._id })
        .populate('assignedTo', 'name')
        .sort({ createdAt: -1 }),
      File.find({ client: client._id }).populate('uploadedBy', 'name').sort({ createdAt: -1 }),
      Folder.find({ client: client._id }).sort({ name: 1 }),
    ]);

    res.json({
      client: {
        ...client.toObject(),
        requirements,
        files,
        folders,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, upload.array('referenceDocuments', 10), async (req, res, next) => {
  try {
    const {
      companyName,
      contactPerson,
      email,
      phone,
      website,
      businessCategory,
      projectType,
      initialRequirements,
      budget,
      deadline,
      referenceLinks,
      additionalNotes,
      assignedTo,
      status,
    } = req.body;

    if (!companyName?.trim() || !contactPerson?.trim() || !email?.trim()) {
      return res.status(400).json({ message: 'Company name, contact person, and email are required' });
    }

    const { year, month } = getYearMonth();
    const linksArray = referenceLinks
      ? String(referenceLinks)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const client = await Client.create({
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim(),
      email: email.trim().toLowerCase(),
      phone: phone || '',
      website: website || '',
      businessCategory: businessCategory || '',
      projectType: projectType || '',
      budget: budget || '',
      deadline: deadline ? new Date(deadline) : null,
      referenceLinks: linksArray,
      additionalNotes: additionalNotes || '',
      status: status || 'New',
      assignedTo: assignedTo || null,
      createdBy: req.user._id,
      onboardedYear: year,
      onboardedMonth: month,
    });

    // Create root client folder and 6 structured subfolders
    const rootFolder = await Folder.create({
      name: client.companyName,
      scope: 'clients',
      path: `Clients/${client.companyName}`,
      client: client._id,
      createdBy: req.user._id,
    });
    client.rootFolder = rootFolder._id;
    await client.save();

    const subfolderDocs = {};
    for (const subName of CLIENT_SUBFOLDERS) {
      const sub = await Folder.create({
        name: subName,
        scope: 'clients',
        path: `Clients/${client.companyName}/${subName}`,
        parentFolder: rootFolder._id,
        client: client._id,
        createdBy: req.user._id,
      });
      subfolderDocs[subName] = sub;
    }

    // Create initial ClientRequirements from multiline input
    if (initialRequirements?.trim()) {
      const lines = initialRequirements
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      for (const line of lines) {
        await ClientRequirement.create({
          client: client._id,
          title: line,
          priority: 'Medium',
          status: 'Pending',
          assignedTo: assignedTo || null,
          createdBy: req.user._id,
        });
      }
    }

    // Store uploaded reference documents in Reference Files subfolder
    for (const f of req.files || []) {
      const stored = await storeUploadedFile(f, `workspace-ai/clients/${client._id}/reference-files`);
      await File.create({
        originalName: f.originalname,
        mimeType: f.mimetype,
        size: f.size,
        url: stored.url,
        publicId: stored.publicId,
        storageProvider: stored.storageProvider,
        client: client._id,
        folder: subfolderDocs['Reference Files']?._id || rootFolder._id,
        clientSubfolder: 'Reference Files',
        uploadedBy: req.user._id,
        year,
        month,
      });
    }

    if (assignedTo && String(assignedTo) !== String(req.user._id)) {
      await createNotification({
        recipient: assignedTo,
        sender: req.user._id,
        type: 'client_onboarding',
        title: 'New Client Assigned',
        message: `Client "${client.companyName}" has been onboarded and assigned to you.`,
        link: `/clients?client=${client._id}`,
      });
    }

    await logActivity({
      userId: req.user._id,
      action: `onboarded client "${client.companyName}"`,
      entityType: 'client',
      entityId: client._id,
      details: `${month} ${year}`,
    });

    res.status(201).json({ client });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    if (!canAccessClient(req.user, client)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const allowedFields =
      req.user.role === 'admin'
        ? ['status', 'progress', 'assignedTo', 'additionalNotes', 'budget', 'deadline']
        : ['progress'];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        client[field] = req.body[field];
      }
    });
    await client.save();

    const populated = await Client.findById(client._id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name');
    const [requirements, files, folders] = await Promise.all([
      ClientRequirement.find({ client: client._id }).populate('assignedTo', 'name'),
      File.find({ client: client._id }).populate('uploadedBy', 'name'),
      Folder.find({ client: client._id }),
    ]);

    res.json({ client: { ...populated.toObject(), requirements, files, folders } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/files', upload.array('files', 15), async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    if (!canAccessClient(req.user, client)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const subfolderName = req.body.subfolderName || 'Project Files';
    const folder = await Folder.findOne({ client: client._id, name: subfolderName });
    const { year, month } = getYearMonth();

    const uploaded = [];
    for (const f of req.files || []) {
      const stored = await storeUploadedFile(f, `workspace-ai/clients/${client._id}/${subfolderName}`);
      const doc = await File.create({
        originalName: f.originalname,
        mimeType: f.mimetype,
        size: f.size,
        url: stored.url,
        publicId: stored.publicId,
        storageProvider: stored.storageProvider,
        client: client._id,
        folder: folder?._id || client.rootFolder,
        clientSubfolder: subfolderName,
        uploadedBy: req.user._id,
        year,
        month,
      });
      uploaded.push(doc);
    }

    res.status(201).json({ files: uploaded });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/requirements', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    if (!canAccessClient(req.user, client)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const requirement = await ClientRequirement.create({
      client: client._id,
      title: req.body.title,
      description: req.body.description || '',
      priority: req.body.priority || 'Medium',
      status: 'Pending',
      assignedTo: req.body.assignedTo || client.assignedTo || null,
      createdBy: req.user._id,
    });

    if (requirement.assignedTo && String(requirement.assignedTo) !== String(req.user._id)) {
      await createNotification({
        recipient: requirement.assignedTo,
        sender: req.user._id,
        type: 'requirement_update',
        title: 'New Client Requirement',
        message: `"${requirement.title}" added for ${client.companyName}.`,
        link: `/clients?client=${client._id}`,
      });
    }

    res.status(201).json({ requirement });
  } catch (err) {
    next(err);
  }
});

router.put('/requirements/:reqId', async (req, res, next) => {
  try {
    const requirement = await ClientRequirement.findById(req.params.reqId).populate('client');
    if (!requirement) return res.status(404).json({ message: 'Requirement not found' });
    if (!canAccessClient(req.user, requirement.client)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.body.status) requirement.status = req.body.status;
    if (req.body.priority) requirement.priority = req.body.priority;
    if (req.body.title) requirement.title = req.body.title;
    await requirement.save();

    res.json({ requirement });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/notes', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    if (!canAccessClient(req.user, client)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    client.communicationHistory.unshift({
      type: req.body.type || 'Meeting Note',
      content: req.body.content,
      author: req.user._id,
    });
    await client.save();

    const populated = await Client.findById(client._id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name');
    const [requirements, files, folders] = await Promise.all([
      ClientRequirement.find({ client: client._id }).populate('assignedTo', 'name'),
      File.find({ client: client._id }).populate('uploadedBy', 'name'),
      Folder.find({ client: client._id }),
    ]);

    res.status(201).json({ client: { ...populated.toObject(), requirements, files, folders } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/feedback', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    if (!canAccessClient(req.user, client)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    client.feedbackHistory.unshift({
      comment: req.body.comment,
      revisionRequired: Boolean(req.body.revisionRequired),
      author: req.user._id,
    });
    await client.save();

    const populated = await Client.findById(client._id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name');
    const [requirements, files, folders] = await Promise.all([
      ClientRequirement.find({ client: client._id }).populate('assignedTo', 'name'),
      File.find({ client: client._id }).populate('uploadedBy', 'name'),
      Folder.find({ client: client._id }),
    ]);

    res.status(201).json({ client: { ...populated.toObject(), requirements, files, folders } });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });

    const files = await File.find({ client: client._id });
    for (const f of files) {
      await removeStoredFile(f);
    }
    await File.deleteMany({ client: client._id });
    await Folder.deleteMany({ client: client._id });
    await ClientRequirement.deleteMany({ client: client._id });
    await client.deleteOne();

    res.json({ message: 'Client deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
