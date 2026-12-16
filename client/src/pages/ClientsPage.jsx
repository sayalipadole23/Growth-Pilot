import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Search,
  Folder,
  Upload,
  FileText,
  Eye,
  Download,
  Trash2,
  CheckCircle2,
  MessageSquare,
  Globe,
  Mail,
  Phone,
  DollarSign,
  Calendar,
  X,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { clientsAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import FilePreviewModal, { formatBytes } from '../components/FilePreviewModal';

const CLIENT_SUBFOLDERS = [
  'Client Details',
  'Requirements',
  'Reference Files',
  'Project Files',
  'Final Deliverables',
  'Feedback',
];

const INITIAL_FORM = {
  companyName: '',
  contactPerson: '',
  email: '',
  phone: '',
  website: '',
  businessCategory: '',
  projectType: '',
  initialRequirements: '',
  budget: '',
  deadline: '',
  referenceLinks: '',
  additionalNotes: '',
  assignedTo: '',
  status: 'New',
};

export default function ClientsPage() {
  const { isAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const initialClientId = searchParams.get('client');

  const [clients, setClients] = useState([]);
  const [teamUsers, setTeamUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [selectedClient, setSelectedClient] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [activeSubfolder, setActiveSubfolder] = useState('Reference Files');

  // Modals
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [refFiles, setRefFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

  // Detail forms
  const [reqForm, setReqForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    assignedTo: '',
  });
  const [noteForm, setNoteForm] = useState({ type: 'Meeting Note', content: '' });
  const [feedbackForm, setFeedbackForm] = useState({ comment: '', revisionRequired: false });
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clientsAPI.list({
        ...(search.trim() && { search: search.trim() }),
        ...(statusFilter !== 'All' && { status: statusFilter }),
      });
      setClients(res.data.clients || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load clients');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  useEffect(() => {
    if (isAdmin) {
      usersAPI
        .list()
        .then((res) => setTeamUsers(res.data.users || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const openClientDetail = useCallback(async (id) => {
    try {
      const res = await clientsAPI.getById(id);
      setSelectedClient(res.data.client);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load client workspace');
    }
  }, []);

  useEffect(() => {
    if (initialClientId) {
      openClientDetail(initialClientId);
    }
  }, [initialClientId, openClientDetail]);

  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyName.trim() || !form.contactPerson.trim() || !form.email.trim()) {
      return toast.error('Company name, contact person, and email are required.');
    }
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) fd.append(k, v);
    });
    refFiles.forEach((f) => fd.append('referenceDocuments', f));

    setSubmitting(true);
    try {
      const res = await clientsAPI.create(fd);
      toast.success('Client onboarded & client folder workspace created!');
      setOnboardOpen(false);
      setForm(INITIAL_FORM);
      setRefFiles([]);
      await fetchClients();
      openClientDetail(res.data.client._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to onboard client');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClientUpdate = async (patch) => {
    if (!selectedClient) return;
    try {
      const res = await clientsAPI.update(selectedClient._id, patch);
      setSelectedClient(res.data.client);
      toast.success('Client updated');
      fetchClients();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update client');
    }
  };

  const handleCreateRequirement = async (e) => {
    e.preventDefault();
    if (!reqForm.title.trim() || !selectedClient) return;
    try {
      await clientsAPI.createRequirement(selectedClient._id, reqForm);
      setReqForm({ title: '', description: '', priority: 'Medium', assignedTo: '' });
      toast.success('Requirement added');
      openClientDetail(selectedClient._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add requirement');
    }
  };

  const handleRequirementStatus = async (reqId, status) => {
    try {
      await clientsAPI.updateRequirement(reqId, { status });
      toast.success('Requirement updated');
      openClientDetail(selectedClient._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update requirement');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteForm.content.trim() || !selectedClient) return;
    try {
      const res = await clientsAPI.addNote(selectedClient._id, noteForm);
      setSelectedClient(res.data.client);
      setNoteForm({ ...noteForm, content: '' });
      toast.success('Communication note saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add note');
    }
  };

  const handleAddFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackForm.comment.trim() || !selectedClient) return;
    try {
      const res = await clientsAPI.addFeedback(selectedClient._id, feedbackForm);
      setSelectedClient(res.data.client);
      setFeedbackForm({ comment: '', revisionRequired: false });
      toast.success('Feedback recorded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add feedback');
    }
  };

  const handleSubfolderUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !selectedClient) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    fd.append('subfolderName', activeSubfolder);
    setUploadingFiles(true);
    try {
      await clientsAPI.uploadFiles(selectedClient._id, fd);
      toast.success(`Uploaded to ${activeSubfolder}`);
      openClientDetail(selectedClient._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload files');
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  const handleDeleteClient = async () => {
    if (!deleteTarget) return;
    try {
      await clientsAPI.remove(deleteTarget._id);
      toast.success('Client deleted');
      if (selectedClient?._id === deleteTarget._id) setSelectedClient(null);
      setDeleteTarget(null);
      fetchClients();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete client');
    }
  };

  const filteredSubfolderFiles = (selectedClient?.files || []).filter(
    (f) => (f.clientSubfolder || 'Reference Files') === activeSubfolder
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clients &amp; Onboarding</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Onboard clients with structured folders, requirement tracking, notes, and deliverables.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setOnboardOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 rounded-xl shadow-xs transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            Onboard New Client
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client company, contact, category..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-400"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none"
        >
          <option value="All">All Client Statuses</option>
          <option value="New">New</option>
          <option value="Onboarding">Onboarding</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      {/* Client Cards + Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${selectedClient ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-3`}>
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : clients.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No clients found"
              description={
                isAdmin
                  ? 'Onboard your first client to automatically generate their dedicated workspace folders.'
                  : 'Clients assigned to you will appear here.'
              }
            />
          ) : (
            <div className={`grid gap-4 ${selectedClient ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'}`}>
              {clients.map((c) => {
                const active = selectedClient?._id === c._id;
                return (
                  <div
                    key={c._id}
                    onClick={() => openClientDetail(c._id)}
                    className={`cursor-pointer bg-white rounded-2xl border p-5 transition-all hover:shadow-soft ${
                      active
                        ? 'border-indigo-500 ring-2 ring-indigo-100'
                        : 'border-slate-200/80 hover:border-indigo-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate">{c.companyName}</h3>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {c.contactPerson} • {c.businessCategory || c.projectType || 'Client'}
                        </p>
                      </div>
                      <StatusBadge value={c.status} />
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Progress</span>
                        <span className="font-semibold text-slate-700">{c.progress || 0}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                          style={{ width: `${c.progress || 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Assigned: {c.assignedTo?.name || 'Unassigned'}</span>
                      {c.deadline && (
                        <span>Due {new Date(c.deadline).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Client Workspace Detail */}
        {selectedClient && (
          <div className="lg:col-span-7 bg-white rounded-2xl border border-indigo-200 shadow-soft p-6 space-y-5 h-fit animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-bold text-slate-900">
                    {selectedClient.companyName}
                  </h2>
                  <StatusBadge value={selectedClient.status} />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Folder: Clients / {selectedClient.companyName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <>
                    <select
                      value={selectedClient.status}
                      onChange={(e) => handleClientUpdate({ status: e.target.value })}
                      className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 outline-none"
                    >
                      <option value="New">New</option>
                      <option value="Onboarding">Onboarding</option>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <button
                      onClick={() => setDeleteTarget(selectedClient)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200"
                      title="Delete Client"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => setSelectedClient(null)}
                  className="p-2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
              {[
                { id: 'overview', label: 'Details' },
                { id: 'folders', label: 'Client Folders' },
                { id: 'requirements', label: `Requirements (${selectedClient.requirements?.length || 0})` },
                { id: 'notes', label: 'Notes & History' },
                { id: 'feedback', label: 'Feedback & Revisions' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    activeTab === t.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab: Overview */}
            {activeTab === 'overview' && (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-indigo-600" />
                    <span className="truncate">{selectedClient.email}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-indigo-600" />
                    <span>{selectedClient.phone || 'N/A'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-indigo-600" />
                    {selectedClient.website ? (
                      <a
                        href={selectedClient.website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:underline truncate flex items-center gap-1"
                      >
                        {selectedClient.website}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span>No website</span>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 flex items-center gap-2.5">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span>Budget: {selectedClient.budget || 'TBD'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-amber-600" />
                    <span>
                      Deadline:{' '}
                      {selectedClient.deadline
                        ? new Date(selectedClient.deadline).toLocaleDateString()
                        : 'Not set'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50">
                    <span className="text-xs text-slate-500">Project Type: </span>
                    <span className="font-medium">{selectedClient.projectType || 'General'}</span>
                  </div>
                </div>

                {/* Progress Slider */}
                <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100">
                  <div className="flex items-center justify-between text-xs font-semibold text-indigo-900 mb-2">
                    <span>Project Progress</span>
                    <span>{selectedClient.progress || 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={selectedClient.progress || 0}
                    onChange={(e) => handleClientUpdate({ progress: Number(e.target.value) })}
                    className="w-full accent-indigo-600"
                  />
                </div>

                {selectedClient.additionalNotes && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                      Additional Notes
                    </p>
                    <p className="text-slate-700 whitespace-pre-wrap">
                      {selectedClient.additionalNotes}
                    </p>
                  </div>
                )}

                {selectedClient.referenceLinks?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1.5">
                      Reference Links
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedClient.referenceLinks.map((link, i) => (
                        <a
                          key={i}
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 text-indigo-700 hover:bg-indigo-50 flex items-center gap-1"
                        >
                          {link}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Client Folders */}
            {activeTab === 'folders' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CLIENT_SUBFOLDERS.map((sub) => (
                    <button
                      key={sub}
                      onClick={() => setActiveSubfolder(sub)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold text-left transition ${
                        activeSubfolder === sub
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="truncate">{sub}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Files in {selectedClient.companyName} / {activeSubfolder}
                  </p>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingFiles ? 'Uploading...' : 'Upload Here'}
                    <input
                      type="file"
                      multiple
                      onChange={handleSubfolderUpload}
                      disabled={uploadingFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                {filteredSubfolderFiles.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    No files inside {activeSubfolder}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredSubfolderFiles.map((f) => (
                      <div
                        key={f._id}
                        className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/60"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {f.originalName}
                            </p>
                            <p className="text-[11px] text-slate-400">{formatBytes(f.size)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPreviewFile(f)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={f.url}
                            download={f.originalName}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-slate-500 hover:text-indigo-600"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Requirements */}
            {activeTab === 'requirements' && (
              <div className="space-y-4">
                <form onSubmit={handleCreateRequirement} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={reqForm.title}
                      onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                      placeholder="New requirement title..."
                      className="sm:col-span-2 px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none"
                    />
                    <select
                      value={reqForm.priority}
                      onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value })}
                      className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none"
                    >
                      <option value="High">High Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="Low">Low Priority</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={reqForm.description}
                      onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })}
                      placeholder="Details or deliverables..."
                      className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                    >
                      Add
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {(selectedClient.requirements || []).map((req) => (
                    <div
                      key={req._id}
                      className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900">{req.title}</span>
                          <StatusBadge value={req.priority} />
                        </div>
                        {req.description && (
                          <p className="text-xs text-slate-600 mt-1">{req.description}</p>
                        )}
                      </div>
                      <select
                        value={req.status}
                        onChange={(e) => handleRequirementStatus(req._id, e.target.value)}
                        className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab: Notes & Communication History */}
            {activeTab === 'notes' && (
              <div className="space-y-4">
                <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={noteForm.type}
                    onChange={(e) => setNoteForm({ ...noteForm, type: e.target.value })}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  >
                    <option value="Meeting Note">Meeting Note</option>
                    <option value="Call Log">Call Log</option>
                    <option value="Email Update">Email Update</option>
                  </select>
                  <input
                    type="text"
                    value={noteForm.content}
                    onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                    placeholder="Record meeting summary or communication..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl"
                  >
                    Save
                  </button>
                </form>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {(selectedClient.communicationHistory || []).map((entry, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-indigo-700">{entry.type}</span>
                        <span>{new Date(entry.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-slate-800">{entry.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab: Feedback & Revisions */}
            {activeTab === 'feedback' && (
              <div className="space-y-4">
                <form onSubmit={handleAddFeedback} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <textarea
                    rows={2}
                    value={feedbackForm.comment}
                    onChange={(e) => setFeedbackForm({ ...feedbackForm, comment: e.target.value })}
                    placeholder="Add client feedback or revision request..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none"
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={feedbackForm.revisionRequired}
                        onChange={(e) =>
                          setFeedbackForm({ ...feedbackForm, revisionRequired: e.target.checked })
                        }
                        className="rounded text-indigo-600"
                      />
                      Mark as revision required
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl"
                    >
                      Submit Feedback
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {(selectedClient.feedbackHistory || []).map((fb, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                          {fb.revisionRequired ? 'Revision Requested' : 'Client Approval / Note'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(fb.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{fb.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Onboarding Modal */}
      {onboardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl p-6 my-8 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Client Onboarding Form</h3>
                <p className="text-xs text-slate-500">
                  Automatically creates 6 dedicated client subfolders upon registration.
                </p>
              </div>
              <button onClick={() => setOnboardOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOnboardSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client / Company Name *
                  </label>
                  <input
                    required
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Person *
                  </label>
                  <input
                    required
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Website
                  </label>
                  <input
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="https://"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Business Category
                  </label>
                  <input
                    value={form.businessCategory}
                    onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                    placeholder="e.g. E-Commerce, SaaS, Fitness"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Type
                  </label>
                  <input
                    value={form.projectType}
                    onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                    placeholder="e.g. Social Media Growth & Video"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Budget
                  </label>
                  <input
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    placeholder="$5,000"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Team Member
                  </label>
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  >
                    <option value="">Select team member</option>
                    {teamUsers.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client Requirements (one per line or summary)
                </label>
                <textarea
                  rows={2}
                  value={form.initialRequirements}
                  onChange={(e) => setForm({ ...form, initialRequirements: e.target.value })}
                  placeholder="12 Instagram Reels per month&#10;Brand style guide refresh"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reference Links (comma separated)
                </label>
                <input
                  value={form.referenceLinks}
                  onChange={(e) => setForm({ ...form, referenceLinks: e.target.value })}
                  placeholder="https://instagram.com/..., https://figma.com/..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Notes
                </label>
                <textarea
                  rows={2}
                  value={form.additionalNotes}
                  onChange={(e) => setForm({ ...form, additionalNotes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Upload Reference Documents
                </label>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setRefFiles(Array.from(e.target.files || []))}
                  className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOnboardOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-50"
                >
                  {submitting ? 'Onboarding...' : 'Onboard Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Client"
        message={`Delete client "${deleteTarget?.companyName}" and all associated requirements?`}
        confirmText="Delete Client"
        onConfirm={handleDeleteClient}
        onCancel={() => setDeleteTarget(null)}
      />

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
