import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Folders,
  Briefcase,
  UploadCloud,
  Sparkles,
  BarChart3,
  Bell,
  Users,
  Settings,
  LogOut,
  Search,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  Folder,
  Hash,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationsAPI, searchAPI } from '../services/api';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Global search state
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  // Notifications state
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, adminOnly: false },
    { label: 'My Projects', to: '/my-projects', icon: FolderKanban, adminOnly: false },
    { label: 'All Projects', to: '/all-projects', icon: Folders, adminOnly: true },
    { label: 'Clients', to: '/clients', icon: Briefcase, adminOnly: false },
    { label: 'Admin Uploads', to: '/admin-uploads', icon: UploadCloud, adminOnly: false },
    { label: 'AI Assistant', to: '/ai-assistant', icon: Sparkles, adminOnly: false },
    { label: 'Monthly Reports', to: '/reports', icon: BarChart3, adminOnly: false },
    { label: 'Notifications', to: '/notifications', icon: Bell, adminOnly: false, badge: unreadCount },
    { label: 'User Management', to: '/users', icon: Users, adminOnly: true },
    { label: 'Settings', to: '/settings', icon: Settings, adminOnly: false },
  ].filter((item) => !item.adminOnly || isAdmin);

  const fetchNotifications = async () => {
    try {
      const res = await notificationsAPI.list({ limit: 8 });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchAPI.global(trimmed);
        setSearchResults(res.data);
        setSearchOpen(true);
      } catch {
        setSearchResults(null);
      } finally {
        setSearching(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // silent
    }
  };

  const handleResultNavigate = (path) => {
    setSearchOpen(false);
    setQuery('');
    navigate(path);
  };

  const totalResults = searchResults
    ? (searchResults.projects?.length || 0) +
      (searchResults.clients?.length || 0) +
      (searchResults.files?.length || 0) +
      (searchResults.adminUploads?.length || 0) +
      (searchResults.folders?.length || 0) +
      (searchResults.ideas?.length || 0)
    : 0;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-white border-r border-slate-200 flex flex-col transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0">
              W
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-bold text-base tracking-tight text-slate-900">
                  WorkSpace <span className="text-indigo-600">AI</span>
                </span>
                <p className="text-[11px] text-slate-400 leading-none mt-0.5">
                  Project &amp; Content Hub
                </p>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 shadow-2xs border border-indigo-100/80'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!collapsed && (
                  <span className="flex-1 truncate">{item.label}</span>
                )}
                {!collapsed && item.badge > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-600 text-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition"
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search */}
            <div ref={searchRef} className="relative flex-1 max-w-xl">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => searchResults && setSearchOpen(true)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search projects, clients, files, folders, AI keywords..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100/80 border border-transparent focus:border-indigo-300 focus:bg-white rounded-xl outline-none transition"
                />
                {searching && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-indigo-600">
                    Searching...
                  </span>
                )}
              </div>

              {searchOpen && searchResults && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 max-h-[70vh] overflow-y-auto p-3 z-50">
                  {totalResults === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">
                      No results found for "{query}"
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {searchResults.projects?.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1">
                            Projects
                          </p>
                          {searchResults.projects.map((p) => (
                            <button
                              key={p._id}
                              onClick={() => handleResultNavigate(isAdmin ? `/all-projects?project=${p._id}` : `/my-projects?project=${p._id}`)}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-sm"
                            >
                              <FolderKanban className="w-4 h-4 text-indigo-600 shrink-0" />
                              <span className="font-medium text-slate-900 truncate">{p.name}</span>
                              <span className="text-xs text-slate-400 ml-auto">{p.status}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.clients?.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1">
                            Clients
                          </p>
                          {searchResults.clients.map((c) => (
                            <button
                              key={c._id}
                              onClick={() => handleResultNavigate(`/clients?client=${c._id}`)}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-sm"
                            >
                              <Briefcase className="w-4 h-4 text-purple-600 shrink-0" />
                              <span className="font-medium text-slate-900 truncate">{c.companyName}</span>
                              <span className="text-xs text-slate-400 ml-auto">{c.status}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {(searchResults.files?.length > 0 || searchResults.adminUploads?.length > 0) && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1">
                            Files &amp; Uploads
                          </p>
                          {searchResults.files?.map((f) => (
                            <button
                              key={f._id}
                              onClick={() => handleResultNavigate(f.client ? `/clients?client=${f.client}` : `/my-projects?project=${f.project}`)}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-sm"
                            >
                              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                              <span className="font-medium text-slate-900 truncate">{f.originalName}</span>
                            </button>
                          ))}
                          {searchResults.adminUploads?.map((u) => (
                            <button
                              key={u._id}
                              onClick={() => handleResultNavigate('/admin-uploads')}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-sm"
                            >
                              <UploadCloud className="w-4 h-4 text-sky-600 shrink-0" />
                              <span className="font-medium text-slate-900 truncate">{u.originalName}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.folders?.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1">
                            Folders
                          </p>
                          {searchResults.folders.map((fld) => (
                            <button
                              key={fld._id}
                              onClick={() =>
                                handleResultNavigate(
                                  fld.scope === 'admin_uploads'
                                    ? '/admin-uploads'
                                    : fld.scope === 'clients'
                                    ? '/clients'
                                    : '/my-projects'
                                )
                              }
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-sm"
                            >
                              <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                              <span className="font-medium text-slate-900 truncate">{fld.path || fld.name}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.ideas?.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1">
                            AI Keywords &amp; Ideas
                          </p>
                          {searchResults.ideas.map((idea) => (
                            <button
                              key={idea._id}
                              onClick={() => handleResultNavigate('/ai-assistant')}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-sm"
                            >
                              <Hash className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="font-medium text-slate-900 truncate">{idea.title}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Notifications Bell */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-indigo-600 ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="font-semibold text-sm text-slate-900">
                      Notifications {unreadCount > 0 && `(${unreadCount})`}
                    </span>
                    <button
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-8">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          onClick={async () => {
                            if (!n.isRead) {
                              await notificationsAPI.markRead(n._id);
                              fetchNotifications();
                            }
                            setNotifOpen(false);
                            navigate('/notifications');
                          }}
                          className={`px-4 py-3 cursor-pointer hover:bg-slate-50 transition ${
                            !n.isRead ? 'bg-indigo-50/40' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-slate-900">{n.title}</p>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-2.5 border-t border-slate-100 bg-slate-50 text-center">
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Pill */}
            <button
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 transition border border-slate-200/80"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-semibold text-sm flex items-center justify-center">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-tight">
                  {user?.name || 'User'}
                </p>
                <p className="text-[11px] text-indigo-600 font-medium capitalize leading-tight">
                  {user?.role || 'user'}
                </p>
              </div>
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
