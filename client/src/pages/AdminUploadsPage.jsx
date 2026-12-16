import React, { useState, useEffect, useCallback } from 'react';
import {
  Folder,
  FolderPlus,
  UploadCloud,
  Search,
  Eye,
  Download,
  Share2,
  FolderInput,
  Trash2,
  Tag,
  FileText,
  X,
  Check,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminUploadsAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import FilePreviewModal, { formatBytes } from '../components/FilePreviewModal';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function AdminUploadsPage() {
  const { isAdmin } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear() || 2026);
  const [month, setMonth] = useState('All');
  const [selectedFolder, setSelectedFolder] = useState('All');
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');

  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [teamUsers, setTeamUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [uploadOpen, setUploadOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState(null);
  const [moveTarget, setMoveTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

  // Upload form
  const [uploadFilesList, setUploadFilesList] = useState([]);
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadTags, setUploadTags] = useState('');
  const [uploadFolderId, setUploadFolderId] = useState('');
  const [uploading, setUploading] = useState(false);

  // Create Folder form
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderMonth, setNewFolderMonth] = useState(MONTHS[new Date().getMonth()]);
  const [parentFolderId, setParentFolderId] = useState('');

  // Share & Move state
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [moveFolderId, setMoveFolderId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        year,
        ...(month !== 'All' && { month }),
        ...(selectedFolder !== 'All' && { folderId: selectedFolder }),
        ...(search.trim() && { search: search.trim() }),
        ...(tagFilter.trim() && { tag: tagFilter.trim() }),
      };
      const [filesRes, foldersRes] = await Promise.all([
        adminUploadsAPI.listFiles(params),
        isAdmin ? adminUploadsAPI.getFolders({ year }) : Promise.resolve({ data: { folders: [] } }),
      ]);
      setFiles(filesRes.data.files || []);
      setFolders(foldersRes.data.folders || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load uploads');
    } finally {
      setLoading(false);
    }
  }, [year, month, selectedFolder, search, tagFilter, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (isAdmin) {
      usersAPI
        .list()
        .then((res) => setTeamUsers((res.data.users || []).filter((u) => u.role !== 'admin')))
        .catch(() => {});
    }
  }, [isAdmin]);

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return toast.error('Folder name is required');
    try {
      await adminUploadsAPI.createFolder({
        name: newFolderName.trim(),
        year,
        month: newFolderMonth,
        parentId: parentFolderId || null,
      });
      toast.success('Custom folder created');
      setNewFolderName('');
      setParentFolderId('');
      setFolderOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create folder');
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFilesList.length) return toast.error('Please select at least one file');
    const fd = new FormData();
    uploadFilesList.forEach((f) => fd.append('files', f));
    if (uploadDesc.trim()) fd.append('description', uploadDesc.trim());
    if (uploadTags.trim()) fd.append('tags', uploadTags.trim());
    if (uploadFolderId) fd.append('folderId', uploadFolderId);

    setUploading(true);
    try {
      await adminUploadsAPI.uploadFiles(fd);
      toast.success(`${uploadFilesList.length} file(s) uploaded`);
      setUploadFilesList([]);
      setUploadDesc('');
      setUploadTags('');
      setUploadFolderId('');
      setUploadOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload files');
    } finally {
      setUploading(false);
    }
  };

  const openShareModal = (file) => {
    setShareTarget(file);
    setSelectedUserIds((file.sharedWith || []).map((u) => u._id || u));
  };

  const toggleUserShare = (uid) => {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSaveShare = async () => {
    if (!shareTarget) return;
    try {
      await adminUploadsAPI.shareFile(shareTarget._id, { userIds: selectedUserIds });
      toast.success('Sharing permissions updated');
      setShareTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to share file');
    }
  };

  const handleMoveFile = async (e) => {
    e.preventDefault();
    if (!moveTarget) return;
    try {
      await adminUploadsAPI.moveFile(moveTarget._id, { folderId: moveFolderId || null });
      toast.success('File moved successfully');
      setMoveTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to move file');
    }
  };

  const handleDeleteFile = async () => {
    if (!deleteTarget) return;
    try {
      await adminUploadsAPI.removeFile(deleteTarget._id);
      toast.success('File deleted');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete file');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isAdmin ? 'Admin Uploads' : 'Shared Admin Files'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? 'Centralized media library organized automatically by upload year, month, and custom folders.'
              : 'Files shared with you by the workspace administrator.'}
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setFolderOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition"
            >
              <FolderPlus className="w-4 h-4" />
              New Folder
            </button>
            <button
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 rounded-xl shadow-xs transition"
            >
              <UploadCloud className="w-4 h-4" />
              Upload Files
            </button>
          </div>
        )}
      </div>

      {!isAdmin && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-800">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            You can preview and download files explicitly shared with your account. Upload and folder management are restricted to Admins.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar: Month & Custom Folders */}
        {isAdmin && (
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-4 h-fit space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Admin Uploads / {year}
              </span>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="text-xs font-semibold text-indigo-700 bg-indigo-50 rounded-lg px-2 py-1 outline-none"
              >
                {[2025, 2026, 2027].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-0.5 max-h-64 overflow-y-auto pr-1">
              <button
                onClick={() => {
                  setMonth('All');
                  setSelectedFolder('All');
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm ${
                  month === 'All' && selectedFolder === 'All'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Folder className="w-4 h-4 text-indigo-500" />
                All Months
              </button>
              {MONTHS.map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMonth(m);
                    setSelectedFolder('All');
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm ${
                    month === m && selectedFolder === 'All'
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Folder className="w-4 h-4 text-amber-400" />
                  {m}
                </button>
              ))}
            </div>

            {folders.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Custom Folders
                </p>
                <div className="space-y-1 max-h-56 overflow-y-auto">
                  {folders.map((fld) => (
                    <button
                      key={fld._id}
                      onClick={() => setSelectedFolder(fld._id)}
                      className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs ${
                        selectedFolder === fld._id
                          ? 'bg-purple-50 text-purple-700 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Folder className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                        <span className="truncate">{fld.path || fld.name}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main File Explorer */}
        <div className={`${isAdmin ? 'lg:col-span-9' : 'lg:col-span-12'} space-y-4`}>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by file name or description..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-400"
              />
            </div>
            <div className="relative sm:w-52">
              <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                placeholder="Filter by tag..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : files.length === 0 ? (
            <EmptyState
              icon={UploadCloud}
              title={isAdmin ? 'No files in this view' : 'No shared files yet'}
              description={
                isAdmin
                  ? 'Upload documents, videos, or media assets and share them with team members.'
                  : 'Files shared with you by the Admin will appear here.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {files.map((file) => (
                <div
                  key={file._id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:shadow-soft transition flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {file.originalName}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatBytes(file.size)} • {file.month} {file.year}
                        {file.folder?.name ? ` • ${file.folder.name}` : ''}
                      </p>
                      {file.description && (
                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                          {file.description}
                        </p>
                      )}
                      {file.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {file.tags.map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-600 rounded-md"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      {isAdmin
                        ? `Shared with ${file.sharedWith?.length || 0} user(s)`
                        : `Shared by ${file.uploadedBy?.name || 'Admin'}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPreviewFile(file)}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
                        title="Preview"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <a
                        href={file.url}
                        download={file.originalName}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => openShareModal(file)}
                            className="p-1.5 text-slate-500 hover:text-purple-600 rounded-lg hover:bg-purple-50"
                            title="Share with users"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setMoveTarget(file);
                              setMoveFolderId(file.folder?._id || '');
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-blue-50"
                            title="Move to folder"
                          >
                            <FolderInput className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(file)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Upload Admin Assets</h3>
              <button onClick={() => setUploadOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Multiple Files *
                </label>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setUploadFilesList(Array.from(e.target.files || []))}
                  className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {uploadFilesList.length > 0 && (
                  <p className="text-xs text-indigo-600 mt-1">
                    {uploadFilesList.length} file(s) selected
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Custom Folder (optional)
                </label>
                <select
                  value={uploadFolderId}
                  onChange={(e) => setUploadFolderId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                >
                  <option value="">Auto-organize by current Month/Year</option>
                  {folders.map((fld) => (
                    <option key={fld._id} value={fld._id}>
                      {fld.month} / {fld.path || fld.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  placeholder="Asset usage notes or campaign details..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={uploadTags}
                  onChange={(e) => setUploadTags(e.target.value)}
                  placeholder="branding, guidelines, video, q4"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Folder Modal */}
      {folderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Create Custom Folder</h3>
              <button onClick={() => setFolderOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Folder Name *
                </label>
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Brand Kits"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Month ({year})
                </label>
                <select
                  value={newFolderMonth}
                  onChange={(e) => setNewFolderMonth(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                >
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent Subfolder (optional)
                </label>
                <select
                  value={parentFolderId}
                  onChange={(e) => setParentFolderId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                >
                  <option value="">None (Root of month)</option>
                  {folders.map((fld) => (
                    <option key={fld._id} value={fld._id}>
                      {fld.path || fld.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFolderOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share File Modal */}
      {shareTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">Share "{shareTarget.originalName}"</h3>
              <button onClick={() => setShareTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Select team members who can view and download this file.
            </p>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {teamUsers.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">No standard users found.</p>
              ) : (
                teamUsers.map((u) => {
                  const checked = selectedUserIds.includes(u._id);
                  return (
                    <button
                      type="button"
                      key={u._id}
                      onClick={() => toggleUserShare(u._id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition ${
                        checked
                          ? 'border-indigo-500 bg-indigo-50/60'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center ${
                          checked ? 'bg-indigo-600 text-white' : 'border border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setShareTarget(null)}
                className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveShare}
                className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
              >
                Save Permissions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move File Modal */}
      {moveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Move "{moveTarget.originalName}"</h3>
              <button onClick={() => setMoveTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleMoveFile} className="space-y-4">
              <select
                value={moveFolderId}
                onChange={(e) => setMoveFolderId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
              >
                <option value="">Month Root (No custom folder)</option>
                {folders.map((fld) => (
                  <option key={fld._id} value={fld._id}>
                    {fld.month} / {fld.path || fld.name}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMoveTarget(null)}
                  className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl"
                >
                  Move File
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Uploaded File"
        message={`Remove "${deleteTarget?.originalName}" from Admin Uploads?`}
        confirmText="Delete File"
        onConfirm={handleDeleteFile}
        onCancel={() => setDeleteTarget(null)}
      />

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
