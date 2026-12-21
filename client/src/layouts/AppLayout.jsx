import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  Briefcase,
  Calendar,
  CloudUpload,
  FolderOpen,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import FloatingAiAssistant from '../components/FloatingAiAssistant';
import api from '../services/api';

const ADMIN_NAV = [
  { to: '/dashboard', label: 'My Workspace', icon: User, group: 'Overview' },
  { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { to: '/repository', label: 'Project Repository', icon: FolderOpen, group: 'Files & Uploads' },
  { to: '/admin/uploads', label: 'Admin Uploads', icon: CloudUpload, group: 'Files & Uploads' },
  { to: '/clients', label: 'Client Onboarding', icon: Briefcase, group: 'Clients & Schedule' },
  { to: '/monthly', label: 'Monthly Workspace', icon: Calendar, group: 'Clients & Schedule' },
  { to: '/admin/security-audit', label: 'Security & Audit', icon: Shield, group: 'Security & AI' },
  { to: '/admin/api-keys', label: 'API Key Manager', icon: KeyRound, group: 'Security & AI' },
  { to: '/ai-support', label: 'AI Support Assistant', icon: Bot, group: 'Security & AI' },
  { to: '/notifications', label: 'Notifications', icon: Bell, group: 'System' },
  { to: '/settings', label: 'Admin Settings', icon: Settings, group: 'System' },
];

const USER_NAV = [
  { to: '/dashboard', label: 'My Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { to: '/repository', label: 'Project Repository', icon: FolderOpen, group: 'Assigned Work' },
  { to: '/shared-resources', label: 'Shared Resources', icon: CloudUpload, group: 'Assigned Work' },
  { to: '/clients', label: 'Client Workspace', icon: Briefcase, group: 'Assigned Work' },
  { to: '/monthly', label: 'Monthly Workspace', icon: Calendar, group: 'Assigned Work' },
  { to: '/ai-support', label: 'AI Support Assistant', icon: Bot, group: 'Support & Alerts' },
  { to: '/notifications', label: 'Notifications', icon: Bell, group: 'Support & Alerts' },
  { to: '/settings', label: 'Profile & Settings', icon: Settings, group: 'Preferences' },
];

export default function AppLayout() {
  const { user, isAdmin, theme, toggleTheme, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  const navItems = isAdmin ? ADMIN_NAV : USER_NAV;

  useEffect(() => {
    let active = true;
    const loadUnread = async () => {
      try {
        const { data } = await api.get('/notifications');
        if (active) setUnreadCount(data.unreadCount || 0);
      } catch {
        // ignore
      }
    };
    loadUnread();
    const timer = setInterval(loadUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return undefined;
    }
    const handle = setTimeout(async () => {
      try {
        const { data } = await api.get('/search', { params: { q } });
        setSearchResults(data);
      } catch {
        setSearchResults(null);
      }
    }, 280);
    return () => clearTimeout(handle);
  }, [searchQuery]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'GP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="gp-shell">
      {mobileOpen && <div className="gp-mobile-backdrop d-lg-none" onClick={() => setMobileOpen(false)} />}

      <aside className={`gp-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="p-3 d-flex align-items-center justify-content-between border-bottom border-white border-opacity-10">
          <BrandLogo size={36} lightText collapsed={collapsed} />
          <button
            type="button"
            className="btn btn-sm text-white-50 p-1 d-none d-lg-inline-flex"
            onClick={() => setCollapsed((c) => !c)}
            title="Collapse sidebar"
          >
            <Menu size={18} />
          </button>
        </div>

        <nav className="gp-sidebar-nav">
          {navItems.map((item, idx) => {
            const prevGroup = idx > 0 ? navItems[idx - 1].group : null;
            const Icon = item.icon;
            return (
              <React.Fragment key={item.to}>
                {!collapsed && item.group !== prevGroup && (
                  <div className="gp-nav-section-label">{item.group}</div>
                )}
                <NavLink
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `gp-nav-item ${isActive ? 'active' : ''}`}
                  title={item.label}
                >
                  <Icon size={18} />
                  {!collapsed && <span className="flex-grow-1 text-truncate">{item.label}</span>}
                  {!collapsed && item.to === '/notifications' && unreadCount > 0 && (
                    <span className="badge rounded-pill bg-danger">{unreadCount}</span>
                  )}
                </NavLink>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="p-3 border-top border-white border-opacity-10">
          <button type="button" className="gp-nav-item text-danger-emphasis" onClick={handleLogout}>
            <LogOut size={18} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      <div className="gp-main">
        <header className="gp-topbar d-flex align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-2 flex-grow-1 position-relative" style={{ maxWidth: 420 }}>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary d-lg-none"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div className="input-group input-group-sm">
              <span className="input-group-text">
                <Search size={14} />
              </span>
              <input
                type="search"
                className="form-control"
                placeholder="Search projects, files, folders, clients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {searchResults && (
              <div
                className="gp-card position-absolute start-0 top-100 mt-2 w-100 p-2 shadow-lg"
                style={{ zIndex: 1060, maxHeight: 340, overflowY: 'auto' }}
              >
                <div className="d-flex justify-content-between align-items-center px-2 py-1 border-bottom mb-1">
                  <span className="small fw-bold">Quick Search Results</span>
                  <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setSearchQuery('')}>
                    Close
                  </button>
                </div>
                {searchResults.projects?.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    className="gp-tree-btn"
                    onClick={() => {
                      setSearchQuery('');
                      navigate('/repository');
                    }}
                  >
                    <FolderOpen size={14} className="text-primary" /> Project: {p.name}
                  </button>
                ))}
                {searchResults.files?.map((f) => (
                  <button
                    key={f._id}
                    type="button"
                    className="gp-tree-btn"
                    onClick={() => {
                      setSearchQuery('');
                      navigate('/repository');
                    }}
                  >
                    <CloudUpload size={14} className="text-info" /> File: {f.originalName}
                  </button>
                ))}
                {searchResults.clients?.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    className="gp-tree-btn"
                    onClick={() => {
                      setSearchQuery('');
                      navigate('/clients');
                    }}
                  >
                    <Briefcase size={14} className="text-success" /> Client: {c.companyName}
                  </button>
                ))}
                {!searchResults.projects?.length &&
                  !searchResults.files?.length &&
                  !searchResults.clients?.length && (
                    <div className="small text-muted p-2">No matching records found.</div>
                  )}
              </div>
            )}
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => toggleTheme()}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline-secondary position-relative"
              onClick={() => navigate('/notifications')}
              title="Notifications"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span
                  className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                  style={{ fontSize: '0.62rem' }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-sm border-0 d-flex align-items-center gap-2 ps-2 border-start text-start"
              onClick={() => navigate('/settings')}
            >
              <div
                className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                style={{
                  width: 34,
                  height: 34,
                  fontSize: '0.8rem',
                  background: 'linear-gradient(135deg,#2563EB,#7C3AED)',
                }}
              >
                {initials}
              </div>
              <div className="d-none d-md-block lh-sm">
                <div className="small fw-bold">{user?.name}</div>
                <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                  {user?.userCode} · {user?.role}
                </div>
              </div>
            </button>
          </div>
        </header>

        <main className="p-3 p-md-4 flex-grow-1">
          <Outlet />
        </main>
      </div>

      <FloatingAiAssistant />
    </div>
  );
}
