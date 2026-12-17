import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../../design/growthpilot-wireframes.excalidraw');

let idCounter = 1;
const uid = (prefix = 'gp') => `${prefix}_${idCounter++}`;

const elements = [];

function rect(x, y, w, h, opts = {}) {
  const id = uid('rect');
  elements.push({
    id,
    type: 'rectangle',
    x,
    y,
    width: w,
    height: h,
    angle: 0,
    strokeColor: opts.stroke || '#1E293B',
    backgroundColor: opts.fill || 'transparent',
    fillStyle: 'solid',
    strokeWidth: opts.strokeWidth || 1.5,
    strokeStyle: opts.dashed ? 'dashed' : 'solid',
    roughness: 0,
    opacity: 100,
    groupIds: [],
    roundness: { type: 3, value: opts.radius ?? 8 },
    seed: idCounter * 13,
    version: 1,
    versionNonce: idCounter * 17,
    isDeleted: false,
    boundElements: null,
    updated: Date.now(),
    link: null,
    locked: false,
  });
  return id;
}

function text(x, y, content, opts = {}) {
  const id = uid('txt');
  const lines = String(content).split('\n');
  const fontSize = opts.size || 14;
  elements.push({
    id,
    type: 'text',
    x,
    y,
    width: opts.w || Math.max(80, Math.max(...lines.map((l) => l.length)) * fontSize * 0.6),
    height: lines.length * fontSize * 1.35,
    angle: 0,
    strokeColor: opts.color || '#0F172A',
    backgroundColor: 'transparent',
    fillStyle: 'solid',
    strokeWidth: 1,
    strokeStyle: 'solid',
    roughness: 0,
    opacity: 100,
    groupIds: [],
    roundness: null,
    seed: idCounter * 19,
    version: 1,
    versionNonce: idCounter * 23,
    isDeleted: false,
    boundElements: null,
    updated: Date.now(),
    link: null,
    locked: false,
    text: content,
    fontSize,
    fontFamily: 1,
    textAlign: opts.align || 'left',
    verticalAlign: 'top',
    baseline: fontSize,
    containerId: null,
    originalText: content,
  });
  return id;
}

function screenFrame(x, y, title, subtitle) {
  rect(x, y, 420, 290, { fill: '#FFFFFF', stroke: '#2563EB', strokeWidth: 2, radius: 14 });
  rect(x, y, 420, 38, { fill: '#0B1437', stroke: '#0B1437', radius: 10 });
  text(x + 14, y + 10, title, { color: '#FFFFFF', size: 15 });
  text(x + 14, y + 46, subtitle, { color: '#475569', size: 12 });
}

// Header Banner
rect(40, 20, 1780, 90, { fill: '#0B1437', stroke: '#2563EB', strokeWidth: 2, radius: 16 });
text(70, 38, 'GROWTHPILOT — Complete UI/UX Wireframe Blueprint & Screen Navigation', {
  color: '#FFFFFF',
  size: 24,
});
text(70, 72, 'Tagline: "Organize Smarter. Work Better. Grow Faster."  |  Navy (#0B1437) · Electric Blue (#2563EB) · Violet (#7C3AED)', {
  color: '#93C5FD',
  size: 13,
});

