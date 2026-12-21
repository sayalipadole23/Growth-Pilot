import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  CloudUpload,
  FileText,
  FolderOpen,
  KeyRound,
  LogIn,
  RefreshCw,
  RotateCcw,
  Settings,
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
      {/* Executive Hero Banner */}
      <div className="gp-gradient-banner p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-2">
            <span className="badge bg-white bg-opacity-25 text-white">ADMIN WORKSPACE</span>
            <span className="badge bg-success bg-opacity-75 text-white">● Live Sync</span>
          </div>
          <h3 className="fw-bold mb-1">Welcome back, {user?.name}</h3>
          <p className="mb-0 opacity-75 small">
            {user?.jobTitle ? `${user.jobTitle} · ` : ''}Workspace overview, team roles, and project velocity.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <Link to="/admin/uploads" className="btn btn-sm btn-light text-dark fw-semibold d-inline-flex align-items-center gap-1">
            <CloudUpload size={14} /> Upload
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

      {/* 4 Executive KPI Cards */}
      <div className="row g-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="col-12 col-sm-6 col-xl-3">
              <Link to={k.to} className="text-decoration-none text-reset">
                <div
                  className="gp-card gp-card-hover p-3 p-md-4 h-100 d-flex flex-column justify-content-between gap-2"
                  style={{ borderTop: `3px solid ${k.color}` }}
                >
                  <div className="d-flex align-items-start justify-content-between">
                    <div>
                      <div className="text-muted small fw-semibold">{k.label}</div>
                      {loading ? (
                        <div className="gp-skeleton mt-2" style={{ width: 64, height: 30 }} />
                      ) : (
                        <div className="fs-2 fw-bold mt-1" style={{ letterSpacing: '-0.02em' }}>{k.value}</div>
                      )}
                    </div>
                    <div className="gp-kpi-icon" style={{ background: k.bg, color: k.color }}>
                      <Icon size={21} />
                    </div>
                  </div>
                  <div className="d-flex align-items-center justify-content-between text-muted pt-1 border-top" style={{ fontSize: '0.75rem' }}>
                    <span className="text-truncate">{k.sub}</span>
                    <ArrowUpRight size={14} className="flex-shrink-0 ms-1" />
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>

      {/* Role-Based Admin Team Members */}
      {(() => {
        const adminMembers = (data?.teamMembers || []).filter((tm) => tm.role === 'ADMIN');
        const avatarGradients = [
          'linear-gradient(135deg, #2563eb, #7c3aed)',
          'linear-gradient(135deg, #0ea5e9, #2563eb)',
          'linear-gradient(135deg, #10b981, #0ea5e9)',
          'linear-gradient(135deg, #8b5cf6, #ec4899)',
          'linear-gradient(135deg, #f59e0b, #ef4444)',
          'linear-gradient(135deg, #14b8a6, #6366f1)',
        ];
        return (
          <div className="gp-card p-3 p-md-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
              <div className="d-flex align-items-center gap-2">
                <div className="gp-kpi-icon" style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(37,99,235,0.12)', color: '#2563EB' }}>
                  <Users size={18} />
                </div>
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <h6 className="fw-bold mb-0">Admin Team Members by Role</h6>
                    <span className="badge bg-primary-subtle text-primary">{adminMembers.length}</span>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    Inspect any member&apos;s workspace or switch directly into their account.
                  </div>
                </div>
              </div>
              <Link to="/settings" className="btn btn-sm btn-outline-primary">Manage Team</Link>
            </div>

            <div className="row g-3">
              {adminMembers.map((tm, idx) => {
                const initials = (tm.name || 'TM').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
                const isSelf = String(tm._id) === String(user?.id);
                const grad = avatarGradients[idx % avatarGradients.length];
                return (
                  <div key={tm._id} className="col-12 col-md-6 col-xl-4">
                    <div
                      className={`gp-card gp-card-hover p-3 h-100 d-flex flex-column justify-content-between gap-3 ${
                        isSelf ? 'border-primary' : ''
                      }`}
                    >
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <div className="d-flex align-items-center gap-3 min-w-0">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0 shadow-sm"
                            style={{ width: 44, height: 44, fontSize: '0.85rem', background: grad }}
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="fw-bold text-truncate" style={{ fontSize: '0.92rem' }}>{tm.name}</div>
                            <div className="text-muted text-truncate" style={{ fontSize: '0.73rem' }}>{tm.email}</div>
                          </div>
                        </div>
                        {isSelf ? (
                          <span className="badge bg-primary-subtle text-primary flex-shrink-0">You</span>
                        ) : (
                          <span className="badge bg-success-subtle text-success flex-shrink-0">Active</span>
                        )}
                      </div>

                      <div className="d-flex flex-wrap align-items-center gap-2">
                        <span className="badge bg-primary-subtle text-primary">{tm.jobTitle || 'Administrator'}</span>
                        <span className="text-muted" style={{ fontSize: '0.73rem' }}>
                          {tm.department || 'Digital Marketing'}
                        </span>
                      </div>

                      <div className="d-flex align-items-center gap-2 pt-2 border-top">
                        <Link
                          to={isSelf ? '/dashboard' : `/team/${tm._id}`}
                          className="btn btn-sm btn-outline-secondary flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1"
                        >
                          View Workspace <ArrowUpRight size={13} />
                        </Link>
                        {!isSelf && (
                          <button
                            type="button"
                            className="btn btn-sm btn-gp-primary py-1 px-3 d-inline-flex align-items-center justify-content-center gap-1"
                            onClick={() => handleDirectLogin(tm)}
                            disabled={switchingUserId === tm._id}
                            title={`Direct login as ${tm.name}`}
                          >
                            <LogIn size={13} />
                            <span>{switchingUserId === tm._id ? '...' : 'Login'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {!loading && !adminMembers.length && (
                <div className="col-12 small text-muted">No active admin team members found.</div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Analytics Row with Inline Period Filter */}
      <div className="row g-3">
        <div className="col-lg-8">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h6 className="fw-bold mb-0">Monthly Activity ({year})</h6>
              <div className="d-flex flex-wrap gap-2 align-items-center">
                <select className="form-select form-select-sm w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                  {[2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
                <select className="form-select form-select-sm w-auto" value={month} onChange={(e) => setMonth(e.target.value)}>
                  <option value="">All Months</option>
                  {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                </select>
                <input type="date" className="form-control form-control-sm" style={{ width: 132 }} value={startDate} onChange={(e) => setStartDate(e.target.value)} title="From date" />
                <input type="date" className="form-control form-control-sm" style={{ width: 132 }} value={endDate} onChange={(e) => setEndDate(e.target.value)} title="To date" />
                {hasActiveFilters && (
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetFilters} title="Reset filters">
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>
            </div>
            <div style={{ height: 245 }}>
              {loading ? (
                <div className="gp-skeleton w-100 h-100" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.monthlyAnalytics || []}>
                    <defs>
                      <linearGradient id="gpFilesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gpProjectsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Area type="monotone" dataKey="files" name="Uploaded Files" stroke="#2563EB" fill="url(#gpFilesGrad)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="projects" name="Projects" stroke="#7C3AED" fill="url(#gpProjectsGrad)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <h6 className="fw-bold mb-2">Project Status</h6>
            <div style={{ height: 215 }} className="position-relative d-flex align-items-center justify-content-center">
              {loading ? (
                <div className="gp-skeleton w-100 h-100" />
              ) : totalCompletion === 0 ? (
                <div className="text-muted small">No projects in selected period.</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data?.completionBreakdown || []} dataKey="value" innerRadius={58} outerRadius={82} paddingAngle={4}>
                        {(data?.completionBreakdown || []).map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div
                    className="position-absolute text-center"
                    style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}
                  >
                    <div className="fs-4 fw-bold lh-1">{totalCompletion}</div>
                    <div className="text-muted" style={{ fontSize: '0.68rem' }}>Total</div>
                  </div>
                </>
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

      {/* Bottom 3 Workspace Cards */}
      <div className="row g-3">
        <div className="col-lg-4">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">User Activity Overview</h6>
              <Link to="/settings" className="small text-decoration-none">Users</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.userOverview || []).map((u) => {
                const initials = (u.name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
                return (
                  <div key={u._id} className="d-flex justify-content-between align-items-center p-2 px-3 rounded-3 border">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
                        style={{ width: 30, height: 30, fontSize: '0.68rem', background: '#334155' }}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="small fw-semibold text-truncate">{u.name}</div>
                        <div className="text-muted font-mono text-truncate" style={{ fontSize: '0.7rem' }}>{u.userCode} · {u.role}</div>
                      </div>
                    </div>
                    <StatusBadge status={u.isActive ? 'Active' : 'Inactive'} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Recently Uploaded Documents</h6>
              <Link to="/repository" className="small text-decoration-none">Repository</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.recentFiles || []).map((f) => (
                <div key={f._id} className="p-2 px-3 rounded-3 border d-flex align-items-center gap-2">
                  <FileText size={15} className="text-primary flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="small fw-semibold text-truncate">{f.originalName}</div>
                    <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                      {f.section} · By {f.uploadedBy?.name || 'User'}
                    </div>
                  </div>
                </div>
              ))}
              {!data?.recentFiles?.length && <div className="small text-muted">No files uploaded yet.</div>}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Recent Client Onboarding</h6>
              <Link to="/clients" className="small text-decoration-none">Clients</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.recentClients || []).map((c) => (
                <div key={c._id} className="d-flex justify-content-between align-items-center p-2 px-3 rounded-3 border gap-2">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <Briefcase size={15} className="text-success flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="small fw-semibold text-truncate">{c.companyName}</div>
                      <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>{c.projectName}</div>
                    </div>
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
