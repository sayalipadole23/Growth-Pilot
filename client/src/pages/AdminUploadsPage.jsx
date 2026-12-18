import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CloudUpload, Download, Eye, Lock, Search, Trash2, UserCog, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmModal from '../components/ConfirmModal';
import FilePreviewModal from '../components/FilePreviewModal';

const CATEGORIES = ['Documents', 'Images', 'Videos', 'Shared Resources', 'Project Resources'];

export default function AdminUploadsPage() {
  const { isAdmin } = useAuth();
  const [resources, setResources] = useState([]);
  const [users, setUsers] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Upload form
  const fileInputRef = useRef(null);
  const [uploadCategory, setUploadCategory] = useState('Documents');
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));
  const [isPublic, setIsPublic] = useState(true);
  const [assignedUsers, setAssignedUsers] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Modals
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [accessTarget, setAccessTarget] = useState(null);
  const [accessPublic, setAccessPublic] = useState(true);
  const [accessUsers, setAccessUsers] = useState([]);
  const [savingAccess, setSavingAccess] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 280);
    return () => clearTimeout(t);
  }, [search]);

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin-uploads', {
        params: { category: categoryFilter, month: monthFilter, search: debouncedSearch },
      });
      setResources(data.resources || []);
    } catch {
      toast.error('Failed to load admin resources');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, monthFilter, debouncedSearch]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  useEffect(() => {
    if (isAdmin) {
      api.get('/users/assignable').then((res) => setUsers(res.data.users || [])).catch(() => {});
    }
  }, [isAdmin]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFiles.length) return toast.error('Select one or more files first');
    const fd = new FormData();
    selectedFiles.forEach((f) => fd.append('files', f));
    fd.append('category', uploadCategory);
    fd.append('workDate', workDate);
    fd.append('isPublicToUsers', String(isPublic));
    fd.append('assignedUsers', JSON.stringify(isPublic ? [] : assignedUsers));

    setUploading(true);
    setUploadProgress(0);
    try {
      await api.post('/admin-uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      toast.success('Admin resources uploaded');
      setSelectedFiles([]);
      setAssignedUsers([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadResources();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const openAccessModal = (resItem) => {
    setAccessTarget(resItem);
    setAccessPublic(Boolean(resItem.isPublicToUsers));
    setAccessUsers((resItem.assignedUsers || []).map((u) => u._id || u));
  };

  const saveAccessPermissions = async (e) => {
    e.preventDefault();
    if (!accessTarget) return;
    setSavingAccess(true);
    try {
      await api.patch(`/admin-uploads/${accessTarget._id}/permissions`, {
        isPublicToUsers: accessPublic,
        assignedUsers: accessPublic ? [] : accessUsers,
      });
      toast.success('Access permissions updated');
      setAccessTarget(null);
      loadResources();
    } catch {
      toast.error('Failed to update permissions');
    } finally {
      setSavingAccess(false);
    }
  };

  const togglePublicAccess = async (resItem) => {
    try {
      await api.patch(`/admin-uploads/${resItem._id}/permissions`, {
        isPublicToUsers: !resItem.isPublicToUsers,
      });
      toast.success('Access permission updated');
      loadResources();
    } catch {
      toast.error('Failed to update permissions');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin-uploads/${deleteTarget._id}`);
      toast.success('Resource deleted');
      setDeleteTarget(null);
      loadResources();
    } catch {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="fw-bold mb-1">{isAdmin ? 'Admin Upload Management' : 'Shared Admin Resources'}</h4>
          <p className="small text-muted mb-0">
            {isAdmin
              ? 'Upload PDF, DOCX, XLSX, Images, Videos, ZIP & Project Resources, organize by month, and manage user access.'
              : 'Documents, images, videos, and project resources shared with you by administrators.'}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <div className="input-group input-group-sm" style={{ width: 200 }}>
            <span className="input-group-text"><Search size={14} /></span>
            <input className="form-control" placeholder="Search resources..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="form-select form-select-sm w-auto" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="form-select form-select-sm w-auto" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="">All Months</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>Month {i + 1}</option>
            ))}
          </select>
        </div>
      </div>

      {isAdmin && (
        <form className="gp-card p-3 p-md-4" onSubmit={handleUpload}>
          <h6 className="fw-bold mb-3"><CloudUpload size={17} className="me-2 text-primary" />Upload New Admin Resources</h6>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Category</label>
              <select className="form-select form-select-sm" value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Organize by Month (Work Date)</label>
              <input type="date" className="form-control form-control-sm" value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Select Multiple Files</label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="form-control form-control-sm"
                onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              />
            </div>
            {selectedFiles.length > 0 && (
              <div className="col-12 d-flex flex-wrap gap-2">
                {selectedFiles.map((f, idx) => (
                  <span key={`${f.name}-${idx}`} className="badge bg-light text-dark border d-inline-flex align-items-center gap-1 py-1 px-2">
                    <span className="text-truncate" style={{ maxWidth: 180 }}>{f.name}</span>
                    <span className="text-muted">({(f.size / 1024).toFixed(0)} KB)</span>
                    <button
                      type="button"
                      className="btn-close"
                      style={{ fontSize: '0.55rem' }}
                      aria-label="Remove file"
                      onClick={() => setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))}
                    />
                  </span>
                ))}
              </div>
            )}
            {uploading && (
              <div className="col-12">
                <div className="progress" style={{ height: 6 }}>
                  <div className="progress-bar progress-bar-striped progress-bar-animated" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}
            <div className="col-12 d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex flex-wrap align-items-center gap-3">
                <label className="form-check small mb-0">
                  <input type="checkbox" className="form-check-input" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
                  <span className="form-check-label fw-semibold">Visible to all workspace users</span>
                </label>
                {!isPublic && (
                  <div className="d-flex flex-wrap gap-2">
                    {users.map((u) => (
                      <label key={u._id} className="form-check form-check-inline small mb-0">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={assignedUsers.includes(u._id)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...assignedUsers, u._id]
                              : assignedUsers.filter((id) => id !== u._id);
                            setAssignedUsers(next);
                          }}
                        />
                        <span className="form-check-label">{u.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <button type="submit" className="btn btn-sm btn-gp-primary" disabled={uploading}>
                {uploading ? `Uploading (${uploadProgress}%)...` : `Upload & Assign (${selectedFiles.length})`}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="gp-card p-3 p-md-4">
        <h6 className="fw-bold mb-3">Resource Upload History</h6>
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Resource Name</th>
                <th>Category</th>
                <th>Month / Year</th>
                <th>Access Scope</th>
                <th>Uploaded By</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => (
                <tr key={r._id}>
                  <td className="small fw-semibold">{r.originalName}</td>
                  <td><span className="badge bg-primary-subtle text-primary">{r.category}</span></td>
                  <td className="small text-muted">{r.month}/{r.year}</td>
                  <td className="small">
                    {r.isPublicToUsers ? (
                      <span className="badge bg-success-subtle text-success"><Users size={12} className="me-1" />All Users</span>
                    ) : (
                      <span className="badge bg-warning-subtle text-warning"><Lock size={12} className="me-1" />{r.assignedUsers?.length || 0} Assigned</span>
                    )}
                  </td>
                  <td className="small">{r.uploadedBy?.name || 'Admin'}</td>
                  <td className="text-end">
                    <div className="btn-group btn-group-sm">
                      <button type="button" className="btn btn-outline-secondary" onClick={() => setPreviewFile(r)} title="Preview">
                        <Eye size={14} />
                      </button>
                      <a href={`/api/repository/files/${r._id}/download`} className="btn btn-outline-primary" title="Download"><Download size={14} /></a>
                      {isAdmin && (
                        <>
                          <button type="button" className="btn btn-outline-secondary" onClick={() => openAccessModal(r)} title="Manage user access">
                            <UserCog size={14} />
                          </button>
                          <button type="button" className="btn btn-outline-secondary" onClick={() => togglePublicAccess(r)}>
                            {r.isPublicToUsers ? 'Restrict' : 'Share All'}
                          </button>
                          <button type="button" className="btn btn-outline-danger" onClick={() => setDeleteTarget(r)} title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && !resources.length && (
                <tr><td colSpan={6} className="text-center small text-muted py-4">No resources match the selected filter.</td></tr>
              )}
              {loading && !resources.length && (
                <tr><td colSpan={6} className="text-center small text-muted py-4">Loading resources...</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {accessTarget && (
        <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.6)', zIndex: 1090 }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4 p-2" onSubmit={saveAccessPermissions}>
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold">Manage Resource Access</h6>
                <button type="button" className="btn-close" onClick={() => setAccessTarget(null)} />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div className="small text-muted text-truncate">{accessTarget.originalName}</div>
                <label className="form-check small mb-0">
                  <input type="checkbox" className="form-check-input" checked={accessPublic} onChange={(e) => setAccessPublic(e.target.checked)} />
                  <span className="form-check-label fw-semibold">Visible to all workspace users</span>
                </label>
                {!accessPublic && (
                  <div className="border rounded-3 p-2 d-flex flex-column gap-1" style={{ maxHeight: 220, overflowY: 'auto' }}>
                    {users.map((u) => (
                      <label key={u._id} className="form-check small mb-0">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={accessUsers.includes(u._id)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...accessUsers, u._id]
                              : accessUsers.filter((id) => id !== u._id);
                            setAccessUsers(next);
                          }}
                        />
                        <span className="form-check-label">{u.name} <span className="text-muted">({u.userCode})</span></span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setAccessTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-gp-primary" disabled={savingAccess}>
                  {savingAccess ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Admin Resource"
        message={`Delete "${deleteTarget?.originalName}" permanently?`}
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
