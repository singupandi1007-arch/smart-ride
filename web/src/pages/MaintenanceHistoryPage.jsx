import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MaintenanceHistoryPage() {
  const { activeBike } = useAuth();
  const [rides, setRides] = useState([]);
  const [oilRecords, setOilRecords] = useState([]);

  useEffect(() => {
    if (!activeBike) return;
    Promise.all([
      api.get(`/rides/bike/${activeBike.id}`),
      api.get(`/oil/bike/${activeBike.id}`),
    ])
      .then(([rRes, oRes]) => {
        setRides(rRes.data.rides || []);
        setOilRecords(oRes.data.records || []);
      })
      .catch(() => {});
  }, [activeBike]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Maintenance &amp; Ride History</h1>
      </div>

      <div className="card">
        <h3 style={{ color: '#0A192F', marginBottom: 10 }}>GPS Ride History</h3>
        {rides.length === 0 ? (
          <p style={{ fontSize: 13, color: '#94A3B8' }}>No GPS rides recorded yet.</p>
        ) : (
          rides.map((r) => (
            <div key={r.id} className="history-row">
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                {Number(r.total_distance_km).toFixed(2)} km • {r.status}
              </div>
              <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                Valid pts: {r.valid_points_count} | Filtered drift: {r.filtered_points_count} •{' '}
                {new Date(r.started_at).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h3 style={{ color: '#0A192F', marginBottom: 10 }}>Oil Change History</h3>
        {oilRecords.length === 0 ? (
          <p style={{ fontSize: 13, color: '#94A3B8' }}>No oil changes recorded yet.</p>
        ) : (
          oilRecords.map((o) => (
            <div key={o.id} className="history-row">
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                {o.odometer_reading} km • {o.oil_grade || 'Engine Oil'}
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>{new Date(o.changed_at).toLocaleDateString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
