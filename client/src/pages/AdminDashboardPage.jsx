import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  CloudUpload,
  FolderOpen,
  KeyRound,
  LogIn,
  RefreshCw,
  RotateCcw,
  Settings,
  Shield,
  ShieldAlert,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function AdminDashboardPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [switchingUserId, setSwitchingUserId] = useState(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const params = { year };
      if (month) params.month = month;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await api.get('/dashboard/admin', { params });
      setData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load admin dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [year, month, startDate, endDate]);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadDashboard(false);
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  const hasActiveFilters = Boolean(month || startDate || endDate);
  const resetFilters = () => {
    setMonth('');
    setStartDate('');
    setEndDate('');
  };

  const handleDirectLogin = async (member) => {
    setSwitchingUserId(member._id);
    try {
      const res = await api.post(`/auth/impersonate/${member._id}`);
      if (res.data?.token) {
        localStorage.setItem('gp_token', res.data.token);
      }
      await refreshUser();
      toast.success(`Signed in as ${member.name}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to switch to member');
    } finally {
      setSwitchingUserId(null);
    }
  };

  const stats = data?.stats || {};
  const kpis = [
    {
      label: 'Team & Users',
      value: stats.totalUsers ?? 0,
      sub: `${stats.activeUsers ?? 0} active accounts`,
      to: '/settings',
      icon: Users,
      bg: 'rgba(37,99,235,0.12)',
      color: '#2563EB',
    },
    {
      label: 'Projects',
      value: stats.totalProjects ?? 0,
      sub: `${stats.activeProjects ?? 0} active · ${stats.completedProjects ?? 0} done · ${stats.pendingProjects ?? 0} pending`,
      to: '/repository',
      icon: FolderOpen,
      bg: 'rgba(124,58,237,0.12)',
      color: '#7C3AED',
    },
    {
      label: 'Clients',
      value: stats.totalClients ?? 0,
      sub: 'Onboarded organizations',
      to: '/clients',
      icon: Briefcase,
      bg: 'rgba(16,185,129,0.12)',
      color: '#10B981',
    },
    {
      label: 'Uploaded Files',
      value: stats.totalFiles ?? 0,
      sub: 'Across all workspaces',
      to: '/admin/uploads',
      icon: CloudUpload,
      bg: 'rgba(14,165,233,0.12)',
      color: '#0EA5E9',
    },
  ];

  const totalCompletion = (data?.completionBreakdown || []).reduce((acc, d) => acc + (d.value || 0), 0);

  return (
    <div className="d-flex flex-column gap-3">
      {/* Clean Hero Banner */}
      <div className="gp-gradient-banner p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-2">
            <span className="badge bg-white bg-opacity-25">ADMIN OVERVIEW</span>
            <span className="badge bg-success bg-opacity-75">● Live Sync</span>
          </div>
          <h3 className="fw-bold mb-1">Welcome back, {user?.name}</h3>
          <p className="mb-0 opacity-75 small">Workspace health, project velocity, and security telemetry at a glance.</p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link to="/admin/uploads" className="btn btn-sm btn-light text-dark fw-semibold d-inline-flex align-items-center gap-1">
            <CloudUpload size={14} /> Upload
          </Link>
          <Link to="/admin/security-audit" className="btn btn-sm btn-light text-dark fw-semibold d-inline-flex align-items-center gap-1">
            <Shield size={14} /> Audit Logs
          </Link>
          <Link to="/admin/api-keys" className="btn btn-sm btn-light text-dark fw-semibold d-inline-flex align-items-center gap-1">
            <KeyRound size={14} /> API Keys
          </Link>
          <Link to="/settings" className="btn btn-sm btn-light text-dark fw-semibold d-inline-flex align-items-center gap-1">
            <Settings size={14} /> Settings
          </Link>
          <button
            type="button"
            className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-1"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            title="Refresh telemetry"
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {/* Unified Compact Filter Bar */}
      <div className="gp-card px-3 py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span className="small fw-semibold text-muted">Telemetry Filters</span>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <select className="form-select form-select-sm w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select className="form-select form-select-sm w-auto" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">All Months</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input type="date" className="form-control form-control-sm w-auto" value={startDate} onChange={(e) => setStartDate(e.target.value)} title="From date" />
          <input type="date" className="form-control form-control-sm w-auto" value={endDate} onChange={(e) => setEndDate(e.target.value)} title="To date" />
          {hasActiveFilters && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetFilters}>
              <RotateCcw size={13} className="me-1" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* 4 Clean Primary KPI Cards */}
      <div className="row g-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="col-12 col-sm-6 col-xl-3">
              <Link to={k.to} className="text-decoration-none text-reset">
                <div
                  className="gp-card gp-card-hover p-3 h-100 d-flex flex-column justify-content-between gap-2"
                  style={{ borderTop: `3px solid ${k.color}` }}
                >
                  <div className="d-flex align-items-start justify-content-between">
                    <div>
                      <div className="text-muted small fw-medium">{k.label}</div>
                      {loading ? (
                        <div className="gp-skeleton mt-2" style={{ width: 64, height: 28 }} />
                      ) : (
                        <div className="fs-3 fw-bold mt-1">{k.value}</div>
                      )}
                    </div>
                    <div className="gp-kpi-icon" style={{ background: k.bg, color: k.color }}>
                      <Icon size={20} />
                    </div>
                  </div>
                  <div className="d-flex align-items-center justify-content-between text-muted" style={{ fontSize: '0.75rem' }}>
                    <span className="text-truncate">{k.sub}</span>
                    <ArrowUpRight size={14} className="flex-shrink-0 ms-1" />
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>

      {/* Team Members by Role — Click Name to View or Direct Login */}
      <div className="gp-card p-3 p-md-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h6 className="fw-bold mb-0"><Users size={16} className="me-2 text-primary" />Team Members by Role</h6>
            <div className="text-muted" style={{ fontSize: '0.76rem' }}>
              Click any team member&apos;s name to view their projects &amp; tasks, or use Direct Login to enter their workspace.
            </div>
          </div>
          <Link to="/settings" className="btn btn-sm btn-outline-primary">Manage Team Roles</Link>
        </div>
        <div className="row g-2">
          {(data?.teamMembers || []).map((tm) => {
            const initials = (tm.name || 'TM').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
            return (
              <div key={tm._id} className="col-12 col-md-6 col-xl-4">
                <div className="p-2 px-3 rounded-3 border d-flex justify-content-between align-items-center gap-2 gp-card-hover">
                  <Link to={`/team/${tm._id}`} className="text-decoration-none text-reset min-w-0 flex-grow-1 d-flex align-items-center gap-2">
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
                      style={{ width: 36, height: 36, fontSize: '0.76rem', background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="small fw-bold text-truncate text-primary">{tm.name}</div>
                      <div className="text-muted text-truncate" style={{ fontSize: '0.73rem' }}>
                        {tm.jobTitle || tm.role} · {tm.department || 'Digital Marketing'}
                      </div>
                    </div>
                  </Link>
                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    {String(tm._id) !== String(user?.id) && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary py-1 px-2 d-inline-flex align-items-center gap-1"
                        onClick={() => handleDirectLogin(tm)}
                        disabled={switchingUserId === tm._id}
                        title={`Direct login as ${tm.name}`}
                      >
                        <LogIn size={12} />
                        <span style={{ fontSize: '0.72rem' }}>
                          {switchingUserId === tm._id ? '...' : 'Login'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {!loading && !data?.teamMembers?.length && (
            <div className="col-12 small text-muted">No active team members found.</div>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-3">
        <div className="col-lg-8">
          <div className="gp-card p-3 p-md-4 h-100">
            <h6 className="fw-bold mb-3">Monthly Activity ({year})</h6>
            <div style={{ height: 250 }}>
              {loading ? (
                <div className="gp-skeleton w-100 h-100" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.monthlyAnalytics || []}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Area type="monotone" dataKey="files" name="Uploaded Files" stroke="#2563EB" fill="rgba(37,99,235,0.16)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="projects" name="Projects" stroke="#7C3AED" fill="rgba(124,58,237,0.14)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <h6 className="fw-bold mb-2">Project Status</h6>
            <div style={{ height: 200 }} className="d-flex align-items-center justify-content-center">
              {loading ? (
                <div className="gp-skeleton w-100 h-100" />
              ) : totalCompletion === 0 ? (
                <div className="text-muted small">No projects in selected period.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data?.completionBreakdown || []} dataKey="value" innerRadius={54} outerRadius={78} paddingAngle={4}>
                      {(data?.completionBreakdown || []).map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="d-flex justify-content-around small pt-2 border-top">
              {(data?.completionBreakdown || []).map((d) => (
                <span key={d.name} className="fw-medium">
                  <span style={{ color: d.color }}>●</span> {d.name} ({d.value})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Recent Login Activities</h6>
              <Link to="/admin/security-audit" className="small text-decoration-none">Open Audit Center</Link>
            </div>
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr><th>User</th><th>IP Address</th><th>Status</th><th>Time</th></tr>
                </thead>
                <tbody>
                  {(data?.recentLogins || []).map((l) => (
                    <tr key={l._id}>
                      <td className="small fw-semibold">{l.userName}</td>
                      <td className="small font-mono">{l.ipAddress}</td>
                      <td><StatusBadge status={l.status} /></td>
                      <td className="small text-muted">{new Date(l.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {!data?.recentLogins?.length && (
                    <tr><td colSpan={4} className="small text-muted text-center py-3">No login events recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">System Security Alerts</h6>
              <Link to="/admin/security-audit" className="small text-decoration-none">Inspect All</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.securityAlerts || []).map((a) => (
                <div key={a._id} className="p-2 px-3 rounded-3 border border-warning-subtle bg-warning-subtle text-dark d-flex align-items-start gap-2 small">
                  <ShieldAlert size={16} className="text-warning flex-shrink-0 mt-1" />
                  <div>
                    <div className="fw-semibold">{a.activityType} — {a.userName}</div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{a.description} ({a.ipAddress})</div>
                  </div>
                </div>
              ))}
              {!data?.securityAlerts?.length && (
                <div className="p-3 rounded-3 bg-success-subtle text-success small">
                  No suspicious security alerts flagged.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-4">
          <div className="gp-card p-3 h-100">
            <h6 className="fw-bold mb-3">User Activity Overview</h6>
            <div className="d-flex flex-column gap-2">
              {(data?.userOverview || []).map((u) => (
                <div key={u._id} className="d-flex justify-content-between align-items-center p-2 rounded border">
                  <div>
                    <div className="small fw-semibold">{u.name}</div>
                    <div className="text-muted font-mono" style={{ fontSize: '0.72rem' }}>{u.userCode} · {u.role}</div>
                  </div>
                  <StatusBadge status={u.isActive ? 'Active' : 'Inactive'} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Recently Uploaded Documents</h6>
              <Link to="/repository" className="small text-decoration-none">Repository</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.recentFiles || []).map((f) => (
                <div key={f._id} className="p-2 rounded border">
                  <div className="small fw-semibold text-truncate">{f.originalName}</div>
                  <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                    {f.section} · By {f.uploadedBy?.name || 'User'}
                  </div>
                </div>
              ))}
              {!data?.recentFiles?.length && <div className="small text-muted">No files uploaded yet.</div>}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Recent Client Onboarding</h6>
              <Link to="/clients" className="small text-decoration-none">Clients</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.recentClients || []).map((c) => (
                <div key={c._id} className="d-flex justify-content-between align-items-center p-2 rounded border">
                  <div>
                    <div className="small fw-semibold">{c.companyName}</div>
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>{c.projectName}</div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
              {!data?.recentClients?.length && <div className="small text-muted">No clients onboarded yet.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
