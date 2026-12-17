import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Megaphone } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function NotificationsPage() {
  const { isAdmin } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications', { params: { unreadOnly } });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      toast.error('Failed to load notifications');
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    loadNotifications();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    toast.success('All notifications marked read');
    loadNotifications();
  };

  const sendAnnouncement = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/notifications/announce', { title: annTitle, message: annMessage });
      toast.success(data.message);
      setAnnTitle('');
      setAnnMessage('');
      loadNotifications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Announcement failed');
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Bell size={20} className="text-primary" />
            <h4 className="fw-bold mb-0">Notifications &amp; Activity Center</h4>
            {unreadCount > 0 && <span className="badge rounded-pill bg-danger">{unreadCount} unread</span>}
          </div>
          <p className="small text-muted mb-0 mt-1">Project assignments, file uploads, client updates, security alerts, and announcements.</p>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className={`btn btn-sm ${unreadOnly ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setUnreadOnly((u) => !u)}>
            {unreadOnly ? 'Showing Unread' : 'Filter Unread'}
          </button>
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={markAllRead}>
            <CheckCheck size={15} className="me-1" /> Mark All Read
          </button>
        </div>
      </div>

      {isAdmin && (
        <form className="gp-card p-3 p-md-4" onSubmit={sendAnnouncement}>
          <h6 className="fw-bold mb-2"><Megaphone size={16} className="me-2 text-primary" />Send Admin Announcement</h6>
          <div className="row g-2">
            <div className="col-md-4">
              <input className="form-control form-control-sm" placeholder="Announcement title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} required />
            </div>
            <div className="col-md-6">
              <input className="form-control form-control-sm" placeholder="Broadcast message to all active users..." value={annMessage} onChange={(e) => setAnnMessage(e.target.value)} required />
            </div>
            <div className="col-md-2">
              <button type="submit" className="btn btn-sm btn-gp-primary w-100">Broadcast</button>
            </div>
          </div>
        </form>
      )}

      <div className="gp-card p-3 p-md-4">
        <div className="d-flex flex-column gap-2">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-3 rounded-3 border d-flex justify-content-between align-items-center gap-3 ${!n.isRead ? 'border-primary bg-primary bg-opacity-10' : ''}`}
            >
              <div>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-secondary-subtle text-secondary">{n.type}</span>
                  <span className="fw-bold small">{n.title}</span>
                </div>
                <div className="small text-muted mt-1">{n.message}</div>
                <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
              {!n.isRead && (
                <button type="button" className="btn btn-sm btn-outline-primary text-nowrap" onClick={() => markRead(n._id)}>
                  Mark Read
                </button>
              )}
            </div>
          ))}
          {!notifications.length && <div className="text-center small text-muted py-4">No notifications found.</div>}
        </div>
      </div>
    </div>
  );
}
