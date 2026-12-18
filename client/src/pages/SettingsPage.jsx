import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Moon, Plus, Save, Sun, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

const ADMIN_TABS = [
  'General Settings',
  'User Management',
  'Security Settings',
  'API Key Manager',
  'File Storage Settings',
  'Notification Settings',
  'Audit Log Configuration',
  'Session Management',
  'System Preferences',
];

const USER_TABS = [
  'Personal Profile',
  'Change Password',
  'Notification Preferences',
  'Theme Selection',
];

export default function SettingsPage() {
  const { user, isAdmin, theme, toggleTheme, refreshUser } = useAuth();
  const tabs = isAdmin ? ADMIN_TABS : USER_TABS;
  const [activeTab, setActiveTab] = useState(0);

  // User profile & password
  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    jobTitle: user?.jobTitle || '',
    phone: user?.phone || '',
    notificationPreferences: user?.notificationPreferences || {},
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  // Sessions
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState('');

  // Admin settings & users
  const [adminSettings, setAdminSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'USER', department: 'Engineering' });
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);

  const loadSettings = useCallback(async () => {
    try {
      const setRes = await api.get('/settings');
      setAdminSettings(setRes.data.settings);

      if (isAdmin) {
        const [sesRes, usrRes] = await Promise.all([
          api.get('/auth/sessions'),
          api.get('/users'),
        ]);
        setSessions(sesRes.data.sessions || []);
        setCurrentSessionId(sesRes.data.currentSessionId || '');
        setUsers(usrRes.data.users || []);
      }
    } catch {
      toast.error('Failed to load settings');
    }
  }, [isAdmin]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveUserProfile = async (e) => {
    e?.preventDefault();
    try {
      await api.put('/auth/profile', profile);
      await refreshUser();
      toast.success('Profile preferences saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password update failed');
    }
  };

  const saveAdminSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put('/settings/admin', adminSettings);
      toast.success('Admin workspace configuration saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    }
  };

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', newUser);
      toast.success('User created');
      setNewUser({ name: '', email: '', password: '', role: 'USER', department: 'Engineering' });
      loadSettings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create user');
    }
  };

  const toggleUserRole = async (u) => {
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    await api.patch(`/users/${u._id}`, { role: nextRole });
    toast.success(`Role updated to ${nextRole}`);
    loadSettings();
  };

  const deleteUser = async () => {
    if (!deleteUserTarget) return;
    try {
      await api.delete(`/users/${deleteUserTarget._id}`);
      toast.success('User deleted');
      setDeleteUserTarget(null);
      loadSettings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const revokeSession = async (sid) => {
    await api.delete(`/auth/sessions/${sid}`);
    toast.success('Session revoked');
    loadSettings();
  };

  const tabName = tabs[activeTab];

  return (
    <div className="row g-3">
      <div className="col-md-4 col-lg-3">
        <div className="gp-card p-3">
          <div className="small fw-bold text-uppercase text-muted mb-2">
            {isAdmin ? 'Admin Settings (9)' : 'User Settings (4)'}
          </div>
          {tabs.map((t, idx) => (
            <button
              key={t}
              type="button"
              className={`gp-tree-btn ${activeTab === idx ? 'active' : ''}`}
              onClick={() => setActiveTab(idx)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="col-md-8 col-lg-9">
        <div className="gp-card p-3 p-md-4">
          <h5 className="fw-bold mb-3">{tabName}</h5>

          {/* USER TABS */}
          {tabName === 'Personal Profile' && (
            <form className="row g-3" onSubmit={saveUserProfile}>
              <div className="col-md-6"><label className="form-label small fw-semibold">Full Name</label><input className="form-control form-control-sm" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label small fw-semibold">Department</label><input className="form-control form-control-sm" value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label small fw-semibold">Job Title</label><input className="form-control form-control-sm" value={profile.jobTitle} onChange={(e) => setProfile({ ...profile, jobTitle: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label small fw-semibold">Phone</label><input className="form-control form-control-sm" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
              <div className="col-12"><button type="submit" className="btn btn-sm btn-gp-primary"><Save size={14} className="me-1" />Save Profile</button></div>
            </form>
          )}

          {tabName === 'Change Password' && (
            <form className="d-flex flex-column gap-3" style={{ maxWidth: 420 }} onSubmit={changePassword}>
              <div><label className="form-label small fw-semibold">Current Password</label><input type="password" className="form-control form-control-sm" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} required /></div>
              <div><label className="form-label small fw-semibold">New Password (min 8 chars)</label><input type="password" className="form-control form-control-sm" minLength={8} value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} required /></div>
              <button type="submit" className="btn btn-sm btn-gp-primary align-self-start">Update Password</button>
            </form>
          )}

          {tabName === 'Notification Preferences' && (
            <form className="d-flex flex-column gap-2" onSubmit={saveUserProfile}>
              {['projectAssignments', 'fileUploads', 'clientUpdates', 'deadlines', 'securityAlerts'].map((k) => (
                <label key={k} className="form-check">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={Boolean(profile.notificationPreferences?.[k])}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        notificationPreferences: { ...profile.notificationPreferences, [k]: e.target.checked },
                      })
                    }
                  />
                  <span className="form-check-label small text-capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                </label>
              ))}
              <button type="submit" className="btn btn-sm btn-gp-primary align-self-start mt-2">Save Notification Preferences</button>
            </form>
          )}

          {tabName === 'Theme Selection' && (
            <div className="d-flex gap-3">
              <button type="button" className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => toggleTheme('light')}>
                <Sun size={16} className="me-1" /> Light Mode
              </button>
              <button type="button" className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => toggleTheme('dark')}>
                <Moon size={16} className="me-1" /> Dark Mode
              </button>
            </div>
          )}

          {/* ADMIN TABS */}
          {tabName === 'User Management' && isAdmin && (
            <div className="d-flex flex-column gap-3">
              <form className="row g-2 p-3 rounded border" onSubmit={createUser}>
                <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Full Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} required /></div>
                <div className="col-md-3"><input type="email" className="form-control form-control-sm" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required /></div>
                <div className="col-md-2"><input type="password" className="form-control form-control-sm" placeholder="Password" minLength={8} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required /></div>
                <div className="col-md-2">
                  <select className="form-select form-select-sm" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <button type="submit" className="btn btn-sm btn-gp-primary w-100"><Plus size={14} /> Add User</button>
                </div>
              </form>

              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead><tr><th>User ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td className="font-mono small">{u.userCode}</td>
                        <td className="small fw-semibold">{u.name}</td>
                        <td className="small">{u.email}</td>
                        <td><span className="badge bg-primary-subtle text-primary">{u.role}</span></td>
                        <td><StatusBadge status={u.isActive ? 'Active' : 'Inactive'} /></td>
                        <td className="text-end">
                          {u._id === user?.id ? (
                            <span className="badge bg-info-subtle text-info">Current Admin</span>
                          ) : (
                            <div className="btn-group btn-group-sm">
                              <button type="button" className="btn btn-outline-secondary" onClick={() => toggleUserRole(u)}>
                                Switch Role
                              </button>
                              <button type="button" className="btn btn-outline-danger" onClick={() => setDeleteUserTarget(u)}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tabName === 'API Key Manager' && isAdmin && (
            <div>
              <p className="small text-muted">Manage encrypted Gemini / LLM provider keys, connection health, priority order, and automatic quota failover.</p>
              <Link to="/admin/api-keys" className="btn btn-sm btn-gp-primary">
                <KeyRound size={15} className="me-1" /> Open API Key Manager
              </Link>
            </div>
          )}

          {['General Settings', 'Security Settings', 'File Storage Settings', 'Notification Settings', 'Audit Log Configuration', 'System Preferences'].includes(tabName) &&
            isAdmin &&
            adminSettings && (
              <form className="d-flex flex-column gap-3" onSubmit={saveAdminSettings}>
                {tabName === 'General Settings' && (
                  <div className="row g-3">
                    <div className="col-md-6"><label className="form-label small fw-semibold">Workspace Name</label><input className="form-control form-control-sm" value={adminSettings.general?.workspaceName || ''} onChange={(e) => setAdminSettings({ ...adminSettings, general: { ...adminSettings.general, workspaceName: e.target.value } })} /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Support Email</label><input className="form-control form-control-sm" value={adminSettings.general?.supportEmail || ''} onChange={(e) => setAdminSettings({ ...adminSettings, general: { ...adminSettings.general, supportEmail: e.target.value } })} /></div>
                    <div className="col-12"><label className="form-label small fw-semibold">Tagline</label><input className="form-control form-control-sm" value={adminSettings.general?.tagline || ''} onChange={(e) => setAdminSettings({ ...adminSettings, general: { ...adminSettings.general, tagline: e.target.value } })} /></div>
                  </div>
                )}

                {tabName === 'Security Settings' && (
                  <div className="row g-3">
                    <div className="col-md-4"><label className="form-label small fw-semibold">Max Failed Logins</label><input type="number" className="form-control form-control-sm" value={adminSettings.security?.maxFailedLogins || 5} onChange={(e) => setAdminSettings({ ...adminSettings, security: { ...adminSettings.security, maxFailedLogins: Number(e.target.value) } })} /></div>
                    <div className="col-md-4"><label className="form-label small fw-semibold">Lockout Minutes</label><input type="number" className="form-control form-control-sm" value={adminSettings.security?.lockoutMinutes || 15} onChange={(e) => setAdminSettings({ ...adminSettings, security: { ...adminSettings.security, lockoutMinutes: Number(e.target.value) } })} /></div>
                    <div className="col-md-4"><label className="form-label small fw-semibold">Session Timeout (hrs)</label><input type="number" className="form-control form-control-sm" value={adminSettings.security?.sessionTimeoutHours || 24} onChange={(e) => setAdminSettings({ ...adminSettings, security: { ...adminSettings.security, sessionTimeoutHours: Number(e.target.value) } })} /></div>
                  </div>
                )}

                {tabName === 'File Storage Settings' && (
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Storage Provider</label>
                      <select className="form-select form-select-sm" value={adminSettings.storage?.provider || 'local'} onChange={(e) => setAdminSettings({ ...adminSettings, storage: { ...adminSettings.storage, provider: e.target.value } })}>
                        <option value="local">Secure Local Storage (Dev)</option>
                        <option value="cloudinary">Cloudinary Cloud Storage (Prod)</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Max File Size (MB)</label>
                      <input type="number" className="form-control form-control-sm" value={adminSettings.storage?.maxFileSizeMb || 25} onChange={(e) => setAdminSettings({ ...adminSettings, storage: { ...adminSettings.storage, maxFileSizeMb: Number(e.target.value) } })} />
                    </div>
                  </div>
                )}

                {tabName === 'Notification Settings' && (
                  <div className="d-flex flex-column gap-2">
                    {['enableSecurityAlerts', 'enableFailoverAlerts', 'enableDeadlineReminders'].map((k) => (
                      <label key={k} className="form-check">
                        <input type="checkbox" className="form-check-input" checked={Boolean(adminSettings.notifications?.[k])} onChange={(e) => setAdminSettings({ ...adminSettings, notifications: { ...adminSettings.notifications, [k]: e.target.checked } })} />
                        <span className="form-check-label small">{k}</span>
                      </label>
                    ))}
                  </div>
                )}

                {tabName === 'Audit Log Configuration' && (
                  <div className="row g-3">
                    <div className="col-md-6"><label className="form-label small fw-semibold">Audit Retention (Days)</label><input type="number" className="form-control form-control-sm" value={adminSettings.audit?.retentionDays || 365} onChange={(e) => setAdminSettings({ ...adminSettings, audit: { ...adminSettings.audit, retentionDays: Number(e.target.value) } })} /></div>
                    <div className="col-md-6 d-flex align-items-end">
                      <label className="form-check">
                        <input type="checkbox" className="form-check-input" checked={Boolean(adminSettings.audit?.alertOnUnknownIp)} onChange={(e) => setAdminSettings({ ...adminSettings, audit: { ...adminSettings.audit, alertOnUnknownIp: e.target.checked } })} />
                        <span className="form-check-label small">Alert Admins on Unknown Login IP</span>
                      </label>
                    </div>
                  </div>
                )}

                {tabName === 'System Preferences' && (
                  <div className="d-flex gap-3">
                    <button type="button" className={`btn btn-sm ${theme === 'light' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => toggleTheme('light')}>
                      <Sun size={15} className="me-1" /> Light Mode
                    </button>
                    <button type="button" className={`btn btn-sm ${theme === 'dark' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => toggleTheme('dark')}>
                      <Moon size={15} className="me-1" /> Dark Mode
                    </button>
                  </div>
                )}

                <button type="submit" className="btn btn-sm btn-gp-primary align-self-start">
                  <Save size={14} className="me-1" /> Save Settings
                </button>
              </form>
            )}

          {tabName === 'Session Management' && isAdmin && (
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead><tr><th>User</th><th>IP Address</th><th>Device</th><th>Status</th><th>Last Activity</th><th className="text-end">Action</th></tr></thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s._id}>
                      <td className="small fw-semibold">{s.user?.name || user?.name}</td>
                      <td className="font-mono small">{s.ipAddress}</td>
                      <td className="small text-muted">{s.deviceLabel}</td>
                      <td>
                        <StatusBadge status={s.isActive ? 'Active' : 'Inactive'} />
                        {s.sessionId === currentSessionId && <span className="badge bg-info-subtle text-info ms-1">Current</span>}
                      </td>
                      <td className="small text-muted">{new Date(s.lastActivityAt).toLocaleString()}</td>
                      <td className="text-end">
                        {s.isActive && (
                          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => revokeSession(s.sessionId)}>
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        show={Boolean(deleteUserTarget)}
        title="Delete User Account"
        message={`Delete ${deleteUserTarget?.name} (${deleteUserTarget?.email})?`}
        confirmText="Delete User"
        onConfirm={deleteUser}
        onCancel={() => setDeleteUserTarget(null)}
      />
    </div>
  );
}
