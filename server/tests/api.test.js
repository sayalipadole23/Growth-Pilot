import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seed/seedData.js';
import { isFFmpegAvailable } from '../src/services/aiService.js';

let mongod;
let app;
let adminToken;
let userToken;
let createdProjectId;
let createdClientId;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabase();
  app = createApp();
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('1. Health & Auth: Admin and User login with JWT', async () => {
  const health = await request(app).get('/api/health');
  assert.equal(health.status, 200);

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@workspaceai.com', password: 'Admin@123' });
  assert.equal(adminLogin.status, 200);
  assert.ok(adminLogin.body.token);
  assert.equal(adminLogin.body.user.role, 'admin');
  adminToken = adminLogin.body.token;

  const userLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'alex@workspaceai.com', password: 'User@123' });
  assert.equal(userLogin.status, 200);
  assert.ok(userLogin.body.token);
  assert.equal(userLogin.body.user.role, 'user');
  userToken = userLogin.body.token;
});

test('2. RBAC: Standard user cannot access Admin User Management or Admin Uploads upload', async () => {
  const usersRes = await request(app)
    .get('/api/users')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(usersRes.status, 403);

  const folderRes = await request(app)
    .post('/api/admin-uploads/folders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ name: 'Unauthorized Folder' });
  assert.equal(folderRes.status, 403);
});

test('3. Projects CRUD & Automatic Month/Year Folder Organization', async () => {
  const createRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      name: 'Summer Launch Video',
      description: 'Automated folder test',
      category: 'Video Production',
      creationDate: '2026-07-15',
      status: 'In Progress',
    });

  assert.equal(createRes.status, 201);
  assert.equal(createRes.body.project.year, 2026);
  assert.equal(createRes.body.project.month, 'July');
  createdProjectId = createRes.body.project._id;

  const treeRes = await request(app)
    .get('/api/projects/folders/tree?year=2026&scope=my')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(treeRes.status, 200);
  assert.ok(treeRes.body.monthCounts.July >= 1);

  const noteRes = await request(app)
    .post(`/api/projects/${createdProjectId}/notes`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ content: 'First milestone ready' });
  assert.equal(noteRes.status, 201);
  assert.equal(noteRes.body.project.notes.length, 1);
});

test('4. Client Onboarding creates 6 subfolders & requirements', async () => {
  const clientRes = await request(app)
    .post('/api/clients')
    .set('Authorization', `Bearer ${adminToken}`)
    .field('companyName', 'Apex Studio')
    .field('contactPerson', 'Jordan Lee')
    .field('email', 'jordan@apexstudio.com')
    .field('projectType', 'Brand Growth')
    .field('initialRequirements', 'Logo Kit\nLaunch Video');

  assert.equal(clientRes.status, 201);
  createdClientId = clientRes.body.client._id;

  const detailRes = await request(app)
    .get(`/api/clients/${createdClientId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.body.client.requirements.length, 2);
  // 1 root folder + 6 subfolders = 7 folder records
  assert.equal(detailRes.body.client.folders.length, 7);
});

test('5. Admin Uploads: Upload, Share with User, User sees only shared files', async () => {
  const usersRes = await request(app)
    .get('/api/users')
    .set('Authorization', `Bearer ${adminToken}`);
  const alex = usersRes.body.users.find((u) => u.email === 'alex@workspaceai.com');

  const uploadRes = await request(app)
    .post('/api/admin-uploads')
    .set('Authorization', `Bearer ${adminToken}`)
    .field('description', 'Brand guidelines PDF')
    .field('tags', 'guidelines,branding')
    .attach('files', Buffer.from('Sample brand guide content'), 'brand-guide.txt');

  assert.equal(uploadRes.status, 201);
  const fileId = uploadRes.body.files[0]._id;

  // Before sharing, user sees 0
  const beforeShare = await request(app)
    .get('/api/admin-uploads')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(beforeShare.body.files.length, 0);

  // Admin shares with Alex
  const shareRes = await request(app)
    .put(`/api/admin-uploads/${fileId}/share`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ userIds: [alex._id] });
  assert.equal(shareRes.status, 200);

  // After sharing, user sees 1
  const afterShare = await request(app)
    .get('/api/admin-uploads')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(afterShare.body.files.length, 1);
});

test('6. Dashboard, Monthly Reports, Search, Notifications & FFmpeg availability', async () => {
  const dash = await request(app)
    .get('/api/dashboard/overview')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(dash.status, 200);
  assert.ok(dash.body.stats.totalProjects >= 4);

  const report = await request(app)
    .get('/api/reports/monthly?year=2026')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(report.status, 200);
  assert.equal(report.body.monthlyChart.length, 12);

  const searchRes = await request(app)
    .get('/api/search?q=Apex')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(searchRes.status, 200);
  assert.ok(searchRes.body.clients.length >= 1);

  const notifRes = await request(app)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(notifRes.status, 200);
  assert.ok(notifRes.body.notifications.length >= 1);

  assert.equal(isFFmpegAvailable(), true);
});
