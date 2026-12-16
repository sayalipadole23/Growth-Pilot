import 'dotenv/config';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Folder from '../models/Folder.js';
import Client from '../models/Client.js';
import ClientRequirement from '../models/ClientRequirement.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';

export async function seedDatabase() {
  const existingAdmin = await User.findOne({ email: 'admin@workspaceai.com' });
  if (existingAdmin) {
    console.log('Seed data already exists. Skipping duplicate creation.');
    return;
  }

  const admin = await User.create({
    name: 'Sarah Jenkins',
    email: 'admin@workspaceai.com',
    password: 'Admin@123',
    role: 'admin',
    department: 'Operations',
  });

  const alex = await User.create({
    name: 'Alex Rivera',
    email: 'alex@workspaceai.com',
    password: 'User@123',
    role: 'user',
    department: 'Video & Content',
  });

  const priya = await User.create({
    name: 'Priya Nair',
    email: 'priya@workspaceai.com',
    password: 'User@123',
    role: 'user',
    department: 'Brand Strategy',
  });

  // Sample Clients
  const clientA = await Client.create({
    companyName: 'Lumina Skincare',
    contactPerson: 'Maya Lin',
    email: 'maya@luminaskincare.com',
    phone: '+1 415 555 0142',
    website: 'https://luminaskincare.example.com',
    businessCategory: 'D2C Beauty & Wellness',
    projectType: 'Social Media & Reels Campaign',
    budget: '$12,000',
    deadline: new Date('2026-12-28'),
    referenceLinks: ['https://instagram.com/luminaskincare'],
    additionalNotes: 'Focus on clean ingredient storytelling and short-form video hooks.',
    status: 'Active',
    progress: 65,
    assignedTo: alex._id,
    createdBy: admin._id,
    onboardedYear: 2026,
    onboardedMonth: 'November',
  });

  const rootFolderA = await Folder.create({
    name: clientA.companyName,
    scope: 'clients',
    path: `Clients/${clientA.companyName}`,
    client: clientA._id,
    createdBy: admin._id,
  });
  clientA.rootFolder = rootFolderA._id;
  await clientA.save();

  for (const sub of [
    'Client Details',
    'Requirements',
    'Reference Files',
    'Project Files',
    'Final Deliverables',
    'Feedback',
  ]) {
    await Folder.create({
      name: sub,
      scope: 'clients',
      path: `Clients/${clientA.companyName}/${sub}`,
      parentFolder: rootFolderA._id,
      client: clientA._id,
      createdBy: admin._id,
    });
  }

  await ClientRequirement.create([
    {
      client: clientA._id,
      title: '12 Instagram Reels for Vitamin C Serum launch',
      description: 'Vertical 9:16 cuts with hook captions',
      priority: 'High',
      status: 'In Progress',
      assignedTo: alex._id,
      createdBy: admin._id,
    },
    {
      client: clientA._id,
      title: 'SEO Keyword Matrix for Holiday Gift Sets',
      description: 'Primary and long-tail keywords for YouTube & blog',
      priority: 'Medium',
      status: 'Pending',
      assignedTo: priya._id,
      createdBy: admin._id,
    },
  ]);

  // Sample Projects across 2026
  const sampleProjects = [
    {
      name: 'Lumina Holiday Reels Series',
      description: 'Short-form video launch suite for Q4.',
      category: 'Video Production',
      creationDate: new Date('2026-12-05'),
      year: 2026,
      month: 'December',
      assignedTo: alex._id,
      createdBy: admin._id,
      client: clientA._id,
      status: 'In Progress',
    },
    {
      name: '2026 Brand Identity Refresh',
      description: 'Typography, color tokens, and social templates.',
      category: 'Brand Identity',
      creationDate: new Date('2026-11-12'),
      year: 2026,
      month: 'November',
      assignedTo: priya._id,
      createdBy: admin._id,
      status: 'Completed',
      completedAt: new Date('2026-11-28'),
    },
    {
      name: 'Q3 SEO Content Sprint',
      description: 'Keyword optimization and YouTube Shorts scripts.',
      category: 'SEO & Content',
      creationDate: new Date('2026-09-14'),
      year: 2026,
      month: 'September',
      assignedTo: alex._id,
      createdBy: admin._id,
      status: 'Completed',
      completedAt: new Date('2026-09-30'),
    },
    {
      name: 'Creator Partnership Deck',
      description: 'Pitch deck and campaign deliverables outline.',
      category: 'Social Media Campaign',
      creationDate: new Date('2026-12-10'),
      year: 2026,
      month: 'December',
      assignedTo: alex._id,
      createdBy: alex._id,
      status: 'Pending',
    },
  ];

  for (const sp of sampleProjects) {
    const p = await Project.create(sp);
    const f = await Folder.create({
      name: p.name,
      scope: 'projects',
      year: p.year,
      month: p.month,
      path: `Projects/${p.year}/${p.month}/${p.name}`,
      project: p._id,
      createdBy: p.createdBy,
    });
    p.folder = f._id;
    await p.save();
  }

  await Notification.create([
    {
      recipient: alex._id,
      sender: admin._id,
      type: 'project_assignment',
      title: 'Project Assigned: Lumina Holiday Reels Series',
      message: 'Please upload rough cuts to the December 2026 folder.',
      link: '/my-projects',
    },
    {
      recipient: alex._id,
      sender: admin._id,
      type: 'announcement',
      title: 'Welcome to WorkSpace AI',
      message: 'Use the Creative AI Assistant to generate keywords and analyze video hooks.',
      link: '/ai-assistant',
    },
  ]);

  await ActivityLog.create([
    {
      user: admin._id,
      action: 'onboarded client "Lumina Skincare"',
      entityType: 'client',
      entityId: clientA._id,
      year: 2026,
      month: 'November',
    },
    {
      user: alex._id,
      action: 'created project "Creator Partnership Deck"',
      entityType: 'project',
      year: 2026,
      month: 'December',
    },
  ]);

  console.log('Seed data created successfully.');
}

// Run when executed directly from CLI
if (process.argv[1] && process.argv[1].endsWith('seedData.js')) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