// Row 1: Auth & Dashboards
screenFrame(40, 140, '01. Login & Recovery (/login)', 'Email, Password, Remember Me, Forgot Password, Role Demo');
rect(60, 215, 170, 195, { fill: '#0B1437', stroke: '#7C3AED' });
text(72, 230, 'GROWTHPILOT\nLogo + Tagline\nSecurity Highlights', { color: '#E2E8F0', size: 12 });
rect(245, 215, 195, 195, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(258, 230, 'Sign In Card\n[Email Input]\n[Password Input]\n[x] Remember Me\n[Sign In CTA]\n[Admin] [User]', { color: '#0F172A', size: 12 });

screenFrame(500, 140, '02. Admin Dashboard (/admin/dashboard)', '8 KPIs, Analytics Charts, Logins, Security Alerts');
rect(516, 210, 72, 204, { fill: '#0B1437', stroke: '#0B1437' });
text(522, 222, 'Sidebar\nDash\nRepo\nClients\nMonth\nAudit\nKeys', { color: '#CBD5E1', size: 11 });
for (let i = 0; i < 4; i++) {
  rect(600 + i * 76, 210, 68, 42, { fill: '#EFF6FF', stroke: '#93C5FD' });
  text(608 + i * 76, 223, `KPI ${i + 1}`, { size: 11, color: '#1D4ED8' });
}
rect(600, 264, 190, 82, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(612, 276, 'Monthly Activity\nAnalytics Chart', { size: 12 });
rect(800, 264, 104, 82, { fill: '#F5F3FF', stroke: '#C4B5FD' });
text(810, 276, 'Completion\nChart', { size: 12, color: '#6D28D9' });
rect(600, 356, 304, 56, { fill: '#FEF2F2', stroke: '#FCA5A5' });
text(612, 368, 'Recent Logins · Uploaded Docs · Security Alerts', { size: 11, color: '#991B1B' });

screenFrame(960, 140, '03. User Dashboard (/dashboard)', 'Welcome, My KPIs, Deadlines, Monthly Summary');
rect(976, 210, 72, 204, { fill: '#0B1437', stroke: '#0B1437' });
rect(1060, 210, 304, 48, { fill: '#2563EB', stroke: '#1D4ED8' });
text(1074, 225, 'Welcome Back Banner + Quick Actions', { color: '#FFFFFF', size: 12 });
for (let i = 0; i < 4; i++) {
  rect(1060 + i * 76, 268, 68, 42, { fill: '#F8FAFC', stroke: '#CBD5E1' });
  text(1066 + i * 76, 281, `My ${i + 1}`, { size: 11 });
}
rect(1060, 322, 150, 90, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(1072, 336, 'Monthly Work\nSummary Chart', { size: 12 });
rect(1220, 322, 144, 90, { fill: '#FFFBEB', stroke: '#FCD34D' });
text(1232, 336, 'Project Deadlines\n& Notifications', { size: 12, color: '#92400E' });

screenFrame(1420, 140, '04. Project Repository (/repository)', 'Google Drive Style: My Projects, Admin, Client, Monthly');
rect(1436, 210, 118, 204, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(1444, 220, 'GROWTHPILOT\n> My Projects\n  - Source Code\n  - Docs\n> Admin Res.\n> Client WS\n> Monthly WS', { size: 11 });
rect(1564, 210, 260, 44, { fill: '#EFF6FF', stroke: '#2563EB', dashed: true });
text(1576, 224, 'Drag & Drop Multi-File Upload Zone', { size: 12, color: '#1D4ED8' });
rect(1564, 264, 260, 150, { fill: '#FFFFFF', stroke: '#CBD5E1' });
text(1576, 276, 'Breadcrumbs | Search | Sort\nFolder Cards + File Table\nPreview · Download · Rename · Delete', { size: 12 });

// Row 2: Clients, Monthly, Admin Uploads, AI Support
screenFrame(40, 470, '05. Client Onboarding (/clients)', 'CRM Profile, Requirements, Notes, User Assignment');
rect(56, 540, 130, 200, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(64, 552, 'Clients List\n- Search / Filter\n- Status Badges\n  New / Progress\n  Review / Done', { size: 11 });
rect(196, 540, 248, 200, { fill: '#FFFFFF', stroke: '#CBD5E1' });
text(208, 552, 'Client Profile + Budget/Deadline\n[Requirements] [Reference Files]\n[Meeting Notes] [History]\nAssigned Users + Status Select', { size: 12 });

screenFrame(500, 470, '06. Monthly Workspace (/monthly)', '12 Months, Custom Work Date, Calendar & Reports');
rect(516, 540, 388, 36, { fill: '#F5F3FF', stroke: '#C4B5FD' });
text(528, 550, 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov DEC', { size: 11, color: '#5B21B6' });
rect(516, 586, 220, 154, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(528, 600, 'Calendar View / Activity Grid\nAuto-organized by Work Date\nProjects, Tasks, Notes, Files', { size: 12 });
rect(746, 586, 158, 154, { fill: '#FFFFFF', stroke: '#CBD5E1' });
text(756, 600, 'Monthly Progress\nChart & Export\n(CSV / PDF)', { size: 12 });

screenFrame(960, 470, '07. Admin Uploads (/admin/uploads)', 'Categories, Multi-Upload, User Access Permissions');
rect(976, 540, 388, 54, { fill: '#EFF6FF', stroke: '#93C5FD', dashed: true });
text(990, 558, 'Upload PDF, DOCX, XLSX, Images, Videos, ZIP', { size: 12, color: '#1D4ED8' });
rect(976, 604, 388, 136, { fill: '#FFFFFF', stroke: '#CBD5E1' });
text(990, 618, 'Category Filter · Month Tag · Assign to Users\nResource History & Permission Matrix', { size: 12 });

screenFrame(1420, 470, '08. AI Support Assistant (/ai-support)', 'Platform-Only Troubleshooting + Floating Chatbot');
rect(1436, 540, 110, 200, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(1444, 552, 'Chat History\n+ New Issue\n- Upload Error\n- 401 Help', { size: 11 });
rect(1556, 540, 268, 200, { fill: '#FFFFFF', stroke: '#7C3AED' });
text(1568, 552, 'Context Badge: [Active Module]\nSuggested Questions\nStep-by-Step Solution\n[Copy] [Helpful] [Report Issue]', { size: 12, color: '#4C1D95' });

// Row 3: Security Audit, API Key Manager, Notifications, Settings
screenFrame(40, 800, '09. Security & Audit Center', 'Immutable LOG-001 Table, IP Tracking, CSV Export');
rect(56, 870, 388, 42, { fill: '#FEF2F2', stroke: '#FCA5A5' });
text(68, 883, 'Logins | Success | Failed | Active | Logouts | Suspicious', { size: 11, color: '#991B1B' });
rect(56, 922, 388, 150, { fill: '#FFFFFF', stroke: '#CBD5E1' });
text(68, 936, 'Filters: User ID · Name · Activity · IP · Date · Status\nLOG-001 | USR-102 | Rahul | LOGIN | 192.168.x.x | OK\n[Export CSV]  (No Edit / Delete Allowed)', { size: 11 });

screenFrame(500, 800, '10. API Key Manager & Failover', 'Encrypted Keys, Masked View, Auto Quota Switching');
rect(516, 870, 388, 46, { fill: '#ECFDF5', stroke: '#6EE7B7' });
text(528, 885, 'Primary: AIza****9F2A [ACTIVE] -> Backup: AIza****3K8Q', { size: 11, color: '#065F46' });
rect(516, 926, 388, 146, { fill: '#FFFFFF', stroke: '#CBD5E1' });
text(528, 940, 'Add Key · Provider · Priority · Test Connection\nAuto Failover Engine + Retry-After + Usage Logs', { size: 12 });

screenFrame(960, 800, '11. Notifications Center', 'Unread Badge, Mark Read, Security & Project Alerts');
rect(976, 870, 388, 202, { fill: '#FFFFFF', stroke: '#CBD5E1' });
text(990, 886, 'Bell Dropdown + Full Notification History\n- Project Assigned / Status Changed\n- Admin Resource Shared / Deadline\n- Security & API Failover Alerts\n[Mark All Read]  [Admin Announcement]', { size: 12 });

screenFrame(1420, 800, '12. Settings (Admin 9 Tabs / User 5 Tabs)', 'Role-Separated Configuration & Session Control');
rect(1436, 870, 388, 202, { fill: '#F8FAFC', stroke: '#CBD5E1' });
text(1450, 886, 'ADMIN (9): General · Users · Security · API Keys\nStorage · Notifications · Audit · Sessions · Prefs\n\nUSER (5): Profile · Password · Notifications\nTheme (Light/Dark) · Active Sessions', { size: 12 });

const doc = {
  type: 'excalidraw',
  version: 2,
  source: 'https://excalidraw.com',
  elements,
  appState: {
    gridSize: 20,
    viewBackgroundColor: '#F4F7FE',
  },
  files: {},
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(doc, null, 2), 'utf8');
console.log(`Generated GROWTHPILOT Excalidraw wireframes (${elements.length} elements) -> ${outPath}`);
