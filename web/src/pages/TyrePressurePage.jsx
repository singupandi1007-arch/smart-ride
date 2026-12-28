import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sendBrowserNotification } from '../services/notifications';

export default function TyrePressurePage() {
  const { activeBike } = useAuth();
  const [frontPsi, setFrontPsi] = useState('');
  const [rearPsi, setRearPsi] = useState('');
  const [notes, setNotes] = useState('');
  const [records, setRecords] = useState([]);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const fetchTyre = useCallback(async () => {
    if (!activeBike) return;
    try {
      const res = await api.get(`/tyre/bike/${activeBike.id}`);
      setRecords(res.data.records || []);
    } catch (err) {
      console.warn('Tyre fetch error:', err.message);
    }
  }, [activeBike]);

  useEffect(() => {
    fetchTyre();
  }, [fetchTyre]);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });
    if (!activeBike) {
      setStatusMsg({ type: 'error', text: 'Please select or add a bike first.' });
      return;
    }
    if (!frontPsi || !rearPsi) {
      setStatusMsg({ type: 'error', text: 'Enter both front and rear tyre pressure (PSI).' });
      return;
    }
    try {
      const res = await api.post('/tyre', {
        bike_id: activeBike.id,
        front_psi: Number(frontPsi),
        rear_psi: Number(rearPsi),
        notes: notes.trim(),
      });
      const rec = res.data.record;
      const isAbnormal = rec.front_status !== 'Normal' || rec.rear_status !== 'Normal';

      // Vibrate and notify only when abnormal and backend confirmed a new/changed abnormal reading
      if (isAbnormal && res.data.notificationTriggered) {
        try {
          const isLow = rec.front_status === 'Low Pressure' || rec.rear_status === 'Low Pressure';
          const title = isLow
            ? `SmartMoto – Low Tyre Pressure: ${activeBike.bike_name}`
            : `SmartMoto – High Tyre Pressure: ${activeBike.bike_name}`;
          await sendBrowserNotification(
            title,
            `Front: ${rec.front_psi} PSI (${rec.front_status}), Rear: ${rec.rear_psi} PSI (${rec.rear_status})`,
            { vibrate: true, tag: `tyre-${activeBike.id}` }
          );
        } catch (notifErr) {
          console.warn('Browser notification warning:', notifErr.message);
        }
      }

      setFrontPsi('');
      setRearPsi('');
      setNotes('');
      await fetchTyre();
      setStatusMsg({
        type: isAbnormal ? 'info' : 'success',
        text: `Saved — Front: ${rec.front_status} | Rear: ${rec.rear_status}`,
      });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to save tyre pressure.' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tyre Pressure Monitoring</h1>
      </div>

      {statusMsg.text && <div className={`alert-banner alert-${statusMsg.type}`}>{statusMsg.text}</div>}

      <div className="card">
        <h3 style={{ color: '#0A192F' }}>Manual Tyre Pressure Entry</h3>
        <p style={{ fontSize: 13, color: '#475569', margin: '4px 0 14px' }}>
          Recommended: Front {activeBike?.recommended_front_psi ?? '--'} PSI • Rear {activeBike?.recommended_rear_psi ?? '--'} PSI
        </p>

        <form onSubmit={handleSave}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Front Tyre Pressure (PSI)</label>
              <input type="number" className="form-input" placeholder="29" value={frontPsi} onChange={(e) => setFrontPsi(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Rear Tyre Pressure (PSI)</label>
              <input type="number" className="form-input" placeholder="33" value={rearPsi} onChange={(e) => setRearPsi(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notes (Optional)</label>
            <input type="text" className="form-input" placeholder="Checked with digital gauge" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <button type="submit" className="btn">Save Tyre Pressure</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ color: '#0A192F', marginBottom: 10 }}>Pressure History</h3>
        {records.length === 0 ? (
          <p style={{ fontSize: 13, color: '#94A3B8' }}>No tyre pressure readings recorded yet.</p>
        ) : (
          records.map((r) => (
            <div key={r.id} className="history-row">
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                Front: {r.front_psi} PSI (
                <span style={{ color: r.front_status === 'Normal' ? '#16A34A' : '#EA580C' }}>{r.front_status}</span>
                ) • Rear: {r.rear_psi} PSI (
                <span style={{ color: r.rear_status === 'Normal' ? '#16A34A' : '#EA580C' }}>{r.rear_status}</span>)
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>{new Date(r.recorded_at).toLocaleString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
