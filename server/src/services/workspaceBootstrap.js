import Role from '../models/Role.js';
import SystemSetting from '../models/SystemSetting.js';
import Folder from '../models/Folder.js';

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export async function ensureWorkspaceDefaults(adminUserId) {
  // 1. Ensure Roles
  const roleDefs = [
    {
      name: 'ADMIN',
      description: 'Full platform administrator access including users, security audit, and API key manager',
      permissions: ['users:manage', 'projects:all', 'clients:manage', 'uploads:admin', 'audit:read', 'apikeys:manage', 'settings:admin'],
    },
    {
      name: 'USER',
      description: 'Workspace member access to assigned/personal projects, shared resources, and AI support',
      permissions: ['projects:assigned', 'projects:personal', 'files:manage_own', 'clients:view_assigned', 'ai:support', 'settings:user'],
    },
  ];

  for (const r of roleDefs) {
    await Role.findOneAndUpdate({ name: r.name }, r, { upsert: true, new: true });
  }

  // 2. Ensure System Settings
  await SystemSetting.findOneAndUpdate({ key: 'global' }, { $setOnInsert: { key: 'global' } }, { upsert: true });

  if (!adminUserId) return;

  // 3. Ensure Google Drive-style root folders for Admin Resources & Monthly Workspace
  const adminResourceSubfolders = ['Documents', 'Images', 'Videos', 'Shared Resources', 'Project Resources'];
  for (const name of adminResourceSubfolders) {
    await Folder.findOneAndUpdate(
      { section: 'Admin Resources', parent: null, name },
      {
        $setOnInsert: {
          name,
          section: 'Admin Resources',
          parent: null,
          owner: adminUserId,
          isPublicToUsers: true,
          isSystem: true,
        },
      },
      { upsert: true }
    );
  }

  for (let i = 0; i < MONTH_NAMES.length; i++) {
    await Folder.findOneAndUpdate(
      { section: 'Monthly Workspace', parent: null, name: MONTH_NAMES[i] },
      {
        $setOnInsert: {
          name: MONTH_NAMES[i],
          section: 'Monthly Workspace',
          parent: null,
          owner: adminUserId,
          isPublicToUsers: true,
          isSystem: true,
          month: i + 1,
        },
      },
      { upsert: true }
    );
  }
}
