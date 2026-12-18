import React, { useCallback, useEffect, useState } from 'react';
import { Download, Lock, Shield, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function SecurityAuditPage() {
  const [summary, setSummary] = useState({});
  const [logs, setLogs] = useState([]);
  const [activityTypes, setActivityTypes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [filters, setFilters] = useState({
    userId: '',
    userName: '',
    activityType: '',
    ipAddress: '',
    status: '',
    startDate: '',
    endDate: '',
    sortOrder: 'desc',
    page: 1,
  });

  const loadAudit = useCallback(async () => {
    try {
      const [sumRes, logsRes] = await Promise.all([
        api.get('/audit/summary'),
        api.get('/audit/logs', { params: filters }),
      ]);
      setSummary(sumRes.data.summary || {});
      setLogs(logsRes.data.logs || []);
      setActivityTypes(logsRes.data.activityTypes || []);
      setPagination(logsRes.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load Security & Audit logs');
    }
  }, [filters]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const exportCsv = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.append(k, v);
    });
    window.open(`/api/audit/export/csv?${params.toString()}`, '_blank');
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Shield size={20} className="text-primary" />
            <h4 className="fw-bold mb-0">Security &amp; Audit Center</h4>
          </div>
          <p className="small text-muted mb-0 mt-1">
            Immutable server-side audit trail with IP tracking, device telemetry, suspicious login detection, and CSV reporting.
          </p>
        </div>
        <button type="button" className="btn btn-sm btn-gp-primary" onClick={exportCsv}>
          <Download size={15} className="me-1" /> Export CSV Report
        </button>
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

      {/* Filter Bar */}
      <div className="gp-card p-3">
        <div className="row g-2">
          <div className="col-md-2">
            <input className="form-control form-control-sm" placeholder="User ID (USR-...)" value={filters.userId} onChange={(e) => setFilters({ ...filters, userId: e.target.value, page: 1 })} />
          </div>
          <div className="col-md-2">
            <input className="form-control form-control-sm" placeholder="User Name" value={filters.userName} onChange={(e) => setFilters({ ...filters, userName: e.target.value, page: 1 })} />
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
          <div className="col-md-1">
            <select className="form-select form-select-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
              <option value="">Status</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILURE">FAILURE</option>
              <option value="ALERT">ALERT</option>
            </select>
          </div>
          <div className="col-md-3 d-flex gap-1">
            <input type="date" className="form-control form-control-sm" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })} />
            <input type="date" className="form-control form-control-sm" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })} />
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
