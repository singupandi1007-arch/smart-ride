import React, { useState, useEffect } from 'react';
import { Bell, BellOff, Smartphone } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  isPushSupported,
  isVibrationSupported,
  requestNotificationPermission,
  unsubscribePush,
  triggerVibration,
} from '../services/notifications';

export default function SettingsPage() {
  const { activeBike, loadBikes } = useAuth();
  const [oilInterval, setOilInterval] = useState('3000');
  const [frontPsi, setFrontPsi] = useState('29');
  const [rearPsi, setRearPsi] = useState('33');
  const [minTemp, setMinTemp] = useState('80');
  const [maxTemp, setMaxTemp] = useState('105');
  const [criticalTemp, setCriticalTemp] = useState('120');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [permStatus, setPermStatus] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (activeBike) {
      setOilInterval(String(activeBike.oil_change_interval_km ?? 3000));
      setFrontPsi(String(activeBike.recommended_front_psi ?? 29));
      setRearPsi(String(activeBike.recommended_rear_psi ?? 33));
      setMinTemp(String(activeBike.min_engine_temp_c ?? 80));
      setMaxTemp(String(activeBike.max_engine_temp_c ?? 105));
      setCriticalTemp(String(activeBike.critical_engine_temp_c ?? 120));
    }
  }, [activeBike]);

  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    if (!activeBike) return;
    setStatusMsg({ type: '', text: '' });
    setSaving(true);
    try {
      await api.put(`/bikes/${activeBike.id}`, {
        oil_change_interval_km: Number(oilInterval),
        recommended_front_psi: Number(frontPsi),
        recommended_rear_psi: Number(rearPsi),
        min_engine_temp_c: Number(minTemp),
        max_engine_temp_c: Number(maxTemp),
        critical_engine_temp_c: Number(criticalTemp),
      });
      await loadBikes();
      setStatusMsg({ type: 'success', text: 'Maintenance & temperature thresholds updated!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to update settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleEnablePush = async () => {
    const res = await requestNotificationPermission();
    setPermStatus(typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported');
    if (res.subscribed) {
      setStatusMsg({ type: 'success', text: 'Mobile/browser push notifications enabled and subscribed!' });
      triggerVibration([150, 80, 150]);
    } else if (res.granted) {
      setStatusMsg({ type: 'info', text: res.error || 'Permission granted, but push subscription could not be registered.' });
    } else {
      setStatusMsg({ type: 'error', text: 'Notification permission was denied or blocked in browser settings.' });
    }
  };

  const handleDisablePush = async () => {
    await unsubscribePush();
    setStatusMsg({ type: 'info', text: 'Push notifications unsubscribed for this browser.' });
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      {statusMsg.text && <div className={`alert-banner alert-${statusMsg.type}`}>{statusMsg.text}</div>}

      {/* Push Notification & Vibration Settings */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <Smartphone size={20} color="#1D4ED8" />
          <h3 style={{ color: '#0A192F' }}>Mobile Push Notifications &amp; Vibration</h3>
        </div>
        <p style={{ fontSize: 13, color: '#475569', marginBottom: 12 }}>
          Permission status: <strong>{permStatus}</strong> • Web Push:{' '}
          <strong>{isPushSupported() ? 'Supported' : 'Not Supported'}</strong> • Vibration API:{' '}
          <strong>{isVibrationSupported() ? 'Supported' : 'Not Supported on this browser/device'}</strong>
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={handleEnablePush}>
            <Bell size={16} />
            <span>Enable Push Notifications</span>
          </button>
          <button type="button" className="btn btn-outline" onClick={handleDisablePush}>
            <BellOff size={16} />
            <span>Unsubscribe</span>
          </button>
        </div>

        <p style={{ fontSize: 12, color: '#64748B', marginTop: 12 }}>
          Note: Background push notifications require HTTPS (or localhost) and Service Worker support. On iOS, Web Push
          requires iOS 16.4+ with the site added to the Home Screen, and Safari does not support `navigator.vibrate()`.
        </p>
      </div>

      {/* Bike Thresholds */}
      {activeBike ? (
        <div className="card">
          <h3 style={{ color: '#0A192F', marginBottom: 14 }}>
            Thresholds for {activeBike.bike_name}
          </h3>
          <form onSubmit={handleSaveThresholds}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Oil Change Interval (km)</label>
                <input type="number" className="form-input" value={oilInterval} onChange={(e) => setOilInterval(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Very Low Temp Threshold (°C)</label>
                <input type="number" className="form-input" value={minTemp} onChange={(e) => setMinTemp(e.target.value)} />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">High Temp Threshold (°C)</label>
                <input type="number" className="form-input" value={maxTemp} onChange={(e) => setMaxTemp(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Critical Temp Threshold (°C)</label>
                <input type="number" className="form-input" value={criticalTemp} onChange={(e) => setCriticalTemp(e.target.value)} />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Recommended Front Tyre (PSI)</label>
                <input type="number" className="form-input" value={frontPsi} onChange={(e) => setFrontPsi(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Recommended Rear Tyre (PSI)</label>
                <input type="number" className="form-input" value={rearPsi} onChange={(e) => setRearPsi(e.target.value)} />
              </div>
            </div>

            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Thresholds'}
            </button>
          </form>
        </div>
      ) : (
        <div className="card">
          <p style={{ fontSize: 14, color: '#475569' }}>Add or select a bike to configure its thresholds.</p>
        </div>
      )}
    </div>
  );
}
