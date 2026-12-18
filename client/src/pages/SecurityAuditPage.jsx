import React, { useCallback, useEffect, useState } from 'react';
import { Download, Lock, RefreshCw, RotateCcw, Shield, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

const INITIAL_FILTERS = {
  userId: '',
  userName: '',
  userRole: '',
  category: '',
  activityType: '',
  ipAddress: '',
  status: '',
  suspiciousOnly: false,
  startDate: '',
  endDate: '',
  sortOrder: 'desc',
  page: 1,
};

export default function SecurityAuditPage() {
  const [summary, setSummary] = useState({});
  const [perAdminStats, setPerAdminStats] = useState([]);
  const [logs, setLogs] = useState([]);
  const [activityTypes, setActivityTypes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [liveRefresh, setLiveRefresh] = useState(true);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(INITIAL_FILTERS);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 280);
    return () => clearTimeout(timer);
  }, [filters]);

  const loadSummary = useCallback(async () => {
    try {
      const sumRes = await api.get('/audit/summary');
      setSummary(sumRes.data.summary || {});
      setPerAdminStats(sumRes.data.perAdminStats || []);
    } catch {
      // handled in loadLogs toast
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const params = { ...debouncedFilters };
      if (!params.suspiciousOnly) delete params.suspiciousOnly;
      const logsRes = await api.get('/audit/logs', { params });
      setLogs(logsRes.data.logs || []);
      setActivityTypes(logsRes.data.activityTypes || []);
      setPagination(logsRes.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load Security & Audit logs');
    } finally {
      setLoadingLogs(false);
    }
  }, [debouncedFilters]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // Live auto-refresh every 10s so every admin sees activity from all users/admins in real time
  useEffect(() => {
    if (!liveRefresh) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadSummary();
        loadLogs();
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [liveRefresh, loadSummary, loadLogs]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== false) params[k] = v;
      });
      const res = await api.get('/audit/export/csv', { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `growthpilot-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Audit CSV report downloaded');
    } catch {
      toast.error('Failed to export CSV report');
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = Boolean(
    filters.userId ||
    filters.userName ||
    filters.userRole ||
    filters.category ||
    filters.activityType ||
    filters.ipAddress ||
    filters.status ||
    filters.suspiciousOnly ||
    filters.startDate ||
    filters.endDate
  );

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Shield size={20} className="text-primary" />
            <h4 className="fw-bold mb-0">Security &amp; Audit Center</h4>
          </div>
          <p className="small text-muted mb-0 mt-1">
            Global immutable audit trail of all user &amp; admin activity, IP tracking, suspicious login detection, and CSV reporting.
          </p>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className={`btn btn-sm ${liveRefresh ? 'btn-success' : 'btn-outline-secondary'}`}
            onClick={() => setLiveRefresh((v) => !v)}
            title="Toggle 10-second live auto-refresh"
          >
            {liveRefresh ? '● Live (10s)' : 'Live Paused'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => { loadSummary(); loadLogs(); }}
            disabled={loadingLogs}
            title="Refresh audit data"
          >
            <RefreshCw size={15} />
          </button>
          <button type="button" className="btn btn-sm btn-gp-primary" onClick={exportCsv} disabled={exporting}>
            <Download size={15} className="me-1" /> {exporting ? 'Exporting...' : 'Export CSV Report'}
          </button>
        </div>
      </div>

      {/* 6 Security KPI Cards */}
      <div className="row g-3">
        {[
          { label: 'Total Login Attempts', val: summary.totalLoginAttempts ?? 0 },
          { label: 'Successful Logins', val: summary.successfulLogins ?? 0 },
          { label: 'Failed Login Attempts', val: summary.failedLoginAttempts ?? 0 },
          { label: 'Active Sessions', val: summary.activeSessions ?? 0 },
          { label: 'Recent Logouts', val: summary.recentLogouts ?? 0 },
          { label: 'Suspicious Activities', val: summary.suspiciousActivities ?? 0, alert: true },
        ].map((k) => (
          <div key={k.label} className="col-6 col-md-4 col-xl-2">
            <div className={`gp-card p-3 ${k.alert && k.val > 0 ? 'border-danger' : ''}`}>
              <div className="text-muted" style={{ fontSize: '0.74rem' }}>{k.label}</div>
              <div className={`fs-4 fw-bold mt-1 ${k.alert && k.val > 0 ? 'text-danger' : ''}`}>{k.val}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Per-Admin Activity & Failure Breakdown */}
      <div className="gp-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h6 className="fw-bold mb-0">Each Admin&apos;s Activity, Logins &amp; Failure Audit Summary</h6>
          <div className="d-flex gap-2">
            <button
              type="button"
              className={`btn btn-sm ${filters.userRole === 'ADMIN' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setFilters({ ...filters, userRole: filters.userRole === 'ADMIN' ? '' : 'ADMIN', page: 1 })}
            >
              {filters.userRole === 'ADMIN' ? 'Showing All Admin Logs' : 'Filter All Admin Logs'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filters.status === 'FAILURE' ? 'btn-danger' : 'btn-outline-danger'}`}
              onClick={() => setFilters({ ...filters, status: filters.status === 'FAILURE' ? '' : 'FAILURE', page: 1 })}
            >
              {filters.status === 'FAILURE' ? 'Showing Failures' : `Failures Only (${summary.totalFailures ?? 0})`}
            </button>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>Admin ID</th>
                <th>Name &amp; Email</th>
                <th>Last Login</th>
                <th>Last IP</th>
                <th>Total Logs</th>
                <th>Admin Actions</th>
                <th>Failures</th>
                <th className="text-end">Inspect</th>
              </tr>
            </thead>
            <tbody>
              {perAdminStats.map((adm) => (
                <tr key={adm._id}>
                  <td className="font-mono small fw-bold">{adm.userCode}</td>
                  <td className="small">
                    <div className="fw-semibold">{adm.name}</div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>{adm.email}</div>
                  </td>
                  <td className="small text-muted">{adm.lastLogin ? new Date(adm.lastLogin).toLocaleString() : 'Never'}</td>
                  <td className="font-mono small">{adm.lastLoginIp}</td>
                  <td className="small fw-semibold">{adm.totalActivities}</td>
                  <td className="small">{adm.adminActions}</td>
                  <td>
                    <span className={`badge ${adm.failureCount > 0 ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'}`}>
                      {adm.failureCount}
                    </span>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => setFilters({ ...filters, userId: adm.userCode, userRole: 'ADMIN', page: 1 })}
                    >
                      View Logs
                    </button>
                  </td>
                </tr>
              ))}
              {!perAdminStats.length && (
                <tr><td colSpan={8} className="text-center small text-muted py-3">No Admin accounts found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="gp-card p-3">
        <div className="row g-2">
          <div className="col-md-2">
            <input className="form-control form-control-sm" placeholder="User ID (USR-...)" value={filters.userId} onChange={(e) => setFilters({ ...filters, userId: e.target.value, page: 1 })} />
          </div>
          <div className="col-md-2">
            <input className="form-control form-control-sm" placeholder="User Name" value={filters.userName} onChange={(e) => setFilters({ ...filters, userName: e.target.value, page: 1 })} />
          </div>
          <div className="col-md-1">
            <select className="form-select form-select-sm" value={filters.userRole} onChange={(e) => setFilters({ ...filters, userRole: e.target.value, page: 1 })}>
              <option value="">Role</option>
              <option value="ADMIN">ADMIN</option>
              <option value="USER">USER</option>
              <option value="GUEST">GUEST</option>
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}>
              <option value="">All Categories</option>
              {['AUTH', 'ADMIN_ACTIVITY', 'USER_ACTIVITY', 'SECURITY', 'API'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filters.userRole} onChange={(e) => setFilters({ ...filters, userRole: e.target.value, page: 1 })}>
              <option value="">All Roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="USER">USER</option>
              <option value="GUEST">GUEST</option>
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}>
              <option value="">All Categories</option>
              <option value="AUTH">AUTH</option>
              <option value="USER_ACTIVITY">USER_ACTIVITY</option>
              <option value="ADMIN_ACTIVITY">ADMIN_ACTIVITY</option>
              <option value="SECURITY">SECURITY</option>
              <option value="API">API</option>
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filters.activityType} onChange={(e) => setFilters({ ...filters, activityType: e.target.value, page: 1 })}>
              <option value="">All Activities</option>
              {activityTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <input className="form-control form-control-sm" placeholder="IP Address" value={filters.ipAddress} onChange={(e) => setFilters({ ...filters, ipAddress: e.target.value, page: 1 })} />
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
              <option value="">All Statuses</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILURE">FAILURE</option>
              <option value="ALERT">ALERT</option>
            </select>
          </div>
          <div className="col-md-3 d-flex gap-1">
            <input type="date" className="form-control form-control-sm" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })} />
            <input type="date" className="form-control form-control-sm" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })} />
          </div>
          <div className="col-12 d-flex flex-wrap justify-content-between align-items-center gap-2 pt-1">
            <label className="form-check small mb-0">
              <input
                type="checkbox"
                className="form-check-input"
                checked={filters.suspiciousOnly}
                onChange={(e) => setFilters({ ...filters, suspiciousOnly: e.target.checked, page: 1 })}
              />
              <span className="form-check-label fw-semibold text-danger">Suspicious activities only</span>
            </label>
            {hasFilters && (
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setFilters(INITIAL_FILTERS)}>
                <RotateCcw size={13} className="me-1" /> Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Immutable Audit Log Table */}
      <div className="gp-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div className="small text-muted d-flex align-items-center gap-1">
            <Lock size={14} /> Records are immutable ({pagination.total} total)
          </div>
          <select className="form-select form-select-sm w-auto" value={filters.sortOrder} onChange={(e) => setFilters({ ...filters, sortOrder: e.target.value })}>
            <option value="desc">Latest Activity First</option>
            <option value="asc">Oldest Activity First</option>
          </select>
        </div>

        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>Log ID</th>
                <th>User ID</th>
                <th>User Name</th>
                <th>Role</th>
                <th>Activity Type</th>
                <th>Description</th>
                <th>IP Address</th>
                <th>Device / Browser</th>
                <th>Timestamp</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="font-mono small fw-bold">{l.logCode}</td>
                  <td className="font-mono small">{l.userCode}</td>
                  <td className="small fw-semibold">
                    {l.userName} {l.isSuspicious && <ShieldAlert size={13} className="text-danger ms-1" title="Suspicious Activity" />}
                  </td>
                  <td><span className="badge bg-secondary-subtle text-secondary">{l.userRole}</span></td>
                  <td className="small font-mono">{l.activityType}</td>
                  <td className="small">{l.description}</td>
                  <td className="font-mono small">{l.ipAddress}</td>
                  <td className="small text-muted">{l.deviceInfo}</td>
                  <td className="small text-muted text-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                  <td><StatusBadge status={l.status} /></td>
                </tr>
              ))}
              {!logs.length && (
                <tr><td colSpan={10} className="text-center small text-muted py-4">No audit entries match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="d-flex justify-content-between align-items-center mt-3">
          <span className="small text-muted">Page {pagination.page} of {pagination.totalPages}</span>
          <div className="btn-group btn-group-sm">
            <button type="button" className="btn btn-outline-secondary" disabled={pagination.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>
              Previous
            </button>
            <button type="button" className="btn btn-outline-secondary" disabled={pagination.page >= pagination.totalPages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
