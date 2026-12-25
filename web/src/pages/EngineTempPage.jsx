import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sendBrowserNotification } from '../services/notifications';

export default function EngineTempPage() {
  const { activeBike } = useAuth();
  const [temperature, setTemperature] = useState('');
  const [notes, setNotes] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [records, setRecords] = useState([]);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const fetchTemp = useCallback(async () => {
    if (!activeBike) return;
    try {
      const res = await api.get(`/temperature/bike/${activeBike.id}`);
      setRecords(res.data.records || []);
    } catch (err) {
      console.warn('Temp fetch error:', err.message);
    }
  }, [activeBike]);

  useEffect(() => {
    fetchTemp();
  }, [fetchTemp]);

  const handleSave = async (customTemp = null, isSample = false) => {
    setStatusMsg({ type: '', text: '' });
    if (!activeBike) {
      setStatusMsg({ type: 'error', text: 'Please select or add a bike first.' });
      return;
    }
    const val = customTemp !== null ? customTemp : Number(temperature);
    if (isNaN(val) || (customTemp === null && !temperature.trim())) {
      setStatusMsg({ type: 'error', text: 'Enter a valid engine temperature in °C.' });
      return;
    }

    try {
      const res = await api.post('/temperature', {
        bike_id: activeBike.id,
        temperature_c: val,
        is_sample_data: isSample,
        notes: isSample ? 'Demo Sample Mode entry' : notes.trim(),
      });
      const rec = res.data.record;
      if (rec.status === 'High Temperature Warning') {
        await sendBrowserNotification(
          'High Engine Temperature Alert',
          `${rec.temperature_c}°C exceeds threshold (${rec.threshold_c}°C).`
        );
      }
      setTemperature('');
      setNotes('');
      await fetchTemp();
      setStatusMsg({ type: 'success', text: `Recorded: ${rec.temperature_c}°C — ${rec.status}` });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to save temperature.' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Engine Temperature</h1>
      </div>

      {statusMsg.text && <div className={`alert-banner alert-${statusMsg.type}`}>{statusMsg.text}</div>}

      <div className="card">
        <h3 style={{ color: '#0A192F' }}>Manual Engine Temperature Entry</h3>
        <p style={{ fontSize: 13, color: '#475569', margin: '4px 0 14px' }}>
          Threshold: {activeBike?.max_engine_temp_c || 105}°C • Enter reading from external thermometer/IR gun
        </p>

        <div className="form-group">
          <label className="form-label">Engine Temperature (°C)</label>
          <input type="number" className="form-input" placeholder="88" value={temperature} onChange={(e) => setTemperature(e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Notes (Optional)</label>
          <input type="text" className="form-input" placeholder="Measured after 20 km city ride" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <button className="btn" onClick={() => handleSave(null, false)}>Save Temperature Reading</button>
      </div>

      <div className="card" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <strong style={{ color: '#0A192F' }}>Demo Sample-Data Mode</strong>
            <p style={{ fontSize: 13, color: '#475569' }}>
              For demonstration only. Sample values are clearly labelled and never shown as live sensor readings.
            </p>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
            <input type="checkbox" checked={demoMode} onChange={(e) => setDemoMode(e.target.checked)} />
            <span>Enable</span>
          </label>
        </div>

        {demoMode && (
          <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
            <button className="btn btn-success" onClick={() => handleSave(86, true)}>
              Sample Normal (86°C)
            </button>
            <button className="btn btn-danger" onClick={() => handleSave(114, true)}>
              Sample High (114°C)
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ color: '#0A192F', marginBottom: 10 }}>Temperature History</h3>
        {records.length === 0 ? (
          <p style={{ fontSize: 13, color: '#94A3B8' }}>No temperature readings yet.</p>
        ) : (
          records.map((r) => (
            <div key={r.id} className="history-row">
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                {r.temperature_c}°C —{' '}
                <span style={{ color: r.status === 'Normal' ? '#16A34A' : '#DC2626' }}>{r.status}</span>
                {r.is_sample_data ? ' [DEMO SAMPLE]' : ''}
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>
                Source: {r.measurement_source} • {new Date(r.recorded_at).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
