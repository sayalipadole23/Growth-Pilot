import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Folder,
  FolderOpen,
  Plus,
  Search,
  Upload,
  FileText,
  Trash2,
  Edit3,
  Eye,
  Download,
  MessageSquarePlus,
  Calendar,
  User as UserIcon,
  ChevronRight,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { projectsAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import FilePreviewModal, { formatBytes } from '../components/FilePreviewModal';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const CATEGORIES = [
  'Social Media Campaign',
  'Video Production',
  'Brand Identity',
  'Web Development',
  'SEO & Content',
  'Client Deliverable',
  'General',
];

export default function ProjectsPage({ mode = 'my' }) {
  const { user, isAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get('project');

  const [year, setYear] = useState(new Date().getFullYear() || 2026);
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [projects, setProjects] = useState([]);
  const [monthCounts, setMonthCounts] = useState({});
  const [teamUsers, setTeamUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedProject, setSelectedProject] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

  // Forms
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Social Media Campaign',
    creationDate: new Date().toISOString().split('T')[0],
    assignedTo: '',
    status: 'Pending',
  });
  const [submitting, setSubmitting] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        scope: mode,
        year,
        ...(selectedMonth !== 'All' && { month: selectedMonth }),
        ...(statusFilter !== 'All' && { status: statusFilter }),
        ...(search.trim() && { search: search.trim() }),
      };
      const [projRes, treeRes] = await Promise.all([
        projectsAPI.list(params),
        projectsAPI.getFolderTree({ year, scope: mode }),
      ]);
      setProjects(projRes.data.projects || []);
      setMonthCounts(treeRes.data.monthCounts || {});
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, [mode, year, selectedMonth, statusFilter, search]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (isAdmin) {
      usersAPI
        .list()
        .then((res) => setTeamUsers(res.data.users || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const openProjectDetail = useCallback(async (projectId) => {
    setDetailLoading(true);
    try {
      const res = await projectsAPI.getById(projectId);
      setSelectedProject(res.data.project);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load project details');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialProjectId) {
      openProjectDetail(initialProjectId);
    }
  }, [initialProjectId, openProjectDetail]);

  const openCreateModal = () => {
    const defaultMonthIdx =
      selectedMonth !== 'All' ? MONTHS.indexOf(selectedMonth) : new Date().getMonth();
    const mm = String(defaultMonthIdx + 1).padStart(2, '0');
    setForm({
      name: '',
      description: '',
      category: 'Social Media Campaign',
      creationDate: `${year}-${mm}-01`,
      assignedTo: user?._id || '',
      status: 'Pending',
    });
    setCreateOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Project name is required');
    setSubmitting(true);
    try {
      const res = await projectsAPI.create(form);
      toast.success('Project folder created!');
      setCreateOpen(false);
      await fetchProjects();
      openProjectDetail(res.data.project._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = () => {
    if (!selectedProject) return;
    setForm({
      name: selectedProject.name,
      description: selectedProject.description || '',
      category: selectedProject.category || 'General',
      creationDate: selectedProject.creationDate
        ? new Date(selectedProject.creationDate).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
      assignedTo: selectedProject.assignedTo?._id || '',
      status: selectedProject.status,
    });
    setEditOpen(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedProject) return;
    setSubmitting(true);
    try {
      const res = await projectsAPI.update(selectedProject._id, form);
      setSelectedProject(res.data.project);
      toast.success('Project updated!');
      setEditOpen(false);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update project');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedProject) return;
    try {
      const res = await projectsAPI.update(selectedProject._id, { status: newStatus });
      setSelectedProject(res.data.project);
      toast.success(`Status changed to ${newStatus}`);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || !selectedProject) return;
    try {
      const res = await projectsAPI.addNote(selectedProject._id, { content: noteText.trim() });
      setSelectedProject(res.data.project);
      setNoteText('');
      toast.success('Note added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add note');
    }
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !selectedProject) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    setUploadingFiles(true);
    try {
      await projectsAPI.uploadFiles(selectedProject._id, fd);
      toast.success(`${files.length} file(s) uploaded to project`);
      openProjectDetail(selectedProject._id);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload files');
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (!selectedProject) return;
    try {
      await projectsAPI.deleteFile(selectedProject._id, fileId);
      toast.success('File deleted');
      openProjectDetail(selectedProject._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete file');
    }
  };

  const handleDeleteProject = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await projectsAPI.remove(deleteTarget._id);
      toast.success('Project deleted');
      if (selectedProject?._id === deleteTarget._id) {
        setSelectedProject(null);
      }
      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-1">
            <span>Projects</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{year}</span>
            {selectedMonth !== 'All' && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-indigo-600">{selectedMonth}</span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'all' ? 'All Projects' : 'My Projects'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Automatically organized by creation year and month folder structure.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 rounded-xl shadow-xs transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Project Folder
        </button>
      </div>

      {/* Layout Grid: Folder Tree + Project Grid / Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Year / Month Folder Tree */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-4 h-fit">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Folder Directory
            </span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2 py-1 outline-none"
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setSelectedMonth('All')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium mb-1 transition ${
              selectedMonth === 'All'
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-indigo-500" />
              All {year}
            </span>
            <span className="text-xs text-slate-400">
              {Object.values(monthCounts).reduce((a, b) => a + b, 0)}
            </span>
          </button>

          <div className="space-y-0.5 max-h-[460px] overflow-y-auto pr-1">
            {MONTHS.map((m) => {
              const count = monthCounts[m] || 0;
              const active = selectedMonth === m;
              return (
                <button
                  key={m}
                  onClick={() => setSelectedMonth(m)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {active ? (
                      <FolderOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                    ) : (
                      <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">{m}</span>
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      count > 0
                        ? 'bg-indigo-100 text-indigo-700 font-medium'
                        : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Filters, Project Cards, & Detail Panel */}
        <div className="lg:col-span-9 space-y-5">
          {/* Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project folders..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-400 focus:bg-white outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {/* Project Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              icon={Folder}
              title={`No project folders in ${selectedMonth === 'All' ? year : `${selectedMonth} ${year}`}`}
              description="Create a new project folder to upload deliverables, add project notes, and track completion."
              action={
                <button
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  <Plus className="w-4 h-4" />
                  Create Project Folder
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((p) => {
                const isSelected = selectedProject?._id === p._id;
                return (
                  <div
                    key={p._id}
                    onClick={() => openProjectDetail(p._id)}
                    className={`cursor-pointer bg-white rounded-2xl border p-5 transition-all hover:shadow-soft ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-100'
                        : 'border-slate-200/80 hover:border-indigo-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <Folder className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-slate-900 truncate">{p.name}</h3>
                          <p className="text-xs text-slate-500 truncate">{p.category}</p>
                        </div>
                      </div>
                      <StatusBadge value={p.status} />
                    </div>

                    <p className="text-sm text-slate-600 mt-3 line-clamp-2">
                      {p.description || 'No description provided.'}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                        {p.assignedTo?.name || 'Unassigned'}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {p.month} {p.year}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Selected Project Workspace Drawer / Card */}
          {selectedProject && (
            <div className="bg-white rounded-2xl border border-indigo-200 shadow-soft p-6 space-y-6 animate-fade-in">
              {detailLoading ? (
                <p className="text-sm text-slate-500">Loading project workspace...</p>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-xl font-bold text-slate-900">
                          {selectedProject.name}
                        </h2>
                        <StatusBadge value={selectedProject.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Path: Projects / {selectedProject.year} / {selectedProject.month} /{' '}
                        {selectedProject.name} • Assigned to{' '}
                        <span className="font-medium text-slate-700">
                          {selectedProject.assignedTo?.name || 'Unassigned'}
                        </span>
                      </p>
                      {selectedProject.description && (
                        <p className="text-sm text-slate-600 mt-2">
                          {selectedProject.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <select
                        value={selectedProject.status}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>

                      <button
                        onClick={openEditModal}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-200"
                        title="Edit Project"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      {(isAdmin || selectedProject.createdBy?._id === user?._id) && (
                        <button
                          onClick={() => setDeleteTarget(selectedProject)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200"
                          title="Delete Project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => setSelectedProject(null)}
                        className="p-2 text-slate-400 hover:text-slate-600 rounded-xl"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Files Upload & List */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Project Files ({selectedProject.files?.length || 0})
                      </h3>
                      <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingFiles ? 'Uploading...' : 'Upload Files'}
                        <input
                          type="file"
                          multiple
                          onChange={handleFileUpload}
                          disabled={uploadingFiles}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {!selectedProject.files?.length ? (
                      <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                        No files uploaded yet. Upload images, PDFs, videos, ZIPs, or documents.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {selectedProject.files.map((f) => (
                          <div
                            key={f._id}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-indigo-600 shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">
                                  {f.originalName}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {formatBytes(f.size)} • {f.uploadedBy?.name || 'Member'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => setPreviewFile(f)}
                                className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-white"
                                title="Preview"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <a
                                href={f.url}
                                download={f.originalName}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-white"
                                title="Download"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                              {(isAdmin || f.uploadedBy?._id === user?._id) && (
                                <button
                                  onClick={() => handleDeleteFile(f._id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white"
                                  title="Delete file"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Project Notes */}
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 mb-3">
                      Project Notes ({selectedProject.notes?.length || 0})
                    </h3>
                    <form onSubmit={handleAddNote} className="flex gap-2 mb-3">
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Add a project note or deliverable update..."
                        className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:border-indigo-400 outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                      >
                        <MessageSquarePlus className="w-4 h-4" />
                        Add
                      </button>
                    </form>
                    <div className="space-y-2 max-h-52 overflow-y-auto">
                      {selectedProject.notes?.map((note, idx) => (
                        <div
                          key={note._id || idx}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm"
                        >
                          <p className="text-slate-800 whitespace-pre-wrap">{note.content}</p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {note.author?.name || 'Team Member'} •{' '}
                            {new Date(note.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Project Modal */}
      {(createOpen || editOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editOpen ? 'Edit Project Folder' : 'Create New Project Folder'}
              </h3>
              <button
                onClick={() => {
                  setCreateOpen(false);
                  setEditOpen(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={editOpen ? handleUpdate : handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Q4 Product Launch Reels"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:border-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Scope, goals, deliverables..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Creation Date
                  </label>
                  <input
                    type="date"
                    value={form.creationDate}
                    onChange={(e) => setForm({ ...form, creationDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assigned User
                    </label>
                    <select
                      value={form.assignedTo}
                      onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                    >
                      <option value="">Select user</option>
                      {teamUsers.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    setEditOpen(false);
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editOpen ? 'Save Changes' : 'Create Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Project Folder"
        message={`Delete "${deleteTarget?.name}" and its files? This action cannot be undone.`}
        confirmText="Delete Project"
        loading={submitting}
        onConfirm={handleDeleteProject}
        onCancel={() => setDeleteTarget(null)}
      />

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
