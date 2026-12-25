import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function OilChangePage() {
  const { activeBike, loadBikes } = useAuth();
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [odometer, setOdometer] = useState('');
  const [oilGrade, setOilGrade] = useState('10W-40');
  const [notes, setNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const fetchOil = useCallback(async () => {
    if (!activeBike) return;
    try {
      const res = await api.get(`/oil/bike/${activeBike.id}`);
      setSummary(res.data.summary);
      setRecords(res.data.records || []);
      setOdometer(String(res.data.summary.currentOdometer));
    } catch (err) {
      console.warn('Oil fetch error:', err.message);
    }
  }, [activeBike]);

  useEffect(() => {
    fetchOil();
  }, [fetchOil]);

  const handleLogOilChange = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });
    if (!activeBike) {
      setStatusMsg({ type: 'error', text: 'Please select or add a bike first.' });
      return;
    }
    if (!odometer || isNaN(Number(odometer))) {
      setStatusMsg({ type: 'error', text: 'Enter a valid odometer reading.' });
      return;
    }
    try {
      await api.post('/oil', {
        bike_id: activeBike.id,
        odometer_reading: Number(odometer),
        oil_grade: oilGrade.trim(),
        notes: notes.trim(),
      });
      await loadBikes();
      await fetchOil();
      setNotes('');
      setStatusMsg({ type: 'success', text: 'Oil change recorded and interval reset!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to record oil change.' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Oil Change Management</h1>
      </div>

      {statusMsg.text && <div className={`alert-banner alert-${statusMsg.type}`}>{statusMsg.text}</div>}

      {summary && (
        <div className="card">
          <h3 style={{ color: '#0A192F', marginBottom: 10 }}>Oil Change Status</h3>
          <p style={{ fontSize: 14, color: '#475569' }}>Last Oil Change: {summary.lastOilChangeOdometer} km</p>
          <p style={{ fontSize: 14, color: '#475569' }}>Current Odometer: {summary.currentOdometer} km</p>
          <p style={{ fontSize: 14, color: '#475569' }}>Interval: {summary.intervalKm} km</p>
          <p style={{ fontSize: 16, fontWeight: 800, color: '#1D4ED8', marginTop: 8 }}>
            Remaining: {summary.remainingKm} km
          </p>
        </div>
      )}

      <div className="card">
        <h3 style={{ color: '#0A192F', marginBottom: 14 }}>Log New Oil Change</h3>
        <form onSubmit={handleLogOilChange}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Odometer Reading (km)</label>
              <input type="number" className="form-input" value={odometer} onChange={(e) => setOdometer(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Oil Grade</label>
              <input type="text" className="form-input" value={oilGrade} onChange={(e) => setOilGrade(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes (Optional)</label>
            <input type="text" className="form-input" placeholder="Motul 7100 + filter" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <button type="submit" className="btn">Record Oil Change</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ color: '#0A192F', marginBottom: 10 }}>Oil Change History</h3>
        {records.length === 0 ? (
          <p style={{ fontSize: 13, color: '#94A3B8' }}>No oil change records yet.</p>
        ) : (
          records.map((r) => (
            <div key={r.id} className="history-row">
              <div style={{ fontWeight: 600, fontSize: 14 }}>
                {r.odometer_reading} km • {r.oil_grade || 'Standard'}
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>{new Date(r.changed_at).toLocaleDateString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
