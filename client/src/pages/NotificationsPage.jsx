import React, { useState, useEffect } from 'react';
import { Bell, CheckCheck, Megaphone, Send, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { notificationsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';

export default function NotificationsPage() {
  const { isAdmin } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [announcement, setAnnouncement] = useState({ title: '', message: '' });
  const [sending, setSending] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationsAPI.list({ unreadOnly });
      setNotifications(res.data.notifications || []);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [unreadOnly]);

  const handleMarkRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      toast.error('Failed to mark notification read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to update notifications');
    }
  };

  const handleSendAnnouncement = async (e) => {
    e.preventDefault();
    if (!announcement.title.trim() || !announcement.message.trim()) return;
    setSending(true);
    try {
      await notificationsAPI.sendAnnouncement(announcement);
      toast.success('Announcement broadcast to workspace!');
      setAnnouncement({ title: '', message: '' });
      loadNotifications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send announcement');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Project assignments, client updates, shared files, deadlines, and announcements.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setUnreadOnly((u) => !u)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition ${
              unreadOnly
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {unreadOnly ? 'Showing Unread' : 'Show Unread Only'}
          </button>
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        </div>
      </div>

      {isAdmin && (
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-2xs">
          <div className="flex items-center gap-2 mb-3">
            <Megaphone className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Broadcast Admin Announcement</h2>
          </div>
          <form onSubmit={handleSendAnnouncement} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              required
              value={announcement.title}
              onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })}
              placeholder="Announcement title..."
              className="md:col-span-4 px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:border-indigo-400"
            />
            <input
              type="text"
              required
              value={announcement.message}
              onChange={(e) => setAnnouncement({ ...announcement, message: e.target.value })}
              placeholder="Write announcement message for all team members..."
              className="md:col-span-6 px-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:border-indigo-400"
            />
            <button
              type="submit"
              disabled={sending}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending...' : 'Broadcast'}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No notifications match your current filter."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`bg-white rounded-2xl border p-4 flex items-start justify-between gap-4 transition ${
                !n.isRead ? 'border-indigo-200 bg-indigo-50/20' : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    !n.isRead ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{n.title}</h3>
                    <span className="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-slate-100 text-slate-600">
                      {n.type}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {!n.isRead && (
                <button
                  onClick={() => handleMarkRead(n._id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
