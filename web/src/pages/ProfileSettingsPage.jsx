import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProfileSettingsPage() {
  const { user, bikes, activeBike, setActiveBike, logout } = useAuth();

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile &amp; Settings</h1>
      </div>

      <div className="card">
        <h3 style={{ color: '#0A192F', marginBottom: 10 }}>Rider Profile</h3>
        <p style={{ fontSize: 14, color: '#475569', marginBottom: 4 }}>Name: {user?.name}</p>
        <p style={{ fontSize: 14, color: '#475569', marginBottom: 4 }}>Email: {user?.email}</p>
        {user?.phone && <p style={{ fontSize: 14, color: '#475569' }}>Phone: {user.phone}</p>}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ color: '#0A192F' }}>My Motorcycles</h3>
          <Link to="/add-bike" style={{ color: '#1D4ED8', fontWeight: 700, fontSize: 14 }}>
            + Add Bike
          </Link>
        </div>

        {bikes.length === 0 ? (
          <p style={{ fontSize: 13, color: '#94A3B8' }}>No bikes added yet.</p>
        ) : (
          bikes.map((b) => {
            const isActive = activeBike?.id === b.id;
            return (
              <div
                key={b.id}
                onClick={() => setActiveBike(b)}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: `1px solid ${isActive ? '#1D4ED8' : '#E2E8F0'}`,
                  background: isActive ? '#EFF6FF' : '#fff',
                  marginTop: 8,
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0A192F' }}>{b.bike_name}</div>
                <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                  {b.brand} {b.model} • {Number(b.current_odometer).toFixed(1)} km
                </div>
              </div>
            );
          })
        )}
      </div>

      <button className="btn btn-danger" onClick={logout}>
        Sign Out
      </button>
    </div>
  );
}
