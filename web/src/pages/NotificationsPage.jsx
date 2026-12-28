import React, { useState, useEffect, useCallback } from 'react';
import { Bell, Check, Trash2 } from 'lucide-react';
import api from '../services/api';

const CATEGORIES = ['all', 'oil', 'tyre', 'temperature'];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.warn('Notifications error:', err.message);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    fetchNotifications();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    fetchNotifications();
  };

  const deleteNotification = async (id) => {
    await api.delete(`/notifications/${id}`);
    fetchNotifications();
  };

  const clearAll = async () => {
    await api.delete('/notifications');
    fetchNotifications();
  };

  const severityColor = (sev) => {
    if (sev === 'critical') return '#DC2626';
    if (sev === 'warning') return '#EA580C';
    return '#1D4ED8';
  };

  const filtered =
    categoryFilter === 'all'
      ? notifications
      : notifications.filter((n) => (n.category || 'general') === categoryFilter);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={markAllRead}>
            <Check size={16} />
            <span>Mark All Read</span>
          </button>
          <button className="btn btn-danger" onClick={clearAll} disabled={notifications.length === 0}>
            <Trash2 size={16} />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`btn ${categoryFilter === cat ? '' : 'btn-outline'}`}
            style={{ textTransform: 'capitalize', padding: '7px 14px', fontSize: 13 }}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <p style={{ color: '#94A3B8', textAlign: 'center' }}>No notifications in this category.</p>
        </div>
      ) : (
        filtered.map((n) => (
          <div
            key={n.id}
            className="card"
            style={!n.is_read ? { borderLeft: '4px solid #1D4ED8', background: '#F8FAFF' } : undefined}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <Bell size={20} color={severityColor(n.severity)} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{n.title}</span>
                  <span
                    className="badge"
                    style={{
                      background: '#E2E8F0',
                      color: '#334155',
                      textTransform: 'uppercase',
                      fontSize: 10,
                    }}
                  >
                    {n.category || 'general'}
                  </span>
                  {!n.is_read && (
                    <span className="badge" style={{ background: '#1D4ED8', fontSize: 10 }}>
                      UNREAD
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{n.message}</div>
                <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 6 }}>
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                {!n.is_read && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                    onClick={() => markRead(n.id)}
                    title="Mark as read"
                  >
                    <Check size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '6px 10px', fontSize: 12, color: '#DC2626' }}
                  onClick={() => deleteNotification(n.id)}
                  title="Delete notification"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
