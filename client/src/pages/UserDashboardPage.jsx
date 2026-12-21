import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  FolderOpen,
  ListTodo,
  LogIn,
  Sparkles,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import FilePreviewModal from '../components/FilePreviewModal';

export default function UserDashboardPage() {
  const { user, isAdmin, refreshUser } = useAuth();
  const { memberId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);

  const isViewingTeammate = Boolean(memberId && memberId !== user?.id);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = memberId ? `/dashboard/member/${memberId}` : '/dashboard/user';
      const res = await api.get(endpoint);
      setData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load member dashboard');
    } finally {
      setLoading(false);
    }
  }, [memberId, user?.id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCompleteTask = async (taskId) => {
    try {
      await api.patch(`/monthly/tasks/${taskId}`, { status: 'Completed' });
      toast.success('Task marked as Completed');
      loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update task');
    }
  };

  const handleDirectLogin = async () => {
    if (!memberId || !isAdmin) return;
    setSwitching(true);
    try {
      const res = await api.post(`/auth/impersonate/${memberId}`);
      if (res.data?.token) {
        localStorage.setItem('gp_token', res.data.token);
      }
      await refreshUser();
      toast.success(`Signed in as ${res.data?.user?.name || 'team member'}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to switch account');
    } finally {
      setSwitching(false);
    }
  };

  const member = data?.member || user;
  const stats = data?.stats || {};

  return (
    <div className="d-flex flex-column gap-4">
      <div className="gp-gradient-banner p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <span className="badge bg-white bg-opacity-25 text-white">
              {member?.role === 'ADMIN' ? (member?.jobTitle || 'Administrator') : 'USER WORKSPACE'}
            </span>
            {member?.role === 'ADMIN' && member?.department && (
              <span className="badge bg-white bg-opacity-25 text-white">{member.department}</span>
            )}
            {isViewingTeammate && (
              <span className="badge bg-warning text-dark">Viewing Teammate</span>
            )}
          </div>
          <h3 className="fw-bold mb-1">
            {isViewingTeammate ? `${member?.name}'s Workspace` : `Welcome back, ${member?.name}`}
          </h3>
          <p className="mb-0 opacity-75 small">
            Projects, completed work so far, upcoming tasks, and team visibility.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {isViewingTeammate && (
            <button
              type="button"
              className="btn btn-light btn-sm fw-semibold"
              onClick={() => navigate(isAdmin ? '/admin/dashboard' : '/dashboard')}
            >
              <ArrowLeft size={15} className="me-1" /> Back
            </button>
          )}
          {isViewingTeammate && isAdmin && (
            <button
              type="button"
              className="btn btn-warning btn-sm fw-semibold text-dark"
              onClick={handleDirectLogin}
              disabled={switching}
            >
              <LogIn size={15} className="me-1" /> {switching ? 'Switching...' : `Direct Login as ${member?.name}`}
            </button>
          )}
          {!isViewingTeammate && (
            <>
              <Link to="/repository" className="btn btn-light btn-sm fw-semibold">
                <FolderOpen size={15} className="me-1" /> Open Repository
              </Link>
              <Link to="/ai-support" className="btn btn-outline-light btn-sm">
                <Sparkles size={15} className="me-1" /> AI Support
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="row g-3">
        {[
          { label: 'My Projects', val: stats.myTotalProjects ?? 0, icon: FolderOpen, color: '#2563EB', bg: 'rgba(37,99,235,0.12)' },
          { label: 'Active Projects', val: stats.activeProjects ?? 0, icon: Clock, color: '#7C3AED', bg: 'rgba(124,58,237,0.12)' },
          { label: 'Tasks Done So Far', val: stats.completedTasks ?? 0, icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'Upcoming Tasks', val: stats.pendingTasks ?? 0, icon: ListTodo, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="col-6 col-lg-3">
              <div className="gp-card gp-card-hover p-3 d-flex justify-content-between align-items-center" style={{ borderTop: `3px solid ${c.color}` }}>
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

      {/* Tasks: What I'll Do Next & What I've Done So Far */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0"><ListTodo size={16} className="me-2 text-warning" />What {isViewingTeammate ? member?.name : "I'll"} Do Next</h6>
              <Link to="/monthly" className="small text-decoration-none">Monthly Planner</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.pendingTasks || []).map((t) => (
                <div key={t._id} className="p-2 px-3 rounded-3 border d-flex justify-content-between align-items-center gap-2">
                  <div className="min-w-0">
                    <div className="small fw-semibold text-truncate">{t.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                      {t.priority} · Due {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'TBD'}
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2 flex-shrink-0">
                    <StatusBadge status={t.status} />
                    {(!isViewingTeammate || isAdmin) && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-success py-0 px-2"
                        onClick={() => handleCompleteTask(t._id)}
                        title="Mark Completed"
                      >
                        Done
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {!data?.pendingTasks?.length && (
                <div className="small text-muted py-2">No pending tasks right now.</div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0"><CheckCircle2 size={16} className="me-2 text-success" />What {isViewingTeammate ? member?.name : "I've"} Done So Far</h6>
              <span className="badge bg-success-subtle text-success">{data?.completedTasks?.length || 0} completed</span>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.completedTasks || []).map((t) => (
                <div key={t._id} className="p-2 px-3 rounded-3 border d-flex justify-content-between align-items-center gap-2">
                  <div className="min-w-0">
                    <div className="small fw-semibold text-truncate">{t.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                      Completed {t.updatedAt ? new Date(t.updatedAt).toLocaleDateString() : ''}
                    </div>
                  </div>
                  <StatusBadge status="Completed" />
                </div>
              ))}
              {!data?.completedTasks?.length && (
                <div className="small text-muted py-2">No completed tasks recorded yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* My Projects & Admin Team Directory */}
      <div className="row g-3">
        <div className={isAdmin ? 'col-lg-6' : 'col-12'}>
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Assigned &amp; Personal Projects</h6>
              {!isViewingTeammate && <Link to="/repository" className="small text-decoration-none">Open Repository</Link>}
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.myProjects || []).map((p) => (
                <div key={p._id} className="p-2 px-3 rounded-3 border">
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                    <div className="small fw-bold text-truncate">{p.name}</div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <div className="progress flex-grow-1" style={{ height: 5 }}>
                      <div className="progress-bar" style={{ width: `${p.progress ?? 0}%`, background: 'linear-gradient(90deg, #2563eb, #7c3aed)' }} />
                    </div>
                    <span className="text-muted" style={{ fontSize: '0.7rem' }}>{p.progress ?? 0}%</span>
                  </div>
                </div>
              ))}
              {!data?.myProjects?.length && (
                <div className="small text-muted">No projects assigned yet.</div>
              )}
            </div>
          </div>
        </div>

        {isAdmin && (
          <div className="col-lg-6">
            <div className="gp-card p-3 p-md-4 h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0"><Users size={16} className="me-2 text-primary" />Admin Team Members (Click to View)</h6>
                <span className="small text-muted">{(data?.teamMembers || []).filter((t) => t.role === 'ADMIN').length} members</span>
              </div>
              <div className="row g-2">
                {(data?.teamMembers || [])
                  .filter((tm) => tm.role === 'ADMIN')
                  .map((tm) => {
                    const initials = (tm.name || 'TM').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
                    const isSelected = String(tm._id) === String(member?._id);
                    return (
                      <div key={tm._id} className="col-sm-6">
                        <button
                          type="button"
                          onClick={() => navigate(String(tm._id) === String(user?.id) ? '/dashboard' : `/team/${tm._id}`)}
                          className={`w-100 text-start text-reset p-2 px-3 rounded-3 border bg-transparent d-flex align-items-center gap-2 gp-card-hover ${
                            isSelected ? 'border-primary bg-primary bg-opacity-10' : ''
                          }`}
                        >
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
                            style={{
                              width: 34,
                              height: 34,
                              fontSize: '0.74rem',
                              background: isSelected
                                ? 'linear-gradient(135deg, #2563eb, #7c3aed)'
                                : 'linear-gradient(135deg, #334155, #475569)',
                            }}
                          >
                            {initials}
                          </div>
                          <div className="min-w-0 flex-grow-1">
                            <div className="small fw-bold text-truncate">{tm.name}</div>
                            <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                              {tm.jobTitle || tm.role}
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="gp-card p-3 p-md-4 h-100">
            <h6 className="fw-bold mb-3">Monthly Work Summary</h6>
            <div style={{ height: 240 }}>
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
        <div className={isViewingTeammate ? 'col-12' : 'col-lg-6'}>
          <div className="gp-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">
                {isViewingTeammate
                  ? `${member?.name}'s Uploaded Files`
                  : isAdmin
                    ? 'My Uploaded Files'
                    : 'Shared & Project Documents'}
              </h6>
              {!isViewingTeammate && (
                <Link to={isAdmin ? '/repository' : '/shared-resources'} className="small text-decoration-none">
                  {isAdmin ? 'Open Repository' : 'Shared Resources'}
                </Link>
              )}
            </div>
            <div className="d-flex flex-column gap-2">
              {(data?.recentDocuments || []).map((d) => (
                <div key={d._id} className="p-2 px-3 rounded-3 border d-flex align-items-center justify-content-between gap-2">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <FileText size={16} className="text-primary flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="small fw-semibold text-truncate">{d.originalName}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        {d.section} {d.category ? `· ${d.category}` : ''} · {new Date(d.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="btn-group btn-group-sm flex-shrink-0">
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setPreviewFile(d)} title="Preview">
                      <Eye size={13} />
                    </button>
                    <a href={`/api/repository/files/${d._id}/download`} className="btn btn-outline-primary" title="Download">
                      <Download size={13} />
                    </a>
                  </div>
                </div>
              ))}
              {!data?.recentDocuments?.length && (
                <div className="small text-muted">
                  {isViewingTeammate ? `${member?.name} hasn't uploaded any files yet.` : 'You have not uploaded any files yet.'}
                </div>
              )}
            </div>
          </div>
        </div>

        {!isViewingTeammate && (
          <div className="col-lg-6">
            <div className="gp-card p-3 p-md-4 h-100">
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
        )}
      </div>

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
