import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Bot,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CloudUpload,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import 'bootstrap/dist/css/bootstrap.min.css';
import '../styles/growthpilot.css';
import './prototype.css';
import BrandLogo from '../components/BrandLogo';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const ADMIN_MENU = [
  { id: 'dashboard', label: 'Admin Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { id: 'repository', label: 'Project Repository', icon: FolderOpen, group: 'Workspace' },
  { id: 'clients', label: 'Client Onboarding', icon: Briefcase, group: 'Workspace' },
  { id: 'monthly', label: 'Monthly Workspace', icon: Calendar, group: 'Workspace' },
  { id: 'uploads', label: 'Admin Uploads', icon: CloudUpload, group: 'Workspace' },
  { id: 'audit', label: 'Security & Audit', icon: Shield, group: 'Security & AI' },
  { id: 'apikeys', label: 'API Key Manager', icon: KeyRound, group: 'Security & AI' },
  { id: 'ai', label: 'AI Support Assistant', icon: Bot, group: 'Security & AI' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'System' },
  { id: 'settings', label: 'Admin Settings', icon: Settings, group: 'System' },
];

const USER_MENU = [
  { id: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { id: 'repository', label: 'My Repository', icon: FolderOpen, group: 'Workspace' },
  { id: 'clients', label: 'Assigned Clients', icon: Briefcase, group: 'Workspace' },
  { id: 'monthly', label: 'Monthly Workspace', icon: Calendar, group: 'Workspace' },
  { id: 'ai', label: 'AI Support Assistant', icon: Bot, group: 'Support' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'System' },
  { id: 'settings', label: 'Profile & Settings', icon: Settings, group: 'System' },
];

const ACTIVITY_SERIES = [
  { month: 'Jul', projects: 12, files: 48, logins: 140 },
  { month: 'Aug', projects: 15, files: 62, logins: 175 },
  { month: 'Sep', projects: 18, files: 71, logins: 192 },
  { month: 'Oct', projects: 22, files: 89, logins: 215 },
  { month: 'Nov', projects: 26, files: 104, logins: 248 },
  { month: 'Dec', projects: 31, files: 128, logins: 284 },
];

const COMPLETION_DATA = [
  { name: 'Completed', value: 18, color: '#10B981' },
  { name: 'In Progress', value: 9, color: '#2563EB' },
  { name: 'Pending', value: 4, color: '#F59E0B' },
];

const REPO_TREE = {
  'My Projects': {
    'Project 1 - FinTech Portal': ['Source Code', 'Documentation', 'Screenshots', 'Reports'],
    'Project 2 - Cloud Migration': ['Source Code', 'Documentation', 'Screenshots', 'Reports'],
  },
  'Admin Resources': {
    Documents: ['Onboarding SOP', 'Security Policies'],
    Images: ['Brand Assets'],
    Videos: ['Training Walkthroughs'],
    'Shared Resources': ['Client Templates'],
  },
  'Client Workspace': {
    'Apex Dynamics': ['Requirements', 'Reference Files', 'Deliverables'],
    'Nova Health': ['Requirements', 'Reference Files', 'Deliverables'],
  },
  'Monthly Workspace': {
    December: ['Projects', 'Reports', 'Meeting Notes'],
    November: ['Projects', 'Reports', 'Meeting Notes'],
  },
};

const INITIAL_FILES = [
  { id: 'f1', root: 'My Projects', folder: 'Documentation', name: 'Architecture_Spec_v2.pdf', type: 'PDF', size: '2.4 MB', uploader: 'Rahul Sharma', date: '2026-12-16' },
  { id: 'f2', root: 'My Projects', folder: 'Source Code', name: 'auth-middleware.zip', type: 'ZIP', size: '8.1 MB', uploader: 'Ananya Verma', date: '2026-12-15' },
  { id: 'f3', root: 'My Projects', folder: 'Screenshots', name: 'Dashboard_DarkMode.png', type: 'PNG', size: '1.3 MB', uploader: 'Rahul Sharma', date: '2026-12-14' },
  { id: 'f4', root: 'Admin Resources', folder: 'Documents', name: 'GROWTHPILOT_Security_Handbook.docx', type: 'DOCX', size: '940 KB', uploader: 'Admin Priya', date: '2026-12-12' },
  { id: 'f5', root: 'Client Workspace', folder: 'Requirements', name: 'Apex_Requirements_Matrix.xlsx', type: 'XLSX', size: '610 KB', uploader: 'Admin Priya', date: '2026-12-10' },
];

const INITIAL_CLIENTS = [
  {
    id: 'CL-201',
    name: 'Vikram Mehta',
    company: 'Apex Dynamics',
    email: 'vikram@apexdynamics.io',
    phone: '+1 (415) 890-2211',
    website: 'https://apexdynamics.io',
    project: 'Enterprise Analytics Suite',
    category: 'SaaS Platform',
    budget: '$38,000',
    deadline: '2027-01-25',
    tech: ['React', 'Node.js', 'MongoDB', 'Gemini API'],
    status: 'In Progress',
    progress: 68,
    assignedTo: ['Rahul Sharma', 'Ananya Verma'],
    requirements: [
      { title: 'Role-isolated executive dashboard', status: 'Completed' },
      { title: 'Automated monthly CSV & PDF reports', status: 'In Progress' },
    ],
    notes: 'Client approved phase-1 wireframes during Dec 14 sync.',
  },
  {
    id: 'CL-202',
    name: 'Elena Rostova',
    company: 'Nova Health Systems',
    email: 'elena@novahealth.org',
    phone: '+1 (312) 440-9810',
    website: 'https://novahealth.org',
    project: 'Patient Portal Modernization',
    category: 'Healthcare Web App',
    budget: '$52,000',
    deadline: '2027-02-18',
    tech: ['React', 'Express', 'MongoDB', 'Bootstrap 5'],
    status: 'Requirements Received',
    progress: 35,
    assignedTo: ['Rahul Sharma'],
    requirements: [
      { title: 'HIPAA-ready audit log viewer', status: 'In Progress' },
      { title: 'Encrypted document upload vault', status: 'Pending' },
    ],
    notes: 'Reference architecture PDF uploaded to Client Workspace.',
  },
];

const INITIAL_AUDIT_LOGS = [
  { logId: 'LOG-001', userId: 'USR-102', name: 'Rahul Sharma', role: 'USER', type: 'LOGIN', desc: 'Authenticated via JWT + HTTP-only cookie', ip: '192.168.1.42', device: 'Chrome 131 / Windows 11', time: '2026-12-17 14:12:08', status: 'SUCCESS' },
  { logId: 'LOG-002', userId: 'USR-001', name: 'Priya Nair', role: 'ADMIN', type: 'API_KEY_ADDED', desc: 'Added Gemini Backup Key (AIza****3K8Q)', ip: '10.0.4.18', device: 'Edge 131 / Windows 11', time: '2026-12-17 13:48:22', status: 'SUCCESS' },
  { logId: 'LOG-003', userId: 'USR-109', name: 'Unknown Attempt', role: 'USER', type: 'LOGIN_FAILED', desc: 'Invalid password (3rd consecutive attempt)', ip: '45.118.22.91', device: 'Firefox 133 / Linux', time: '2026-12-17 12:55:41', status: 'FAILURE' },
  { logId: 'LOG-004', userId: 'USR-104', name: 'Ananya Verma', role: 'USER', type: 'FILE_UPLOADED', desc: 'Uploaded auth-middleware.zip to Project 1', ip: '192.168.1.65', device: 'Chrome 131 / macOS', time: '2026-12-17 11:20:15', status: 'SUCCESS' },
];

const INITIAL_KEYS = [
  { id: 'k1', provider: 'Google Gemini', label: 'Primary Production Key', masked: 'AIza****9F2A', priority: 1, status: 'Active', connection: 'Healthy', lastUsed: '2 mins ago', lastError: 'None', quota: '82% available' },
  { id: 'k2', provider: 'Google Gemini', label: 'Secondary Failover Key', masked: 'AIza****3K8Q', priority: 2, status: 'Backup', connection: 'Healthy', lastUsed: '1 day ago', lastError: 'None', quota: '100% available' },
  { id: 'k3', provider: 'Configurable LLM', label: 'Emergency Tertiary Key', masked: 'sk-****71B9', priority: 3, status: 'Backup', connection: 'Standby', lastUsed: 'Never', lastError: 'None', quota: '100% available' },
];

function getTroubleshootingReply(question) {
  const q = question.toLowerCase();
  if (q.includes('upload') || q.includes('file') || q.includes('413')) {
    return 'Check the allowed file format (PDF, DOCX, XLSX, PNG, JPG, MP4, ZIP), confirm the file size is within the configured upload limit, and verify your network connection. If you see a 413 or validation error, compress large bundles into a ZIP or split multi-file uploads.';
  }
  if (q.includes('401') || q.includes('login') || q.includes('session') || q.includes('token')) {
    return 'A 401 Unauthorized error means your JWT session cookie or token expired or was invalidated. Sign out and log back in; if Remember Me was unchecked, sessions expire automatically on browser timeout. Admins can inspect session expiration under Settings -> Session Management.';
  }
  if (q.includes('access') || q.includes('project') || q.includes('403') || q.includes('permission')) {
    return 'Project access is strictly enforced via RBAC. Verify you are signed in with the right account and confirm with your Admin that you are assigned as a project member or granted permission on the Admin Resource folder.';
  }
  if (q.includes('client') || q.includes('onboard') || q.includes('requirement')) {
    return 'To onboard a client, open Client Onboarding (Admin), click "Onboard Client", fill in required project details and deadline, then assign team members. Reference files and meeting notes are automatically linked to the Client Workspace folder.';
  }
  if (q.includes('password') || q.includes('api key') || q.includes('secret')) {
    return 'Security Policy: GROWTHPILOT AI cannot reveal passwords, JWT tokens, raw API keys, or private user records, nor execute admin actions directly. Admins can manage masked keys in the API Key Manager.';
  }
  return 'I am the GROWTHPILOT AI Support Assistant. I can help troubleshoot dashboard navigation, Project Repository uploads/folders, 401/403 authentication errors, Client Onboarding workflows, and Monthly Workspace records. Try asking about a specific screen or error code.';
}

export default function PrototypeApp() {
  const [loggedIn, setLoggedIn] = useState(true);
  const [role, setRole] = useState('ADMIN');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePage, setActivePage] = useState('dashboard');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Repo state
  const [activeRoot, setActiveRoot] = useState('My Projects');
  const [activeFolder, setActiveFolder] = useState('Documentation');
  const [files, setFiles] = useState(INITIAL_FILES);
  const [fileSearch, setFileSearch] = useState('');
  const [previewFile, setPreviewFile] = useState(null);

  // Client state
  const [clients, setClients] = useState(INITIAL_CLIENTS);
  const [selectedClientId, setSelectedClientId] = useState('CL-201');
  const [clientTab, setClientTab] = useState('requirements');

  // Monthly workspace state
  const [selectedMonth, setSelectedMonth] = useState(11); // December
  const [monthlyView, setMonthlyView] = useState('grid');

  // Security & Audit state
  const [auditSearch, setAuditSearch] = useState('');
  const [auditStatusFilter, setAuditStatusFilter] = useState('ALL');

  // API Key Manager state
  const [apiKeys, setApiKeys] = useState(INITIAL_KEYS);
  const [failoverEvents, setFailoverEvents] = useState([
    'System initialized with Priority #1 Google Gemini key (AIza****9F2A).',
  ]);

  // AI Support state
  const [aiOpenDrawer, setAiOpenDrawer] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState([
    {
      id: 'm1',
      sender: 'ai',
      text: 'Hello! I am GROWTHPILOT AI Support. Ask me anything about navigating modules, troubleshooting uploads, resolving 401/403 errors, or managing client & monthly workspaces.',
      feedback: null,
    },
  ]);

  // Notifications & Settings
  const [notifications, setNotifications] = useState([
    { id: 'n1', title: 'New project assigned: Enterprise Analytics Suite', time: '10m ago', unread: true, kind: 'Project' },
    { id: 'n2', title: 'Suspicious login blocked from 45.118.22.91', time: '1h ago', unread: true, kind: 'Security' },
    { id: 'n3', title: 'Client Nova Health uploaded reference specs', time: '3h ago', unread: false, kind: 'Client' },
  ]);
  const [settingsTab, setSettingsTab] = useState(0);

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const menu = role === 'ADMIN' ? ADMIN_MENU : USER_MENU;
  const unreadCount = notifications.filter((n) => n.unread).length;

  const filteredFiles = useMemo(() => {
    return files.filter(
      (f) =>
        f.root === activeRoot &&
        (!fileSearch || f.name.toLowerCase().includes(fileSearch.toLowerCase()))
    );
  }, [files, activeRoot, fileSearch]);

  const selectedClient = clients.find((c) => c.id === selectedClientId) || clients[0];

  const filteredLogs = useMemo(() => {
    return INITIAL_AUDIT_LOGS.filter((log) => {
      const matchText =
        !auditSearch ||
        log.userId.toLowerCase().includes(auditSearch.toLowerCase()) ||
        log.name.toLowerCase().includes(auditSearch.toLowerCase()) ||
        log.ip.includes(auditSearch);
      const matchStatus = auditStatusFilter === 'ALL' || log.status === auditStatusFilter;
      return matchText && matchStatus;
    });
  }, [auditSearch, auditStatusFilter]);

  const sendAiPrompt = (presetText) => {
    const query = (presetText ?? aiInput).trim();
    if (!query) return;
    const reply = getTroubleshootingReply(query);
    setAiMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: query },
      { id: `a-${Date.now() + 1}`, sender: 'ai', text: reply, feedback: null },
    ]);
    if (!presetText) setAiInput('');
  };

  const simulateFailover = () => {
    setApiKeys((prev) => {
      const activeIdx = prev.findIndex((k) => k.status === 'Active');
      const nextIdx = prev.findIndex((k, idx) => idx > activeIdx && k.status === 'Backup');
      if (activeIdx === -1 || nextIdx === -1) {
        setFailoverEvents((ev) => [
          `[${new Date().toLocaleTimeString()}] All configured keys exhausted! Admin notified to add a new authorized key.`,
          ...ev,
        ]);
        notify('All API keys exhausted — Admin notification dispatched');
        return prev.map((k) => (k.status === 'Active' ? { ...k, status: 'Exhausted', lastError: '429 RESOURCE_EXHAUSTED' } : k));
      }
      const nextKey = prev[nextIdx];
      const oldKey = prev[activeIdx];
      setFailoverEvents((ev) => [
        `[${new Date().toLocaleTimeString()}] Quota hit on ${oldKey.masked}. Switched automatically to ${nextKey.masked} (${nextKey.label}).`,
        ...ev,
      ]);
      notify(`Failover succeeded: Switched to ${nextKey.masked}`);
      return prev.map((k, idx) => {
        if (idx === activeIdx) return { ...k, status: 'Exhausted', connection: 'Rate Limited', lastError: '429 Quota Exceeded (Retry-After: 60s)' };
        if (idx === nextIdx) return { ...k, status: 'Active', connection: 'Healthy', lastUsed: 'Just now' };
        return k;
      });
    });
  };

  const handleRoleSwitch = (newRole) => {
    setRole(newRole);
    setActivePage('dashboard');
    setSettingsTab(0);
    notify(`Switched Prototype View to ${newRole}`);
  };

  if (!loggedIn) {
    return (
      <div data-theme={darkMode ? 'dark' : 'light'} className="min-vh-100 d-flex align-items-center justify-content-center p-3" style={{ background: 'var(--gp-bg)' }}>
        <div className="gp-card overflow-hidden w-100" style={{ maxWidth: 960 }}>
          <div className="row g-0">
            <div className="col-lg-6 p-4 p-md-5 text-white d-flex flex-column justify-content-between" style={{ background: 'linear-gradient(145deg, #0B1437 0%, #1D4ED8 58%, #7C3AED 100%)' }}>
              <div>
                <BrandLogo size={44} lightText showTagline />
                <h2 className="fw-bold mt-4 mb-3">Centralized Project, Client & Security Workspace</h2>
                <p className="opacity-75 small">
                  Interactive UI/UX Prototype demonstrating role-isolated dashboards, Google Drive repository,
                  client onboarding, security audit center, and Gemini AI support with API key failover.
                </p>
              </div>
              <div className="d-flex flex-column gap-2 small opacity-90 mt-4">
                <div><CheckCircle2 size={15} className="me-2" />JWT + HTTP-only Cookie Authentication & RBAC</div>
                <div><CheckCircle2 size={15} className="me-2" />Immutable Audit Logs & Suspicious Login Alerts</div>
                <div><CheckCircle2 size={15} className="me-2" />Automatic API Key Failover Engine</div>
              </div>
            </div>
            <div className="col-lg-6 p-4 p-md-5">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="gp-proto-badge">CLICKABLE PROTOTYPE</span>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setDarkMode((d) => !d)}>
                  {darkMode ? <Sun size={15} /> : <Moon size={15} />}
                </button>
              </div>
              <h4 className="fw-bold mb-1">Sign in to GROWTHPILOT</h4>
              <p className="text-muted small mb-4">Enter your workspace credentials or pick a prototype role below.</p>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Email Address</label>
                <input type="email" className="form-control" defaultValue={role === 'ADMIN' ? 'admin@growthpilot.io' : 'rahul@growthpilot.io'} />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Password</label>
                <input type="password" className="form-control" defaultValue="••••••••••••" />
              </div>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div className="form-check">
                  <input className="form-check-input" type="checkbox" id="protoRemember" defaultChecked />
                  <label className="form-check-label small" htmlFor="protoRemember">Remember Me</label>
                </div>
                <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => setShowForgotModal(true)}>
                  Forgot Password?
                </button>
              </div>
              <button className="btn btn-gp-primary w-100 py-2 mb-3" onClick={() => setLoggedIn(true)}>
                Login to Workspace
              </button>
              <div className="d-flex gap-2">
                <button className="btn btn-outline-primary btn-sm flex-fill" onClick={() => { setRole('ADMIN'); setLoggedIn(true); }}>
                  Demo as ADMIN
                </button>
                <button className="btn btn-outline-secondary btn-sm flex-fill" onClick={() => { setRole('USER'); setLoggedIn(true); }}>
                  Demo as USER
                </button>
              </div>
            </div>
          </div>
        </div>

        {showForgotModal && (
          <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.55)' }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content p-3">
                <div className="modal-header border-0">
                  <h5 className="modal-title fw-bold">Reset Password</h5>
                  <button className="btn-close" onClick={() => setShowForgotModal(false)} />
                </div>
                <div className="modal-body">
                  <p className="small text-muted">Enter your registered GROWTHPILOT email to receive a secure reset token.</p>
                  <input type="email" className="form-control" placeholder="name@company.com" />
                </div>
                <div className="modal-footer border-0">
                  <button className="btn btn-secondary btn-sm" onClick={() => setShowForgotModal(false)}>Cancel</button>
                  <button className="btn btn-gp-primary btn-sm" onClick={() => { setShowForgotModal(false); notify('Password reset instructions sent (prototype)'); }}>
                    Send Reset Link
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const adminSettingsTabs = [
    'General Settings', 'User Management', 'Security Settings', 'API Key Manager',
    'File Storage Settings', 'Notification Settings', 'Audit Log Configuration', 'Session Management', 'System Preferences',
  ];
  const userSettingsTabs = [
    'Personal Profile', 'Change Password', 'Notification Preferences', 'Theme Selection', 'Session Management',
  ];
  const activeSettingsTabs = role === 'ADMIN' ? adminSettingsTabs : userSettingsTabs;

  return (
    <div data-theme={darkMode ? 'dark' : 'light'} className="gp-shell">
      {mobileMenuOpen && <div className="gp-mobile-backdrop d-lg-none" onClick={() => setMobileMenuOpen(false)} />}

      {/* Collapsible Sidebar */}
      <aside className={`gp-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="p-3 d-flex align-items-center justify-content-between border-bottom border-white border-opacity-10">
          <BrandLogo size={36} lightText collapsed={sidebarCollapsed} />
          <button
            className="btn btn-sm text-white-50 p-1 d-none d-lg-inline-flex"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title="Toggle Sidebar"
          >
            <Menu size={18} />
          </button>
        </div>

        <div className="gp-sidebar-nav">
          {menu.map((item, idx) => {
            const prevGroup = idx > 0 ? menu[idx - 1].group : null;
            const Icon = item.icon;
            return (
              <React.Fragment key={item.id}>
                {!sidebarCollapsed && item.group !== prevGroup && (
                  <div className="gp-nav-section-label">{item.group}</div>
                )}
                <button
                  className={`gp-nav-item ${activePage === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenuOpen(false);
                  }}
                  title={item.label}
                >
                  <Icon size={18} />
                  {!sidebarCollapsed && <span className="flex-grow-1">{item.label}</span>}
                  {!sidebarCollapsed && item.id === 'notifications' && unreadCount > 0 && (
                    <span className="badge rounded-pill bg-danger">{unreadCount}</span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="p-3 border-top border-white border-opacity-10">
          <button className="gp-nav-item text-danger-emphasis" onClick={() => setLoggedIn(false)}>
            <LogOut size={18} />
            {!sidebarCollapsed && <span>Sign Out (Login Screen)</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="gp-main">
        {/* Topbar */}
        <header className="gp-topbar d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-sm btn-outline-secondary d-lg-none" onClick={() => setMobileMenuOpen(true)}>
              <Menu size={18} />
            </button>
            <span className="gp-proto-badge">INTERACTIVE PROTOTYPE</span>
            <div className="btn-group btn-group-sm ms-1" role="group" aria-label="Prototype Role Switch">
              <button className={`btn ${role === 'ADMIN' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => handleRoleSwitch('ADMIN')}>
                Admin View
              </button>
              <button className={`btn ${role === 'USER' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => handleRoleSwitch('USER')}>
                User View
              </button>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <a href="/login" className="btn btn-sm btn-outline-secondary d-none d-md-inline-flex align-items-center gap-1">
              <ArrowLeft size={14} /> Live App
            </a>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setDarkMode((d) => !d)} title="Toggle Dark Mode">
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button className="btn btn-sm btn-outline-secondary position-relative" onClick={() => setActivePage('notifications')}>
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.62rem' }}>
                  {unreadCount}
                </span>
              )}
            </button>
            <div className="d-flex align-items-center gap-2 ps-2 border-start">
              <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold" style={{ width: 34, height: 34, background: 'linear-gradient(135deg,#2563EB,#7C3AED)' }}>
                {role === 'ADMIN' ? 'PN' : 'RS'}
              </div>
              <div className="d-none d-sm-block lh-sm">
                <div className="small fw-bold">{role === 'ADMIN' ? 'Priya Nair' : 'Rahul Sharma'}</div>
                <div className="text-muted" style={{ fontSize: '0.7rem' }}>{role}</div>
              </div>
            </div>
          </div>
        </header>

        {toastMsg && (
          <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 1080 }}>
            <div className="toast show align-items-center text-bg-dark border-0 shadow-lg">
              <div className="d-flex">
                <div className="toast-body small">{toastMsg}</div>
                <button className="btn-close btn-close-white me-2 m-auto" onClick={() => setToastMsg('')} />
              </div>
            </div>
          </div>
        )}

        <main className="p-3 p-md-4 flex-grow-1">
          {/* ADMIN DASHBOARD */}
          {activePage === 'dashboard' && role === 'ADMIN' && (
            <div className="d-flex flex-column gap-4">
              <div className="gp-gradient-banner p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                  <span className="badge bg-white bg-opacity-25 mb-2">ADMIN CONTROL CENTER</span>
                  <h3 className="fw-bold mb-1">Welcome back, Priya Nair</h3>
                  <p className="mb-0 opacity-75 small">Organize Smarter. Work Better. Grow Faster. — Workspace health is nominal.</p>
                </div>
                <div className="d-flex gap-2">
                  <select className="form-select form-select-sm bg-white text-dark" defaultValue="2026">
                    <option>2026</option>
                    <option>2025</option>
                  </select>
                  <select className="form-select form-select-sm bg-white text-dark" defaultValue="December">
                    {MONTHS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              <div className="row g-3">
                {[
                  { label: 'Total Users', value: '48', icon: Users, bg: 'rgba(37,99,235,0.12)', color: '#2563EB' },
                  { label: 'Active Users', value: '39', icon: Activity, bg: 'rgba(16,185,129,0.12)', color: '#10B981' },
                  { label: 'Total Projects', value: '31', icon: FolderOpen, bg: 'rgba(124,58,237,0.12)', color: '#7C3AED' },
                  { label: 'Active Projects', value: '9', icon: Clock, bg: 'rgba(14,165,233,0.12)', color: '#0EA5E9' },
                  { label: 'Completed Projects', value: '18', icon: CheckCircle2, bg: 'rgba(16,185,129,0.12)', color: '#10B981' },
                  { label: 'Pending Projects', value: '4', icon: AlertTriangle, bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
                  { label: 'Total Clients', value: '16', icon: Briefcase, bg: 'rgba(37,99,235,0.12)', color: '#2563EB' },
                  { label: 'Uploaded Files', value: '412', icon: CloudUpload, bg: 'rgba(124,58,237,0.12)', color: '#7C3AED' },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="col-6 col-md-4 col-xl-3">
                      <div className="gp-card gp-card-hover p-3 d-flex align-items-center justify-content-between">
                        <div>
                          <div className="text-muted small">{kpi.label}</div>
                          <div className="fs-4 fw-bold mt-1">{kpi.value}</div>
                        </div>
                        <div className="gp-kpi-icon" style={{ background: kpi.bg, color: kpi.color }}>
                          <Icon size={20} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="row g-3">
                <div className="col-lg-8">
                  <div className="gp-card p-3 p-md-4 h-100">
                    <h6 className="fw-bold mb-3">Monthly Activity Analytics</h6>
                    <div style={{ height: 260 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={ACTIVITY_SERIES}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip />
                          <Area type="monotone" dataKey="files" stroke="#2563EB" fill="rgba(37,99,235,0.18)" strokeWidth={2.5} />
                          <Area type="monotone" dataKey="projects" stroke="#7C3AED" fill="rgba(124,58,237,0.16)" strokeWidth={2.5} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
                <div className="col-lg-4">
                  <div className="gp-card p-3 p-md-4 h-100">
                    <h6 className="fw-bold mb-3">Project Completion Breakdown</h6>
                    <div style={{ height: 210 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={COMPLETION_DATA} dataKey="value" innerRadius={52} outerRadius={78} paddingAngle={4}>
                            {COMPLETION_DATA.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="d-flex justify-content-around small">
                      {COMPLETION_DATA.map((d) => (
                        <span key={d.name}><span style={{ color: d.color }}>●</span> {d.name} ({d.value})</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-lg-6">
                  <div className="gp-card p-3 p-md-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h6 className="fw-bold mb-0">Recent Login Activities</h6>
                      <button className="btn btn-sm btn-link p-0" onClick={() => setActivePage('audit')}>Open Audit Center</button>
                    </div>
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead><tr><th>User</th><th>IP</th><th>Status</th></tr></thead>
                        <tbody>
                          {INITIAL_AUDIT_LOGS.slice(0, 3).map((l) => (
                            <tr key={l.logId}>
                              <td className="small fw-semibold">{l.name}</td>
                              <td className="small font-mono">{l.ip}</td>
                              <td><span className={`badge ${l.status === 'SUCCESS' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>{l.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
                <div className="col-lg-6">
                  <div className="gp-card p-3 p-md-4">
                    <h6 className="fw-bold mb-3">System Security Alerts</h6>
                    <div className="alert alert-warning d-flex align-items-center gap-2 py-2 small">
                      <ShieldAlert size={18} />
                      <span>3 failed login attempts detected from IP <code className="font-mono">45.118.22.91</code>.</span>
                    </div>
                    <div className="alert alert-info d-flex align-items-center gap-2 py-2 small mb-0">
                      <KeyRound size={18} />
                      <span>Gemini API Key #1 healthy (82% quota remaining). Failover standby ready.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* USER DASHBOARD */}
          {activePage === 'dashboard' && role === 'USER' && (
            <div className="d-flex flex-column gap-4">
              <div className="gp-gradient-banner p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                  <span className="badge bg-white bg-opacity-25 mb-2">USER WORKSPACE</span>
                  <h3 className="fw-bold mb-1">Welcome back, Rahul Sharma</h3>
                  <p className="mb-0 opacity-75 small">You have 2 active projects and 3 upcoming tasks this week.</p>
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-light btn-sm fw-semibold" onClick={() => setActivePage('repository')}>Open My Repository</button>
                  <button className="btn btn-outline-light btn-sm" onClick={() => setAiOpenDrawer(true)}>Ask AI Support</button>
                </div>
              </div>

              <div className="row g-3">
                {[
                  { label: 'My Total Projects', val: '6', color: '#2563EB' },
                  { label: 'Active Projects', val: '3', color: '#7C3AED' },
                  { label: 'Completed Projects', val: '3', color: '#10B981' },
                  { label: 'Pending Tasks', val: '5', color: '#F59E0B' },
                ].map((c) => (
                  <div key={c.label} className="col-6 col-lg-3">
                    <div className="gp-card gp-card-hover p-3">
                      <div className="text-muted small">{c.label}</div>
                      <div className="fs-3 fw-bold mt-1" style={{ color: c.color }}>{c.val}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="row g-3">
                <div className="col-lg-7">
                  <div className="gp-card p-3 p-md-4 h-100">
                    <h6 className="fw-bold mb-3">Monthly Work Summary</h6>
                    <div style={{ height: 240 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ACTIVITY_SERIES}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="files" fill="#2563EB" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
                <div className="col-lg-5">
                  <div className="gp-card p-3 p-md-4 h-100">
                    <h6 className="fw-bold mb-3">Project Deadlines</h6>
                    <div className="d-flex flex-column gap-2">
                      <div className="p-2 rounded border d-flex justify-content-between align-items-center">
                        <div>
                          <div className="small fw-bold">Enterprise Analytics Suite</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Apex Dynamics · Due Jan 25</div>
                        </div>
                        <span className="badge bg-primary-subtle text-primary">68%</span>
                      </div>
                      <div className="p-2 rounded border d-flex justify-content-between align-items-center">
                        <div>
                          <div className="small fw-bold">Patient Portal Modernization</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Nova Health · Due Feb 18</div>
                        </div>
                        <span className="badge bg-warning-subtle text-warning">35%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROJECT REPOSITORY */}
          {activePage === 'repository' && (
            <div className="row g-3">
              <div className="col-lg-3">
                <div className="gp-card p-3 h-100">
                  <div className="fw-bold small text-uppercase text-muted mb-2">GROWTHPILOT Drive</div>
                  {Object.keys(REPO_TREE).map((rootName) => (
                    <div key={rootName} className="mb-2">
                      <button
                        className={`gp-tree-btn ${activeRoot === rootName ? 'active' : ''}`}
                        onClick={() => setActiveRoot(rootName)}
                      >
                        <Folder size={16} />
                        <span>{rootName}</span>
                      </button>
                      {activeRoot === rootName && (
                        <div className="ps-3 mt-1 d-flex flex-column gap-1">
                          {Object.keys(REPO_TREE[rootName]).map((sub) => (
                            <button
                              key={sub}
                              className={`gp-tree-btn py-1 ${activeFolder === sub ? 'active' : ''}`}
                              onClick={() => setActiveFolder(sub)}
                            >
                              <ChevronRight size={14} />
                              <span className="text-truncate">{sub}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="col-lg-9">
                <div className="gp-card p-3 p-md-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div className="small fw-semibold text-muted">
                      GROWTHPILOT <ChevronRight size={14} /> <span className="text-primary">{activeRoot}</span> <ChevronRight size={14} /> {activeFolder}
                    </div>
                    <div className="d-flex gap-2">
                      <div className="input-group input-group-sm" style={{ width: 200 }}>
                        <span className="input-group-text"><Search size={14} /></span>
                        <input className="form-control" placeholder="Search files..." value={fileSearch} onChange={(e) => setFileSearch(e.target.value)} />
                      </div>
                      <button className="btn btn-sm btn-outline-primary" onClick={() => notify('Created subfolder (prototype)')}>
                        <FolderPlus size={15} className="me-1" /> Folder
                      </button>
                      <button
                        className="btn btn-sm btn-gp-primary"
                        onClick={() => {
                          setFiles((prev) => [
                            { id: `f-${Date.now()}`, root: activeRoot, folder: activeFolder, name: `Prototype_Upload_${prev.length + 1}.pdf`, type: 'PDF', size: '1.1 MB', uploader: role === 'ADMIN' ? 'Priya Nair' : 'Rahul Sharma', date: '2026-12-17' },
                            ...prev,
                          ]);
                          notify('File uploaded into repository');
                        }}
                      >
                        <Upload size={15} className="me-1" /> Upload
                      </button>
                    </div>
                  </div>

                  <div className="gp-dropzone p-3 text-center mb-3" onClick={() => notify('Drag-and-drop multi-file uploader ready')}>
                    <CloudUpload size={26} className="text-primary mb-1" />
                    <div className="small fw-semibold">Drag & drop project files here, or click to upload</div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>Supports PDF, DOCX, XLSX, PNG, MP4, ZIP</div>
                  </div>

                  <div className="table-responsive">
                    <table className="table align-middle mb-0">
                      <thead>
                        <tr><th>Name</th><th>Folder</th><th>Uploader</th><th>Date</th><th>Size</th><th className="text-end">Actions</th></tr>
                      </thead>
                      <tbody>
                        {filteredFiles.map((f) => (
                          <tr key={f.id}>
                            <td className="fw-semibold small"><FileText size={15} className="me-2 text-primary" />{f.name}</td>
                            <td className="small text-muted">{f.folder}</td>
                            <td className="small">{f.uploader}</td>
                            <td className="small text-muted">{f.date}</td>
                            <td className="small">{f.size}</td>
                            <td className="text-end">
                              <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => setPreviewFile(f)}><Eye size={14} /></button>
                              <button className="btn btn-sm btn-outline-primary me-1" onClick={() => notify(`Downloading ${f.name}`)}><Download size={14} /></button>
                              <button className="btn btn-sm btn-outline-danger" onClick={() => setFiles((p) => p.filter((x) => x.id !== f.id))}><Trash2 size={14} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CLIENT ONBOARDING */}
          {activePage === 'clients' && (
            <div className="row g-3">
              <div className="col-lg-4">
                <div className="gp-card p-3">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="fw-bold mb-0">Clients ({clients.length})</h6>
                    {role === 'ADMIN' && (
                      <button
                        className="btn btn-sm btn-gp-primary"
                        onClick={() => {
                          const newClient = {
                            id: `CL-${203 + clients.length}`,
                            name: 'Arjun Kapoor',
                            company: 'Vertex Cloud Labs',
                            email: 'arjun@vertexcloud.dev',
                            phone: '+1 (650) 310-7788',
                            website: 'https://vertexcloud.dev',
                            project: 'Zero-Trust Workspace Sync',
                            category: 'Cloud Security',
                            budget: '$29,500',
                            deadline: '2027-03-01',
                            tech: ['React', 'Node.js', 'MongoDB'],
                            status: 'Onboarding',
                            progress: 15,
                            assignedTo: ['Rahul Sharma'],
                            requirements: [{ title: 'Initial security checklist', status: 'Pending' }],
                            notes: 'Onboarded via Prototype.',
                          };
                          setClients((p) => [newClient, ...p]);
                          setSelectedClientId(newClient.id);
                          notify('New client onboarded & workspace created');
                        }}
                      >
                        <Plus size={14} /> Onboard
                      </button>
                    )}
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {clients.map((c) => (
                      <button
                        key={c.id}
                        className={`text-start p-3 rounded-3 border bg-transparent ${selectedClient?.id === c.id ? 'border-primary bg-primary bg-opacity-10' : ''}`}
                        onClick={() => setSelectedClientId(c.id)}
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <span className="fw-bold small">{c.company}</span>
                          <span className="badge bg-primary-subtle text-primary">{c.status}</span>
                        </div>
                        <div className="text-muted small mt-1">{c.project}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="col-lg-8">
                {selectedClient && (
                  <div className="gp-card p-3 p-md-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                      <div>
                        <h5 className="fw-bold mb-1">{selectedClient.company} — {selectedClient.project}</h5>
                        <div className="small text-muted">{selectedClient.name} · {selectedClient.email} · Budget {selectedClient.budget} · Due {selectedClient.deadline}</div>
                      </div>
                      <select
                        className="form-select form-select-sm w-auto"
                        value={selectedClient.status}
                        onChange={(e) => setClients((p) => p.map((c) => (c.id === selectedClient.id ? { ...c, status: e.target.value } : c)))}
                      >
                        {['New', 'Onboarding', 'Requirements Received', 'In Progress', 'Under Review', 'Completed'].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <ul className="nav nav-pills mb-3 gap-2">
                      {['requirements', 'files', 'notes', 'history'].map((t) => (
                        <li key={t} className="nav-item">
                          <button className={`nav-link py-1 px-3 small text-capitalize ${clientTab === t ? 'active' : ''}`} onClick={() => setClientTab(t)}>
                            {t}
                          </button>
                        </li>
                      ))}
                    </ul>

                    {clientTab === 'requirements' && (
                      <div className="d-flex flex-column gap-2">
                        {selectedClient.requirements.map((r, i) => (
                          <div key={i} className="p-2 rounded border d-flex justify-content-between align-items-center">
                            <span className="small fw-semibold">{r.title}</span>
                            <span className="badge bg-secondary-subtle text-secondary">{r.status}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {clientTab === 'files' && <p className="small text-muted mb-0">Linked Client Workspace deliverables, images, and reference videos appear here.</p>}
                    {clientTab === 'notes' && <p className="small mb-0">{selectedClient.notes}</p>}
                    {clientTab === 'history' && <p className="small text-muted mb-0">Assigned to: {selectedClient.assignedTo.join(', ')} · Tech: {selectedClient.tech.join(', ')}</p>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MONTHLY WORKSPACE */}
          {activePage === 'monthly' && (
            <div className="d-flex flex-column gap-3">
              <div className="gp-card p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <h5 className="fw-bold mb-0">Monthly Workspace — {MONTHS[selectedMonth]} 2026</h5>
                <div className="d-flex gap-2">
                  <button className={`btn btn-sm ${monthlyView === 'grid' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setMonthlyView('grid')}>Summary View</button>
                  <button className={`btn btn-sm ${monthlyView === 'calendar' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setMonthlyView('calendar')}>Calendar View</button>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                {MONTHS.map((m, idx) => (
                  <button key={m} className={`gp-month-pill ${selectedMonth === idx ? 'active' : ''}`} onClick={() => setSelectedMonth(idx)}>
                    {m.slice(0, 3)}
                  </button>
                ))}
              </div>

              {monthlyView === 'grid' ? (
                <div className="row g-3">
                  {[
                    { title: 'Projects Created', count: 4 },
                    { title: 'Projects Completed', count: 2 },
                    { title: 'Client Activities', count: 7 },
                    { title: 'Uploaded Files', count: 18 },
                  ].map((b) => (
                    <div key={b.title} className="col-6 col-md-3">
                      <div className="gp-card p-3">
                        <div className="small text-muted">{b.title}</div>
                        <div className="fs-3 fw-bold mt-1">{b.count}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="gp-card p-3">
                  <div className="gp-calendar-grid">
                    {Array.from({ length: 28 }, (_, i) => (
                      <div key={i} className="gp-calendar-cell">
                        <div className="fw-bold">{i + 1}</div>
                        {i === 13 && <span className="badge bg-primary mt-1">Client Sync</span>}
                        {i === 16 && <span className="badge bg-success mt-1">Release v2</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ADMIN UPLOADS */}
          {activePage === 'uploads' && role === 'ADMIN' && (
            <div className="gp-card p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h5 className="fw-bold mb-1">Admin Upload Management</h5>
                  <p className="small text-muted mb-0">Upload PDF, DOCX, XLSX, Images, Videos, ZIP and assign access to specific users.</p>
                </div>
                <button className="btn btn-gp-primary btn-sm" onClick={() => notify('Admin resource uploaded & assigned')}>
                  <Upload size={15} className="me-1" /> Upload Resource
                </button>
              </div>
              <div className="row g-3">
                <div className="col-md-4"><div className="p-3 border rounded-3"><FileText className="text-danger mb-2" /><div className="fw-bold small">Security_Handbook.pdf</div><div className="text-muted small">Assigned: All Users · Dec 2026</div></div></div>
                <div className="col-md-4"><div className="p-3 border rounded-3"><Video className="text-primary mb-2" /><div className="fw-bold small">Client_Onboarding_Demo.mp4</div><div className="text-muted small">Assigned: Rahul, Ananya · Dec 2026</div></div></div>
                <div className="col-md-4"><div className="p-3 border rounded-3"><FileSpreadsheet className="text-success mb-2" /><div className="fw-bold small">Q4_Deliverables_Matrix.xlsx</div><div className="text-muted small">Assigned: Rahul · Dec 2026</div></div></div>
              </div>
            </div>
          )}

          {/* SECURITY & AUDIT CENTER */}
          {activePage === 'audit' && role === 'ADMIN' && (
            <div className="d-flex flex-column gap-3">
              <div className="row g-3">
                {[
                  { label: 'Total Login Attempts', val: 284 },
                  { label: 'Successful Logins', val: 271 },
                  { label: 'Failed Logins', val: 13 },
                  { label: 'Active Sessions', val: 19 },
                  { label: 'Recent Logouts', val: 42 },
                  { label: 'Suspicious Activities', val: 2 },
                ].map((s) => (
                  <div key={s.label} className="col-6 col-md-4 col-xl-2">
                    <div className="gp-card p-3">
                      <div className="text-muted" style={{ fontSize: '0.74rem' }}>{s.label}</div>
                      <div className="fs-4 fw-bold mt-1">{s.val}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="gp-card p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <h6 className="fw-bold mb-0">Immutable Security & Audit Logs</h6>
                  <div className="d-flex flex-wrap gap-2">
                    <input className="form-control form-control-sm" style={{ width: 200 }} placeholder="Search User ID, Name, IP..." value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} />
                    <select className="form-select form-select-sm w-auto" value={auditStatusFilter} onChange={(e) => setAuditStatusFilter(e.target.value)}>
                      <option value="ALL">All Status</option>
                      <option value="SUCCESS">Success</option>
                      <option value="FAILURE">Failure</option>
                    </select>
                    <button className="btn btn-sm btn-outline-primary" onClick={() => notify('Exported audit_logs_2026-12.csv')}>
                      <Download size={14} className="me-1" /> Export CSV
                    </button>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr><th>Log ID</th><th>User ID</th><th>User</th><th>Role</th><th>Activity</th><th>IP Address</th><th>Device / Browser</th><th>Timestamp</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {filteredLogs.map((l) => (
                        <tr key={l.logId}>
                          <td className="font-mono small fw-bold">{l.logId}</td>
                          <td className="font-mono small">{l.userId}</td>
                          <td className="small fw-semibold">{l.name}</td>
                          <td><span className="badge bg-secondary-subtle text-secondary">{l.role}</span></td>
                          <td className="small">{l.type}</td>
                          <td className="font-mono small">{l.ip}</td>
                          <td className="small text-muted">{l.device}</td>
                          <td className="small text-muted">{l.time}</td>
                          <td><span className={`badge ${l.status === 'SUCCESS' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>{l.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* API KEY MANAGER */}
          {activePage === 'apikeys' && role === 'ADMIN' && (
            <div className="d-flex flex-column gap-3">
              <div className="gp-card p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div>
                    <h5 className="fw-bold mb-1">API Key Manager & Automatic Failover</h5>
                    <p className="small text-muted mb-0">Encrypted at rest · Masked display only · Automatic priority failover on quota exhaustion.</p>
                  </div>
                  <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-outline-warning" onClick={simulateFailover}>
                      <RefreshCw size={14} className="me-1" /> Simulate Quota Failover
                    </button>
                    <button
                      className="btn btn-sm btn-gp-primary"
                      onClick={() => {
                        setApiKeys((p) => [
                          ...p,
                          { id: `k-${Date.now()}`, provider: 'Google Gemini', label: 'Newly Added Key', masked: `AIza****${Math.floor(1000 + Math.random() * 9000)}`, priority: p.length + 1, status: 'Backup', connection: 'Healthy', lastUsed: 'Never', lastError: 'None', quota: '100% available' },
                        ]);
                        notify('Authorized API key encrypted & saved');
                      }}
                    >
                      <Plus size={14} className="me-1" /> Add API Key
                    </button>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr><th>Priority</th><th>Provider</th><th>Label</th><th>Masked Key</th><th>Status</th><th>Connection</th><th>Last Error</th></tr>
                    </thead>
                    <tbody>
                      {apiKeys.map((k) => (
                        <tr key={k.id}>
                          <td className="fw-bold">#{k.priority}</td>
                          <td className="small">{k.provider}</td>
                          <td className="small fw-semibold">{k.label}</td>
                          <td className="font-mono small">{k.masked}</td>
                          <td>
                            <span className={`badge ${k.status === 'Active' ? 'bg-success' : k.status === 'Backup' ? 'bg-primary' : 'bg-danger'}`}>
                              {k.status}
                            </span>
                          </td>
                          <td className="small">{k.connection}</td>
                          <td className="small text-muted">{k.lastError}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="gp-card p-3">
                <h6 className="fw-bold mb-2">Failover Activity History</h6>
                {failoverEvents.map((e, i) => (
                  <div key={i} className="small font-mono py-1 border-bottom">{e}</div>
                ))}
              </div>
            </div>
          )}

          {/* AI SUPPORT ASSISTANT */}
          {activePage === 'ai' && (
            <div className="gp-card p-3 p-md-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h5 className="fw-bold mb-1">GROWTHPILOT AI Support Assistant</h5>
                  <p className="small text-muted mb-0">Dedicated platform troubleshooting & module guidance (strictly security-scoped).</p>
                </div>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setAiMessages(aiMessages.slice(0, 1))}>Clear Chat</button>
              </div>
              <div className="d-flex flex-wrap gap-2 mb-3">
                {[
                  'Why is my project file not uploading?',
                  'I cannot access my assigned project.',
                  'Why am I getting a 401 error?',
                  'How do I onboard a client?',
                ].map((q) => (
                  <button key={q} className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => sendAiPrompt(q)}>{q}</button>
                ))}
              </div>
              <div className="border rounded-3 p-3 mb-3 d-flex flex-column gap-3" style={{ minHeight: 280, maxHeight: 360, overflowY: 'auto', background: 'var(--gp-surface-alt)' }}>
                {aiMessages.map((m) => (
                  <div key={m.id} className={`d-flex flex-column ${m.sender === 'user' ? 'align-items-end' : 'align-items-start'}`}>
                    <div className={`p-3 rounded-3 small ${m.sender === 'user' ? 'bg-primary text-white' : 'gp-card'}`} style={{ maxWidth: '80%' }}>
                      {m.text}
                    </div>
                    {m.sender === 'ai' && (
                      <div className="d-flex gap-2 mt-1">
                        <button className="btn btn-link btn-sm p-0 text-muted" onClick={() => notify('Copied response')}><Copy size={13} /></button>
                        <button className="btn btn-link btn-sm p-0 text-success" onClick={() => notify('Marked helpful')}><ThumbsUp size={13} /></button>
                        <button className="btn btn-link btn-sm p-0 text-danger" onClick={() => notify('Issue escalated to Admin support')}><ThumbsDown size={13} /></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="input-group">
                <input
                  className="form-control"
                  placeholder="Describe an error or ask how to use a GROWTHPILOT module..."
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendAiPrompt()}
                />
                <button className="btn btn-gp-primary" onClick={() => sendAiPrompt()}><Send size={16} /></button>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS */}
          {activePage === 'notifications' && (
            <div className="gp-card p-3 p-md-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Notifications & Activity Center</h5>
                <button className="btn btn-sm btn-outline-primary" onClick={() => setNotifications((p) => p.map((n) => ({ ...n, unread: false })))}>
                  Mark All Read
                </button>
              </div>
              <div className="d-flex flex-column gap-2">
                {notifications.map((n) => (
                  <div key={n.id} className={`p-3 rounded-3 border d-flex justify-content-between align-items-center ${n.unread ? 'border-primary bg-primary bg-opacity-10' : ''}`}>
                    <div>
                      <div className="fw-semibold small">{n.title}</div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>{n.kind} · {n.time}</div>
                    </div>
                    {n.unread && (
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => setNotifications((p) => p.map((x) => (x.id === n.id ? { ...x, unread: false } : x)))}>
                        Mark Read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {activePage === 'settings' && (
            <div className="row g-3">
              <div className="col-md-4 col-lg-3">
                <div className="gp-card p-2">
                  {activeSettingsTabs.map((tab, idx) => (
                    <button
                      key={tab}
                      className={`gp-tree-btn ${settingsTab === idx ? 'active' : ''}`}
                      onClick={() => setSettingsTab(idx)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-md-8 col-lg-9">
                <div className="gp-card p-4">
                  <h5 className="fw-bold mb-2">{activeSettingsTabs[settingsTab]}</h5>
                  <p className="small text-muted">
                    {role === 'ADMIN'
                      ? 'Admin-level configuration panel controlling workspace policies, RBAC, storage providers, audit retention, and session controls.'
                      : 'Personal user settings panel for profile, password updates, notification preferences, theme mode, and active sessions.'}
                  </p>
                  <button className="btn btn-gp-primary btn-sm" onClick={() => notify(`Saved ${activeSettingsTabs[settingsTab]}`)}>
                    Save Preferences
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Floating AI Support Widget */}
      <button className="gp-ai-fab" onClick={() => setAiOpenDrawer((o) => !o)} title="GROWTHPILOT AI Support">
        {aiOpenDrawer ? <X size={24} /> : <Sparkles size={24} />}
      </button>

      {aiOpenDrawer && (
        <div className="gp-ai-drawer">
          <div className="p-3 text-white d-flex justify-content-between align-items-center" style={{ background: 'linear-gradient(135deg,#0B1437,#2563EB,#7C3AED)' }}>
            <div>
              <div className="fw-bold small">GROWTHPILOT AI Support</div>
              <div style={{ fontSize: '0.7rem', opacity: 0.85 }}>Context: {activePage.toUpperCase()}</div>
            </div>
            <button className="btn btn-sm text-white" onClick={() => setAiOpenDrawer(false)}><X size={16} /></button>
          </div>
          <div className="flex-grow-1 p-3 overflow-auto d-flex flex-column gap-2">
            {aiMessages.map((m) => (
              <div key={m.id} className={`p-2 rounded-3 small ${m.sender === 'user' ? 'bg-primary text-white align-self-end' : 'bg-light text-dark align-self-start'}`} style={{ maxWidth: '88%' }}>
                {m.text}
              </div>
            ))}
          </div>
          <div className="p-2 border-top d-flex gap-2">
            <input
              className="form-control form-control-sm"
              placeholder="Ask troubleshooting question..."
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendAiPrompt()}
            />
            <button className="btn btn-sm btn-gp-primary" onClick={() => sendAiPrompt()}><Send size={14} /></button>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewFile && (
        <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.55)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content p-3">
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold">{previewFile.name}</h6>
                <button className="btn-close" onClick={() => setPreviewFile(null)} />
              </div>
              <div className="modal-body small">
                <p><strong>Root:</strong> {previewFile.root} / {previewFile.folder}</p>
                <p><strong>Uploaded by:</strong> {previewFile.uploader} on {previewFile.date}</p>
                <div className="p-3 rounded bg-light text-dark">Interactive document preview available in full-stack workspace.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
