import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Role from '../models/Role.js';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import Folder from '../models/Folder.js';
import Client from '../models/Client.js';
import ClientRequirement from '../models/ClientRequirement.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import MonthlyRecord from '../models/MonthlyRecord.js';
import AuditLog from '../models/AuditLog.js';
import ApiConfiguration from '../models/ApiConfiguration.js';
import { ensureWorkspaceDefaults } from '../services/workspaceBootstrap.js';
import { encryptSecret, maskApiKey } from '../utils/crypto.js';

async function runSeed() {
  const existingAdmin = await User.findOne({ email: 'admin@growthpilot.io' });
  if (existingAdmin) {
    if (existingAdmin.role !== 'ADMIN') {
      existingAdmin.role = 'ADMIN';
      await existingAdmin.save();
    }
    await ensureWorkspaceDefaults(existingAdmin._id);
    return;
  }

  await ensureWorkspaceDefaults(null);
  const adminRole = await Role.findOne({ name: 'ADMIN' });
  const userRole = await Role.findOne({ name: 'USER' });

  const admin = await User.create({
    userCode: 'USR-101',
    name: 'Priya Nair',
    email: 'admin@growthpilot.io',
    password: 'Admin@123',
    role: 'ADMIN',
    roleRef: adminRole?._id,
    department: 'Platform Operations',
    jobTitle: 'Workspace Administrator',
  });

  const rahul = await User.create({
    userCode: 'USR-102',
    name: 'Rahul Sharma',
    email: 'rahul@growthpilot.io',
    password: 'User@123',
    role: 'USER',
    roleRef: userRole?._id,
    department: 'Full-Stack Engineering',
    jobTitle: 'Senior MERN Developer',
  });

  const ananya = await User.create({
    userCode: 'USR-103',
    name: 'Ananya Verma',
    email: 'ananya@growthpilot.io',
    password: 'User@123',
    role: 'USER',
    roleRef: userRole?._id,
    department: 'UI/UX & Product',
    jobTitle: 'Product Designer',
  });

  await ensureWorkspaceDefaults(admin._id);

  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 18);

  // Sample Client
  const client = await Client.create({
    clientCode: 'CLT-1001',
    clientName: 'Vikram Mehta',
    companyName: 'Apex Dynamics',
    email: 'vikram@apexdynamics.io',
    phoneNumber: '+1 (415) 890-2211',
    website: 'https://apexdynamics.io',
    projectName: 'Enterprise Analytics Suite',
    projectDescription: 'Executive KPI dashboards, automated monthly reports, and secure document sharing.',
    projectCategory: 'SaaS Platform',
    budget: 38000,
    expectedDeadline: nextMonth,
    requiredTechnologies: ['React', 'Bootstrap 5', 'Node.js', 'MongoDB', 'Gemini API'],
    status: 'In Progress',
    progress: 65,
    assignedUsers: [rahul._id, ananya._id],
    createdBy: admin._id,
    workDate: now,
    history: [
      { action: 'Client onboarded into GROWTHPILOT', actorName: admin.name },
      { action: 'Assigned Rahul Sharma & Ananya Verma', actorName: admin.name },
    ],
  });

  const clientRootFolder = await Folder.create({
    name: `${client.companyName} - ${client.projectName}`,
    section: 'Client Workspace',
    parent: null,
    client: client._id,
    owner: admin._id,
    assignedUsers: [rahul._id, ananya._id],
  });

  await Folder.insertMany(
    ['Requirements', 'Reference Files', 'Deliverables'].map((name) => ({
      name,
      section: 'Client Workspace',
      parent: clientRootFolder._id,
      client: client._id,
      owner: admin._id,
      assignedUsers: [rahul._id, ananya._id],
    }))
  );

  // Sample Projects
  const p1 = await Project.create({
    name: 'Enterprise Analytics Suite',
    description: 'Client analytics dashboard & secure workspace module.',
    status: 'In Progress',
    progress: 65,
    priority: 'High',
    visibility: 'client',
    owner: admin._id,
    client: client._id,
    deadline: nextMonth,
    workDate: now,
  });

  const p1Folder = await Folder.create({
    name: p1.name,
    section: 'My Projects',
    parent: null,
    project: p1._id,
    owner: admin._id,
    assignedUsers: [rahul._id, ananya._id],
  });
  await Folder.insertMany(
    ['Source Code', 'Documentation', 'Screenshots', 'Reports'].map((name) => ({
      name,
      section: 'My Projects',
      parent: p1Folder._id,
      project: p1._id,
      owner: admin._id,
      assignedUsers: [rahul._id, ananya._id],
    }))
  );
  p1.rootFolder = p1Folder._id;
  await p1.save();

  await ProjectMember.insertMany([
    { project: p1._id, user: admin._id, accessRole: 'OWNER', assignedBy: admin._id },
    { project: p1._id, user: rahul._id, accessRole: 'EDITOR', assignedBy: admin._id },
    { project: p1._id, user: ananya._id, accessRole: 'EDITOR', assignedBy: admin._id },
  ]);

  client.rootFolder = clientRootFolder._id;
  client.linkedProject = p1._id;
  await client.save();

  const p2 = await Project.create({
    name: 'GROWTHPILOT Security Audit Hardening',
    description: 'Personal engineering checklist for JWT cookie rotation and audit exports.',
    status: 'Completed',
    progress: 100,
    priority: 'High',
    visibility: 'personal',
    owner: rahul._id,
    deadline: now,
    workDate: now,
    completedAt: now,
  });

  const p2Folder = await Folder.create({
    name: p2.name,
    section: 'My Projects',
    parent: null,
    project: p2._id,
    owner: rahul._id,
  });
  await Folder.insertMany(
    ['Source Code', 'Documentation', 'Screenshots', 'Reports'].map((name) => ({
      name,
      section: 'My Projects',
      parent: p2Folder._id,
      project: p2._id,
      owner: rahul._id,
    }))
  );
  p2.rootFolder = p2Folder._id;
  await p2.save();
  await ProjectMember.create({ project: p2._id, user: rahul._id, accessRole: 'OWNER', assignedBy: rahul._id });

  // Client Requirements
  await ClientRequirement.insertMany([
    {
      client: client._id,
      title: 'Role-Based Admin & User Dashboards',
      description: 'Separate KPI cards, charts, and restricted route permissions.',
      priority: 'High',
      status: 'Completed',
      assignedTo: rahul._id,
      createdBy: admin._id,
    },
    {
      client: client._id,
      title: 'Monthly CSV & Activity Reporting',
      description: 'Filterable monthly activity exports and calendar schedule view.',
      priority: 'Medium',
      status: 'In Progress',
      assignedTo: ananya._id,
      createdBy: admin._id,
    },
  ]);

  // Tasks & Monthly Records
  await Task.insertMany([
    {
      title: 'Finalize API Failover Test Suite',
      description: 'Verify priority switching on simulated 429 quota response.',
      project: p1._id,
      client: client._id,
      assignedTo: rahul._id,
      createdBy: admin._id,
      status: 'In Progress',
      priority: 'High',
      workDate: now,
      dueDate: nextMonth,
    },
    {
      title: 'Review Client Onboarding Deliverables',
      description: 'Prepare final wireframes for Apex Dynamics sign-off.',
      project: p1._id,
      client: client._id,
      assignedTo: ananya._id,
      createdBy: admin._id,
      status: 'Pending',
      priority: 'Medium',
      workDate: now,
      dueDate: nextMonth,
    },
  ]);

  await MonthlyRecord.insertMany([
    {
      recordType: 'CLIENT_ACTIVITY',
      title: 'Kickoff Sync with Apex Dynamics',
      summary: 'Confirmed project scope, budget, and delivery milestones.',
      workDate: now,
      project: p1._id,
      client: client._id,
      createdBy: admin._id,
    },
    {
      recordType: 'NOTE',
      title: 'Architecture Review Notes',
      summary: 'Agreed on AES-256-GCM encryption at rest for API keys.',
      workDate: now,
      project: p1._id,
      createdBy: rahul._id,
    },
  ]);

  // Notifications
  await Notification.insertMany([
    {
      recipient: rahul._id,
      sender: admin._id,
      type: 'PROJECT_ASSIGNED',
      title: 'Assigned to Enterprise Analytics Suite',
      message: 'Priya Nair assigned you as an editor on Apex Dynamics project.',
      link: '/repository',
    },
    {
      recipient: admin._id,
      type: 'ANNOUNCEMENT',
      title: 'GROWTHPILOT Workspace Initialized',
      message: 'All 17 MongoDB collections, RBAC policies, and audit trails are active.',
      link: '/admin/security-audit',
    },
  ]);

  // Initial Audit Entry
  await AuditLog.create({
    logCode: 'LOG-001-INIT',
    user: admin._id,
    userCode: admin.userCode,
    userName: admin.name,
    userRole: admin.role,
    category: 'ADMIN_ACTIVITY',
    activityType: 'WORKSPACE_SEEDED',
    description: 'Initialized GROWTHPILOT demo workspace, roles, and sample client projects',
    ipAddress: '127.0.0.1',
    deviceInfo: 'System Seed',
    status: 'SUCCESS',
  });

  // Optional initial Gemini API key from env if user configured GEMINI_API_KEY
  if (process.env.GEMINI_API_KEY) {
    const encrypted = encryptSecret(process.env.GEMINI_API_KEY);
    await ApiConfiguration.create({
      provider: 'gemini',
      label: 'Environment Gemini Key',
      modelName: 'gemini-2.0-flash',
      encryptedKey: encrypted.encryptedKey,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      maskedKey: maskApiKey(process.env.GEMINI_API_KEY),
      priority: 1,
      isActive: true,
      status: 'Active',
      createdBy: admin._id,
    });
  }

  console.log('Seeded GROWTHPILOT demo data (admin@growthpilot.io / Admin@123, rahul@growthpilot.io / User@123)');
}

export async function seedDatabase() {
  try {
    await runSeed();
  } catch (err) {
    // Ignore E11000 duplicate key race when concurrent Vercel cold starts seed simultaneously
    if (err?.code === 11000) {
      await new Promise((r) => setTimeout(r, 250));
      const admin = await User.findOne({ email: 'admin@growthpilot.io' }).select('_id').lean();
      if (admin) {
        await ensureWorkspaceDefaults(admin._id);
        return;
      }
    }
    throw err;
  }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  connectDB()
    .then(seedDatabase)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
