import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  CloudUpload,
  FolderOpen,
  ShieldAlert,
  Users,
} from 'lucide-react';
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
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = { year };
      if (month) params.month = month;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await api.get('/dashboard/admin', { params });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [year, month, startDate, endDate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = data?.stats || {};
  const kpis = [
    { label: 'Total Registered Users', value: stats.totalUsers ?? 0, icon: Users, bg: 'rgba(37,99,235,0.12)', color: '#2563EB' },
    { label: 'Active Users', value: stats.activeUsers ?? 0, icon: Activity, bg: 'rgba(16,185,129,0.12)', color: '#10B981' },
    { label: 'Total Projects', value: stats.totalProjects ?? 0, icon: FolderOpen, bg: 'rgba(124,58,237,0.12)', color: '#7C3AED' },
    { label: 'Active Projects', value: stats.activeProjects ?? 0, icon: Clock, bg: 'rgba(14,165,233,0.12)', color: '#0EA5E9' },
    { label: 'Completed Projects', value: stats.completedProjects ?? 0, icon: CheckCircle2, bg: 'rgba(16,185,129,0.12)', color: '#10B981' },
    { label: 'Pending Projects', value: stats.pendingProjects ?? 0, icon: AlertTriangle, bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
    { label: 'Total Clients', value: stats.totalClients ?? 0, icon: Briefcase, bg: 'rgba(37,99,235,0.12)', color: '#2563EB' },
    { label: 'Total Uploaded Files', value: stats.totalFiles ?? 0, icon: CloudUpload, bg: 'rgba(124,58,237,0.12)', color: '#7C3AED' },
  ];

  return (
    <div className="d-flex flex-column gap-4">
      <div className="gp-gradient-banner p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <span className="badge bg-white bg-opacity-25 mb-2">ADMIN DASHBOARD</span>
          <h3 className="fw-bold mb-1">Welcome, {user?.name}</h3>
          <p className="mb-0 opacity-75 small">Organize Smarter. Work Better. Grow Faster. — Real-time workspace telemetry &amp; security overview.</p>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center">
          <select className="form-select form-select-sm w-auto bg-white text-dark" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select className="form-select form-select-sm w-auto bg-white text-dark" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">All Months</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input type="date" className="form-control form-control-sm w-auto bg-white text-dark" value={startDate} onChange={(e) => setStartDate(e.target.value)} title="From date" />
          <input type="date" className="form-control form-control-sm w-auto bg-white text-dark" value={endDate} onChange={(e) => setEndDate(e.target.value)} title="To date" />
        </div>
      </div>

      <div className="row g-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="col-6 col-md-4 col-xl-3">
              <div className="gp-card gp-card-hover p-3 d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small">{k.label}</div>
                  <div className="fs-4 fw-bold mt-1">{loading ? '...' : k.value}</div>
                </div>
                <div className="gp-kpi-icon" style={{ background: k.bg, color: k.color }}>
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
            <h6 className="fw-bold mb-3">Monthly Activity Analytics ({year})</h6>
            <div style={{ height: 270 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.monthlyAnalytics || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="files" name="Uploaded Files" stroke="#2563EB" fill="rgba(37,99,235,0.18)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="projects" name="Projects" stroke="#7C3AED" fill="rgba(124,58,237,0.16)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 p-md-4 h-100">
            <h6 className="fw-bold mb-3">Project Completion Chart</h6>
            <div style={{ height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.completionBreakdown || []} dataKey="value" innerRadius={52} outerRadius={78} paddingAngle={4}>
                    {(data?.completionBreakdown || []).map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="d-flex justify-content-around small">
              {(data?.completionBreakdown || []).map((d) => (
                <span key={d.name}>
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
