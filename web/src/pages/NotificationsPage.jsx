import React, { useState, useEffect, useCallback } from 'react';
import { Bell } from 'lucide-react';
import api from '../services/api';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);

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

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    fetchNotifications();
  };

  const severityColor = (sev) => {
    if (sev === 'critical') return '#DC2626';
    if (sev === 'warning') return '#EA580C';
    return '#1D4ED8';
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Maintenance Alerts</h1>
        <button className="btn btn-outline" onClick={markAllRead}>
          Mark All Read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="card">
          <p style={{ color: '#94A3B8', textAlign: 'center' }}>No notifications yet.</p>
        </div>
      ) : (
        notifications.map((n) => (
          <div
            key={n.id}
            className="card"
            style={!n.is_read ? { borderLeft: '4px solid #1D4ED8' } : undefined}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <Bell size={20} color={severityColor(n.severity)} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>{n.title}</div>
                <div style={{ fontSize: 13, color: '#475569', marginTop: 3 }}>{n.message}</div>
                <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 6 }}>
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
