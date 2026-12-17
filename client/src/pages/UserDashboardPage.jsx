import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Clock, FileText, FolderOpen, Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/user')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};

  return (
    <div className="d-flex flex-column gap-4">
      <div className="gp-gradient-banner p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <span className="badge bg-white bg-opacity-25 mb-2">USER WORKSPACE</span>
          <h3 className="fw-bold mb-1">Welcome back, {user?.name}</h3>
          <p className="mb-0 opacity-75 small">
            Organize Smarter. Work Better. Grow Faster. — Manage your assigned &amp; personal projects securely.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/repository" className="btn btn-light btn-sm fw-semibold">
            <FolderOpen size={15} className="me-1" /> Open Repository
          </Link>
          <Link to="/ai-support" className="btn btn-outline-light btn-sm">
            <Sparkles size={15} className="me-1" /> AI Support
          </Link>
        </div>
      </div>

      <div className="row g-3">
        {[
          { label: 'My Total Projects', val: stats.myTotalProjects ?? 0, icon: FolderOpen, color: '#2563EB', bg: 'rgba(37,99,235,0.12)' },
          { label: 'Active Projects', val: stats.activeProjects ?? 0, icon: Clock, color: '#7C3AED', bg: 'rgba(124,58,237,0.12)' },
          { label: 'Completed Projects', val: stats.completedProjects ?? 0, icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'Pending Tasks', val: stats.pendingTasks ?? 0, icon: Bell, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="col-6 col-lg-3">
              <div className="gp-card gp-card-hover p-3 d-flex justify-content-between align-items-center">
                <div>
                  <div className="text-muted small">{c.label}</div>
                  <div className="fs-3 fw-bold mt-1">{loading ? '...' : c.val}</div>
                </div>
                <div className="gp-kpi-icon" style={{ background: c.bg, color: c.color }}>
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="gp-card p-3 p-md-4 h-100">
            <h6 className="fw-bold mb-3">Monthly Work Summary</h6>
            <div style={{ height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.monthlySummary || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="projects" name="Projects" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="documents" name="Documents" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="gp-card p-3 p-md-4 h-100">
            <h6 className="fw-bold mb-3">Project Deadlines</h6>
            <div className="d-flex flex-column gap-2">
              {(data?.projectDeadlines || []).map((p) => (
                <div key={p._id} className="p-2 px-3 rounded border d-flex justify-content-between align-items-center">
                  <div>
                    <div className="small fw-bold">{p.name}</div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                      Due {new Date(p.deadline).toLocaleDateString()} · {p.progress}%
                    </div>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
              {!data?.projectDeadlines?.length && (
                <div className="small text-muted">No upcoming deadlines on active projects.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-4">
          <div className="gp-card p-3 h-100">
            <h6 className="fw-bold mb-3">Recent Activities</h6>
            <div className="d-flex flex-column gap-2">
              {(data?.recentActivities || []).map((a) => (
                <div key={a._id} className="p-2 rounded border">
                  <div className="small fw-semibold">{a.activityType}</div>
                  <div className="text-muted" style={{ fontSize: '0.74rem' }}>{a.description}</div>
                </div>
              ))}
              {!data?.recentActivities?.length && <div className="small text-muted">No recent activity logged.</div>}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Recent Documents</h6>
              <Link to="/repository" className="small text-decoration-none">View All</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.recentDocuments || []).map((d) => (
                <div key={d._id} className="p-2 rounded border d-flex align-items-center gap-2">
                  <FileText size={16} className="text-primary flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="small fw-semibold text-truncate">{d.originalName}</div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>{d.section}</div>
                  </div>
                </div>
              ))}
              {!data?.recentDocuments?.length && <div className="small text-muted">No accessible documents yet.</div>}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="gp-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Notifications</h6>
              <Link to="/notifications" className="small text-decoration-none">View All</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.notifications || []).map((n) => (
                <div key={n._id} className="p-2 rounded border">
                  <div className="small fw-semibold">{n.title}</div>
                  <div className="text-muted" style={{ fontSize: '0.74rem' }}>{n.message}</div>
                </div>
              ))}
              {!data?.notifications?.length && <div className="small text-muted">You are all caught up.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
