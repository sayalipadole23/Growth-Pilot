import React, { useState, useEffect } from 'react';
import {
  User,
  Lock,
  Clock,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Bookmark,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authAPI, dashboardAPI, aiAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [activities, setActivities] = useState([]);
  const [savedIdeas, setSavedIdeas] = useState([]);
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dashboardAPI
      .getActivities({ mine: true, limit: 20 })
      .then((r) => setActivities(r.data.activities || []))
      .catch(() => {});
    aiAPI
      .listIdeas()
      .then((r) => setSavedIdeas(r.data.ideas || []))
      .catch(() => {});
    authAPI
      .getIntegrationStatus()
      .then((r) => setStatus(r.data))
      .catch(() => {});
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authAPI.updateProfile(profile);
      updateUserState(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      return toast.error('New passwords do not match');
    }
    setSaving(true);
    try {
      await authAPI.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings &amp; Personal History</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your account profile, security credentials, saved AI ideas, and personal activity.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <User className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Profile Details</h2>
            <StatusBadge value={user?.role} className="ml-auto" />
          </div>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                value={profile.department}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-50"
            >
              Save Profile
            </button>
          </form>
        </div>

        {/* Password Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <Lock className="w-5 h-5 text-purple-600" />
            <h2 className="text-base font-bold text-slate-900">Change Password</h2>
          </div>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl disabled:opacity-50"
            >
              Update Password
            </button>
          </form>
        </div>
      </div>

      {/* Platform Integrations Status */}
      {status && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <Cpu className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Platform Integrations</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            {[
              { name: 'Cloud Storage (Cloudinary)', ok: status.cloudinaryConfigured, detail: status.storageMode },
              { name: 'OpenAI API (Text & Vision)', ok: status.openaiConfigured, detail: status.openaiConfigured ? 'Connected' : 'API key missing in .env' },
              { name: 'FFmpeg Video Frame Extractor', ok: status.ffmpegAvailable, detail: status.ffmpegAvailable ? 'Ready' : 'Not available' },
            ].map((item) => (
              <div key={item.name} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                {item.ok ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5 capitalize">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Personal Activity & Saved AI Ideas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Personal Activity History</h2>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No activity recorded yet.</p>
            ) : (
              activities.map((a) => (
                <div key={a._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
                  <p className="font-medium text-slate-800">{a.action}</p>
                  {a.details && <p className="text-xs text-slate-500 mt-0.5">{a.details}</p>}
                  <p className="text-[11px] text-slate-400 mt-1">
                    {new Date(a.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Bookmark className="w-5 h-5 text-purple-600" />
            <h2 className="text-base font-bold text-slate-900">Saved AI Ideas ({savedIdeas.length})</h2>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {savedIdeas.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No saved AI ideas yet.</p>
            ) : (
              savedIdeas.map((idea) => (
                <div key={idea._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-sm font-semibold text-slate-900">{idea.title}</p>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-3">{idea.content}</p>
                  <p className="text-[11px] text-indigo-600 mt-1.5">
                    {idea.project?.name ? `Project: ${idea.project.name}` : ''}
                    {idea.client?.companyName ? ` • Client: ${idea.client.companyName}` : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
