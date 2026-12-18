import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  CloudUpload,
  Download,
  Edit3,
  Eye,
  FileText,
  Folder,
  FolderPlus,
  Home,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmModal from '../components/ConfirmModal';
import FilePreviewModal from '../components/FilePreviewModal';
import StatusBadge from '../components/StatusBadge';

const SECTIONS = ['My Projects', 'Admin Resources', 'Client Workspace', 'Monthly Workspace'];

export default function RepositoryPage() {
  const { isAdmin } = useAuth();
  const [section, setSection] = useState('My Projects');
  const [folderId, setFolderId] = useState(null);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);

  const [search, setSearch] = useState('');
  const [fileType, setFileType] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [dragging, setDragging] = useState(false);
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));

  // Modals
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);
  const [projectForm, setProjectForm] = useState({
    name: '',
    description: '',
    priority: 'Medium',
    deadline: '',
    workDate: new Date().toISOString().slice(0, 10),
    memberIds: [],
  });
  const [renameTarget, setRenameTarget] = useState(null); // { kind: 'folder'|'file', item }
  const [renameText, setRenameText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'folder'|'file', item }
  const [previewFile, setPreviewFile] = useState(null);

  const loadBrowse = useCallback(async () => {
    try {
      const { data } = await api.get('/repository/browse', {
        params: { section, folderId: folderId || '', search, fileType, sortBy, sortOrder },
      });
      setFolders(data.folders || []);
      setFiles(data.files || []);
      setBreadcrumbs(data.breadcrumbs || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load repository');
    }
  }, [section, folderId, search, fileType, sortBy, sortOrder]);

  const loadMeta = useCallback(async () => {
    try {
      const [projRes, userRes] = await Promise.all([api.get('/projects'), api.get('/users/assignable')]);
      setProjects(projRes.data.projects || []);
      setAssignableUsers(userRes.data.users || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadBrowse();
  }, [loadBrowse]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const handleUploadFiles = async (fileList) => {
    if (!fileList?.length) return;
    const formData = new FormData();
    Array.from(fileList).forEach((f) => formData.append('files', f));
    formData.append('section', section);
    if (folderId) formData.append('folderId', folderId);
    formData.append('workDate', workDate);

    try {
      await api.post('/repository/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Uploaded ${fileList.length} file(s)`);
      loadBrowse();
    } catch (err) {
      toast.error(err.response?.data?.message || 'File upload failed');
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    try {
      await api.post('/repository/folders', {
        name: newFolderName,
        section,
        parentId: folderId,
      });
      toast.success('Folder created');
      setShowNewFolder(false);
      setNewFolderName('');
      loadBrowse();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create folder');
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', projectForm);
      toast.success('Project created with Source Code, Documentation, Screenshots & Reports folders');
      setShowNewProject(false);
      setProjectForm({ name: '', description: '', priority: 'Medium', deadline: '', workDate: new Date().toISOString().slice(0, 10), memberIds: [] });
      setSection('My Projects');
      setFolderId(null);
      loadBrowse();
      loadMeta();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    }
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameTarget) return;
    try {
      const endpoint =
        renameTarget.kind === 'folder'
          ? `/repository/folders/${renameTarget.item._id}`
          : `/repository/files/${renameTarget.item._id}`;
      await api.patch(endpoint, { name: renameText });
      toast.success('Renamed successfully');
      setRenameTarget(null);
      loadBrowse();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rename failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const endpoint =
        deleteTarget.kind === 'folder'
          ? `/repository/folders/${deleteTarget.item._id}`
          : `/repository/files/${deleteTarget.item._id}`;
      await api.delete(endpoint);
      toast.success('Deleted');
      setDeleteTarget(null);
      loadBrowse();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const updateProjectProgress = async (proj, nextStatus) => {
    try {
      await api.patch(`/projects/${proj._id}`, {
        status: nextStatus,
        progress: nextStatus === 'Completed' ? 100 : nextStatus === 'In Progress' ? 60 : 20,
      });
      toast.success('Project status updated');
      loadMeta();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update project');
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="fw-bold mb-1">GROWTHPILOT Project Repository</h4>
          <p className="small text-muted mb-0">
            Centralized Google Drive-style workspace across My Projects, Admin Resources, Client Workspace &amp; Monthly Workspace.
          </p>
        </div>
        {isAdmin && (
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setShowNewFolder(true)}>
              <FolderPlus size={15} className="me-1" /> New Folder
            </button>
            <button type="button" className="btn btn-sm btn-gp-primary" onClick={() => setShowNewProject(true)}>
              <Plus size={15} className="me-1" /> New Project
            </button>
          </div>
        )}
      </div>

      <div className="row g-3">
        {/* Drive Sidebar */}
        <div className="col-lg-3">
          <div className="gp-card p-3 h-100 d-flex flex-column gap-3">
            <div>
              <div className="small fw-bold text-uppercase text-muted mb-2">Workspace Roots</div>
              {SECTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`gp-tree-btn ${section === s ? 'active' : ''}`}
                  onClick={() => {
                    setSection(s);
                    setFolderId(null);
                  }}
                >
                  <Folder size={16} />
                  <span>{s}</span>
                </button>
              ))}
            </div>

            <div className="border-top pt-3">
              <div className="small fw-bold text-uppercase text-muted mb-2">Active Projects ({projects.length})</div>
              <div className="d-flex flex-column gap-2" style={{ maxHeight: 320, overflowY: 'auto' }}>
                {projects.map((p) => (
                  <div key={p._id} className="p-2 rounded border">
                    <div className="d-flex justify-content-between align-items-center gap-1">
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-start fw-semibold text-decoration-none text-truncate"
                        onClick={() => {
                          setSection('My Projects');
                          setFolderId(p.rootFolder || null);
                        }}
                      >
                        {p.name}
                      </button>
                      <StatusBadge status={p.status} />
                    </div>
                    {isAdmin && (
                      <select
                        className="form-select form-select-sm mt-2"
                        value={p.status}
                        onChange={(e) => updateProjectProgress(p, e.target.value)}
                      >
                        {['Pending', 'In Progress', 'Under Review', 'Completed'].map((st) => (
                          <option key={st}>{st}</option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Main Drive Canvas */}
        <div className="col-lg-9">
          <div className="gp-card p-3 p-md-4">
            {/* Breadcrumb & Search Controls */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="d-flex align-items-center flex-wrap gap-1 small">
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                  onClick={() => setFolderId(null)}
                >
                  <Home size={14} className="me-1" /> {section}
                </button>
                {breadcrumbs.map((b) => (
                  <React.Fragment key={b._id}>
                    <ChevronRight size={14} className="text-muted" />
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                      onClick={() => setFolderId(b._id)}
                    >
                      {b.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              <div className="d-flex flex-wrap gap-2">
                <div className="input-group input-group-sm" style={{ width: 190 }}>
                  <span className="input-group-text"><Search size={14} /></span>
                  <input
                    className="form-control"
                    placeholder="Search files..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select className="form-select form-select-sm w-auto" value={fileType} onChange={(e) => setFileType(e.target.value)}>
                  <option value="">All Types</option>
                  {['pdf', 'docx', 'xlsx', 'png', 'jpg', 'mp4', 'zip'].map((t) => (
                    <option key={t} value={t}>{t.toUpperCase()}</option>
                  ))}
                </select>
                <select
                  className="form-select form-select-sm w-auto"
                  value={`${sortBy}:${sortOrder}`}
                  onChange={(e) => {
                    const [by, ord] = e.target.value.split(':');
                    setSortBy(by);
                    setSortOrder(ord);
                  }}
                >
                  <option value="createdAt:desc">Newest First</option>
                  <option value="createdAt:asc">Oldest First</option>
                  <option value="name:asc">Name (A-Z)</option>
                  <option value="type:asc">File Type</option>
                </select>
              </div>
            </div>

            {/* Drag and Drop Upload (Admin Only) */}
            {isAdmin && (
              <div
                className={`gp-dropzone p-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 ${dragging ? 'dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleUploadFiles(e.dataTransfer.files);
                }}
              >
                <div className="d-flex align-items-center gap-3">
                  <CloudUpload size={28} className="text-primary flex-shrink-0" />
                  <div>
                    <div className="small fw-bold">Drag &amp; drop files here to upload into {breadcrumbs.at(-1)?.name || section}</div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                      Supports multi-file upload (PDF, DOCX, XLSX, Images, Videos, ZIP, Source Code)
                    </div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <input
                    type="date"
                    className="form-control form-control-sm w-auto"
                    value={workDate}
                    onChange={(e) => setWorkDate(e.target.value)}
                    title="Custom Work Date for Monthly Workspace filing"
                  />
                  <label className="btn btn-sm btn-gp-primary mb-0">
                    Browse Files
                    <input type="file" multiple hidden onChange={(e) => handleUploadFiles(e.target.files)} />
                  </label>
                </div>
              </div>
            )}

            {/* Subfolders Grid */}
            {folders.length > 0 && (
              <div className="mb-4">
                <div className="small fw-bold text-muted text-uppercase mb-2">Folders</div>
                <div className="row g-2">
                  {folders.map((f) => (
                    <div key={f._id} className="col-sm-6 col-md-4 col-xl-3">
                      <div className="p-2 px-3 rounded-3 border d-flex align-items-center justify-content-between gp-card-hover">
                        <button
                          type="button"
                          className="btn btn-link p-0 text-decoration-none text-start d-flex align-items-center gap-2 text-truncate flex-grow-1"
                          onClick={() => setFolderId(f._id)}
                        >
                          <Folder size={18} className="text-primary flex-shrink-0" />
                          <span className="small fw-semibold text-truncate">{f.name}</span>
                        </button>
                        {isAdmin && !f.isSystem && (
                          <div className="d-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0 text-muted"
                              onClick={() => {
                                setRenameTarget({ kind: 'folder', item: f });
                                setRenameText(f.name);
                              }}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0 text-danger"
                              onClick={() => setDeleteTarget({ kind: 'folder', item: f })}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Files Table */}
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>File Name</th>
                    <th>Type</th>
                    <th>Uploaded By</th>
                    <th>Upload Date</th>
                    <th>Size</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((f) => (
                    <tr key={f._id}>
                      <td className="small fw-semibold">
                        <FileText size={15} className="me-2 text-primary" />
                        {f.originalName}
                      </td>
                      <td><span className="badge bg-secondary-subtle text-secondary text-uppercase">{f.extension || 'file'}</span></td>
                      <td className="small">{f.uploadedBy?.name || 'User'}</td>
                      <td className="small text-muted">{new Date(f.createdAt).toLocaleDateString()}</td>
                      <td className="small text-muted">{(f.size / 1024).toFixed(1)} KB</td>
                      <td className="text-end">
                        <div className="btn-group btn-group-sm">
                          <button type="button" className="btn btn-outline-secondary" onClick={() => setPreviewFile(f)} title="Preview">
                            <Eye size={14} />
                          </button>
                          <a href={`/api/repository/files/${f._id}/download`} className="btn btn-outline-primary" title="Download">
                            <Download size={14} />
                          </a>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => {
                                  setRenameTarget({ kind: 'file', item: f });
                                  setRenameText(f.originalName);
                                }}
                                title="Rename"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => setDeleteTarget({ kind: 'file', item: f })}
                                title="Delete"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!files.length && (
                    <tr>
                      <td colSpan={6} className="text-center small text-muted py-4">
                        No files in this directory yet.{isAdmin ? ' Drop files above or select another folder.' : ''}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Create Folder Modal */}
      {showNewFolder && (
        <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.58)', zIndex: 1090 }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4 p-2" onSubmit={handleCreateFolder}>
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold">Create Subfolder in {breadcrumbs.at(-1)?.name || section}</h6>
                <button type="button" className="btn-close" onClick={() => setShowNewFolder(false)} />
              </div>
              <div className="modal-body">
                <input
                  className="form-control"
                  placeholder="Folder name"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  required
                />
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowNewFolder(false)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-gp-primary">Create Folder</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {showNewProject && (
        <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.58)', zIndex: 1090 }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4 p-2" onSubmit={handleCreateProject}>
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold">Create New Project</h6>
                <button type="button" className="btn-close" onClick={() => setShowNewProject(false)} />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold">Project Name</label>
                  <input className="form-control" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} required />
                </div>
                <div>
                  <label className="form-label small fw-semibold">Description</label>
                  <textarea className="form-control" rows={2} value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-semibold">Work Date</label>
                    <input type="date" className="form-control" value={projectForm.workDate} onChange={(e) => setProjectForm({ ...projectForm, workDate: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-semibold">Deadline</label>
                    <input type="date" className="form-control" value={projectForm.deadline} onChange={(e) => setProjectForm({ ...projectForm, deadline: e.target.value })} />
                  </div>
                </div>
                {isAdmin && assignableUsers.length > 0 && (
                  <div>
                    <label className="form-label small fw-semibold">Assign Team Members</label>
                    <div className="border rounded p-2 d-flex flex-wrap gap-2" style={{ maxHeight: 110, overflowY: 'auto' }}>
                      {assignableUsers.map((u) => (
                        <label key={u._id} className="form-check form-check-inline small mb-0">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={projectForm.memberIds.includes(u._id)}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...projectForm.memberIds, u._id]
                                : projectForm.memberIds.filter((id) => id !== u._id);
                              setProjectForm({ ...projectForm, memberIds: next });
                            }}
                          />
                          <span className="form-check-label">{u.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowNewProject(false)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-gp-primary">Create Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.58)', zIndex: 1090 }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4 p-2" onSubmit={handleRenameSubmit}>
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold">Rename {renameTarget.kind}</h6>
                <button type="button" className="btn-close" onClick={() => setRenameTarget(null)} />
              </div>
              <div className="modal-body">
                <input className="form-control" value={renameText} onChange={(e) => setRenameText(e.target.value)} required />
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setRenameTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-gp-primary">Save Name</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Confirm Permanent Deletion"
        message={`Are you sure you want to delete "${deleteTarget?.item?.name || deleteTarget?.item?.originalName}"? This action is audited.`}
        confirmText="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
