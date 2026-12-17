import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Download, FileText, Globe, Mail, Phone, Plus, Search, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const CLIENT_STATUSES = ['New', 'Onboarding', 'Requirements Received', 'In Progress', 'Under Review', 'Completed'];

export default function ClientsPage() {
  const { isAdmin } = useAuth();
  const [clients, setClients] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeTab, setActiveTab] = useState('requirements');

  // Forms
  const [showOnboard, setShowOnboard] = useState(false);
  const [form, setForm] = useState({
    clientName: '',
    companyName: '',
    email: '',
    phoneNumber: '',
    website: '',
    projectName: '',
    projectDescription: '',
    projectCategory: 'Web Application',
    budget: '',
    expectedDeadline: '',
    requiredTechnologies: 'React, Node.js, MongoDB',
    status: 'Onboarding',
    assignedUsers: [],
  });
  const [reqTitle, setReqTitle] = useState('');
  const [reqPriority, setReqPriority] = useState('Medium');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSummary, setNoteSummary] = useState('');

  const loadClients = useCallback(async () => {
    try {
      const { data } = await api.get('/clients', { params: { search, status: statusFilter } });
      setClients(data.clients || []);
      if (!selectedId && data.clients?.length) {
        setSelectedId(data.clients[0]._id);
      }
    } catch {
      toast.error('Failed to load clients');
    }
  }, [search, statusFilter, selectedId]);

  const loadDetail = useCallback(async () => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    try {
      const { data } = await api.get(`/clients/${selectedId}`);
      setDetail(data);
    } catch {
      setDetail(null);
    }
  }, [selectedId]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    api.get('/users/assignable').then((res) => setAssignableUsers(res.data.users || [])).catch(() => {});
  }, []);

  const handleOnboard = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/clients', form);
      toast.success(`Client "${data.client.companyName}" onboarded`);
      setShowOnboard(false);
      setSelectedId(data.client._id);
      loadClients();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Onboarding failed');
    }
  };

  const updateClientStatus = async (status) => {
    if (!detail?.client) return;
    try {
      await api.patch(`/clients/${detail.client._id}`, { status });
      toast.success('Client status updated');
      loadClients();
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const addRequirement = async (e) => {
    e.preventDefault();
    if (!detail?.client || !reqTitle.trim()) return;
    try {
      await api.post(`/clients/${detail.client._id}/requirements`, { title: reqTitle, priority: reqPriority });
      setReqTitle('');
      toast.success('Requirement added');
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add requirement');
    }
  };

  const updateReqStatus = async (reqId, status) => {
    try {
      await api.patch(`/clients/${detail.client._id}/requirements/${reqId}`, { status });
      loadDetail();
    } catch {
      toast.error('Failed to update requirement');
    }
  };

  const addMeetingNote = async (e) => {
    e.preventDefault();
    if (!detail?.client) return;
    try {
      await api.post(`/clients/${detail.client._id}/notes`, { title: noteTitle, summary: noteSummary });
      setNoteTitle('');
      setNoteSummary('');
      toast.success('Meeting note saved');
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save note');
    }
  };

  const uploadClientFiles = async (fileList, subfolder = 'Reference Files') => {
    if (!detail?.client || !fileList?.length) return;
    const fd = new FormData();
    Array.from(fileList).forEach((f) => fd.append('files', f));
    fd.append('subfolder', subfolder);
    try {
      await api.post(`/clients/${detail.client._id}/files`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Uploaded to ${subfolder}`);
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    }
  };

  const c = detail?.client;

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="fw-bold mb-1">Client Onboarding &amp; Requirement Management</h4>
          <p className="small text-muted mb-0">Manage client profiles, requirements, reference documents, media, meeting notes, and progress.</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <div className="input-group input-group-sm" style={{ width: 210 }}>
            <span className="input-group-text"><Search size={14} /></span>
            <input className="form-control" placeholder="Search clients..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="form-select form-select-sm w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {CLIENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {isAdmin && (
            <button type="button" className="btn btn-sm btn-gp-primary" onClick={() => setShowOnboard(true)}>
              <Plus size={15} className="me-1" /> Onboard Client
            </button>
          )}
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-4">
          <div className="gp-card p-3 d-flex flex-column gap-2">
            <div className="small fw-bold text-muted text-uppercase">Clients ({clients.length})</div>
            {clients.map((item) => (
              <button
                key={item._id}
                type="button"
                className={`text-start p-3 rounded-3 border bg-transparent ${selectedId === item._id ? 'border-primary bg-primary bg-opacity-10' : ''}`}
                onClick={() => setSelectedId(item._id)}
              >
                <div className="d-flex justify-content-between align-items-center gap-2">
                  <span className="fw-bold small">{item.companyName}</span>
                  <StatusBadge status={item.status} />
                </div>
                <div className="small text-muted mt-1">{item.projectName}</div>
                <div className="font-mono text-muted" style={{ fontSize: '0.7rem' }}>
                  {item.clientCode} · {item.clientName}
                </div>
              </button>
            ))}
            {!clients.length && <div className="small text-muted py-3 text-center">No clients found.</div>}
          </div>
        </div>

        <div className="col-lg-8">
          {c ? (
            <div className="gp-card p-3 p-md-4">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3 pb-3 border-bottom">
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <Briefcase size={18} className="text-primary" />
                    <h5 className="fw-bold mb-0">{c.companyName} — {c.projectName}</h5>
                  </div>
                  <div className="small text-muted mt-1 d-flex flex-wrap gap-3">
                    <span><Mail size={13} className="me-1" />{c.email}</span>
                    {c.phoneNumber && <span><Phone size={13} className="me-1" />{c.phoneNumber}</span>}
                    {c.website && <span><Globe size={13} className="me-1" />{c.website}</span>}
                  </div>
                  <div className="small mt-2">
                    <span className="badge bg-primary-subtle text-primary me-2">{c.projectCategory}</span>
                    <span className="badge bg-success-subtle text-success me-2">Budget: ${Number(c.budget || 0).toLocaleString()}</span>
                    {c.expectedDeadline && (
                      <span className="badge bg-warning-subtle text-warning">
                        Deadline: {new Date(c.expectedDeadline).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="d-flex flex-column align-items-end gap-2">
                  <select className="form-select form-select-sm w-auto" value={c.status} onChange={(e) => updateClientStatus(e.target.value)}>
                    {CLIENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <div className="small text-muted">
                    Assigned: {c.assignedUsers?.map((u) => u.name).join(', ') || 'Unassigned'}
                  </div>
                </div>
              </div>

              <ul className="nav nav-pills gap-2 mb-3">
                {[
                  { id: 'requirements', label: `Requirements (${detail.requirements?.length || 0})` },
                  { id: 'files', label: `Reference Files & Media (${detail.files?.length || 0})` },
                  { id: 'notes', label: `Meeting Notes (${c.meetingNotes?.length || 0})` },
                  { id: 'history', label: 'Client History' },
                ].map((t) => (
                  <li key={t.id} className="nav-item">
                    <button type="button" className={`nav-link py-1 px-3 small ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
                      {t.label}
                    </button>
                  </li>
                ))}
              </ul>

              {activeTab === 'requirements' && (
                <div>
                  <form className="row g-2 mb-3" onSubmit={addRequirement}>
                    <div className="col-md-7">
                      <input className="form-control form-control-sm" placeholder="Add new client requirement..." value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} required />
                    </div>
                    <div className="col-md-3">
                      <select className="form-select form-select-sm" value={reqPriority} onChange={(e) => setReqPriority(e.target.value)}>
                        {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </div>
                    <div className="col-md-2">
                      <button type="submit" className="btn btn-sm btn-gp-primary w-100">Add</button>
                    </div>
                  </form>
                  <div className="d-flex flex-column gap-2">
                    {detail.requirements?.map((r) => (
                      <div key={r._id} className="p-2 px-3 rounded border d-flex justify-content-between align-items-center gap-2">
                        <div>
                          <div className="small fw-semibold">{r.title}</div>
                          <div className="text-muted" style={{ fontSize: '0.73rem' }}>Priority: {r.priority}</div>
                        </div>
                        <select className="form-select form-select-sm w-auto" value={r.status} onChange={(e) => updateReqStatus(r._id, e.target.value)}>
                          {['Pending', 'In Progress', 'Under Review', 'Approved', 'Completed'].map((st) => <option key={st}>{st}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'files' && (
                <div>
                  <div className="d-flex gap-2 mb-3">
                    <label className="btn btn-sm btn-gp-primary mb-0">
                      <Upload size={14} className="me-1" /> Upload Reference Docs / Images / Videos
                      <input type="file" multiple hidden onChange={(e) => uploadClientFiles(e.target.files, 'Reference Files')} />
                    </label>
                    <label className="btn btn-sm btn-outline-primary mb-0">
                      <Upload size={14} className="me-1" /> Upload Deliverable
                      <input type="file" multiple hidden onChange={(e) => uploadClientFiles(e.target.files, 'Deliverables')} />
                    </label>
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {detail.files?.map((f) => (
                      <div key={f._id} className="p-2 px-3 rounded border d-flex justify-content-between align-items-center">
                        <div className="small">
                          <FileText size={14} className="me-2 text-primary" />
                          <strong>{f.originalName}</strong> <span className="text-muted">({f.category})</span>
                        </div>
                        <a href={`/api/repository/files/${f._id}/download`} className="btn btn-sm btn-outline-primary">
                          <Download size={14} />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'notes' && (
                <div>
                  <form className="d-flex flex-column gap-2 mb-3" onSubmit={addMeetingNote}>
                    <input className="form-control form-control-sm" placeholder="Meeting note title" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} required />
                    <textarea className="form-control form-control-sm" rows={2} placeholder="Key discussion points & action items..." value={noteSummary} onChange={(e) => setNoteSummary(e.target.value)} required />
                    <button type="submit" className="btn btn-sm btn-gp-primary align-self-start">Save Meeting Note</button>
                  </form>
                  <div className="d-flex flex-column gap-2">
                    {c.meetingNotes?.map((n) => (
                      <div key={n._id} className="p-3 rounded border">
                        <div className="fw-bold small">{n.title}</div>
                        <div className="small mt-1">{n.summary}</div>
                        <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>{new Date(n.meetingDate).toLocaleDateString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'history' && (
                <div className="d-flex flex-column gap-2">
                  <div className="small mb-2">
                    <strong>Technologies:</strong> {c.requiredTechnologies?.join(', ') || 'None specified'}
                  </div>
                  {c.history?.map((h, i) => (
                    <div key={i} className="p-2 rounded border small d-flex justify-content-between">
                      <span>{h.action} <span className="text-muted">by {h.actorName}</span></span>
                      <span className="text-muted">{new Date(h.at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="gp-card p-5 text-center text-muted small">Select a client to view requirements, files, and meeting notes.</div>
          )}
        </div>
      </div>

      {/* Onboard Client Modal */}
      {showOnboard && (
        <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.6)', zIndex: 1090 }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <form className="modal-content rounded-4 p-2" onSubmit={handleOnboard}>
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold">Onboard New Client</h6>
                <button type="button" className="btn-close" onClick={() => setShowOnboard(false)} />
              </div>
              <div className="modal-body row g-2">
                <div className="col-md-6"><label className="form-label small fw-semibold">Client Name</label><input className="form-control form-control-sm" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} required /></div>
                <div className="col-md-6"><label className="form-label small fw-semibold">Company Name</label><input className="form-control form-control-sm" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required /></div>
                <div className="col-md-4"><label className="form-label small fw-semibold">Email</label><input type="email" className="form-control form-control-sm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
                <div className="col-md-4"><label className="form-label small fw-semibold">Phone Number</label><input className="form-control form-control-sm" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
                <div className="col-md-4"><label className="form-label small fw-semibold">Website</label><input className="form-control form-control-sm" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label small fw-semibold">Project Name</label><input className="form-control form-control-sm" value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} required /></div>
                <div className="col-md-3"><label className="form-label small fw-semibold">Category</label><input className="form-control form-control-sm" value={form.projectCategory} onChange={(e) => setForm({ ...form, projectCategory: e.target.value })} /></div>
                <div className="col-md-3"><label className="form-label small fw-semibold">Budget ($)</label><input type="number" className="form-control form-control-sm" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></div>
                <div className="col-md-4"><label className="form-label small fw-semibold">Expected Deadline</label><input type="date" className="form-control form-control-sm" value={form.expectedDeadline} onChange={(e) => setForm({ ...form, expectedDeadline: e.target.value })} /></div>
                <div className="col-md-8"><label className="form-label small fw-semibold">Required Technologies (comma-separated)</label><input className="form-control form-control-sm" value={form.requiredTechnologies} onChange={(e) => setForm({ ...form, requiredTechnologies: e.target.value })} /></div>
                <div className="col-12"><label className="form-label small fw-semibold">Project Description</label><textarea className="form-control form-control-sm" rows={2} value={form.projectDescription} onChange={(e) => setForm({ ...form, projectDescription: e.target.value })} /></div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Assign Team Members</label>
                  <div className="border rounded p-2 d-flex flex-wrap gap-2">
                    {assignableUsers.map((u) => (
                      <label key={u._id} className="form-check form-check-inline small mb-0">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={form.assignedUsers.includes(u._id)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...form.assignedUsers, u._id]
                              : form.assignedUsers.filter((id) => id !== u._id);
                            setForm({ ...form, assignedUsers: next });
                          }}
                        />
                        <span className="form-check-label">{u.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowOnboard(false)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-gp-primary">Onboard Client</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
