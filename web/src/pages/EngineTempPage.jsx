import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sendBrowserNotification } from '../services/notifications';

const TEMP_COLOR_MAP = {
  'Very Low Temperature': '#2563EB',
  Normal: '#16A34A',
  'High Temperature Warning': '#EA580C',
  'Critical Temperature': '#DC2626',
};

export default function EngineTempPage() {
  const { activeBike } = useAuth();
  const [temperature, setTemperature] = useState('');
  const [notes, setNotes] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [records, setRecords] = useState([]);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const minTemp = Number(activeBike?.min_engine_temp_c ?? 80);
  const maxTemp = Number(activeBike?.max_engine_temp_c ?? 105);
  const criticalTemp = Number(activeBike?.critical_engine_temp_c ?? 120);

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

      if (res.data.notificationTriggered) {
        try {
          if (rec.status === 'Very Low Temperature') {
            await sendBrowserNotification(
              'SmartMoto – Very Low Engine Temperature',
              `Engine temperature is below ${minTemp}°C. Current reading: ${rec.temperature_c}°C.`,
              { vibrate: true, tag: `temp-low-${activeBike.id}` }
            );
          } else if (rec.status === 'High Temperature Warning' || rec.status === 'Critical Temperature') {
            await sendBrowserNotification(
              `SmartMoto – ${rec.status}`,
              `Engine temperature reading: ${rec.temperature_c}°C (threshold: ${rec.threshold_c}°C).`,
              { vibrate: true, tag: `temp-high-${activeBike.id}` }
            );
          }
        } catch (notifErr) {
          console.warn('Browser notification warning:', notifErr.message);
        }
      }

      setTemperature('');
      setNotes('');
      await fetchTemp();
      setStatusMsg({
        type: rec.status === 'Normal' ? 'success' : 'info',
        text: `Recorded: ${rec.temperature_c}°C — ${rec.status}`,
      });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to save temperature.' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Engine Temperature Monitoring</h1>
      </div>

      {statusMsg.text && <div className={`alert-banner alert-${statusMsg.type}`}>{statusMsg.text}</div>}

      <div className="card">
        <h3 style={{ color: '#0A192F' }}>Manual Engine Temperature Entry</h3>
        <p style={{ fontSize: 13, color: '#475569', margin: '6px 0 14px' }}>
          Enter reading from external thermometer / IR gun. Thresholds:
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <span className="badge" style={{ background: '#2563EB' }}>&lt; {minTemp}°C: Very Low Temperature</span>
          <span className="badge" style={{ background: '#16A34A' }}>{minTemp}–{maxTemp}°C: Normal</span>
          <span className="badge" style={{ background: '#EA580C' }}>{maxTemp}–{criticalTemp}°C: High Warning</span>
          <span className="badge" style={{ background: '#DC2626' }}>&gt; {criticalTemp}°C: Critical</span>
        </div>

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
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn" style={{ background: '#2563EB' }} onClick={() => handleSave(65, true)}>
              Sample Very Low (65°C)
            </button>
            <button className="btn btn-success" onClick={() => handleSave(86, true)}>
              Sample Normal (86°C)
            </button>
            <button className="btn btn-warning" onClick={() => handleSave(114, true)}>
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
                <span style={{ color: TEMP_COLOR_MAP[r.status] || '#0F172A' }}>{r.status}</span>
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
