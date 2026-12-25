import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Square } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sendBrowserNotification } from '../services/notifications';

export default function StartRidePage() {
  const { activeBike, loadBikes } = useAuth();
  const [ride, setRide] = useState(null);
  const [distanceKm, setDistanceKm] = useState(0);
  const [validPoints, setValidPoints] = useState(0);
  const [filteredPoints, setFilteredPoints] = useState(0);
  const [lastAccuracy, setLastAccuracy] = useState(null);
  const [lastFilterNote, setLastFilterNote] = useState('Ready to start GPS tracking');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const watchIdRef = useRef(null);
  const rideRef = useRef(null);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const startLocationWatcher = (rideId) => {
    if (!navigator.geolocation) {
      setStatusMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        if (!rideRef.current || rideRef.current.status !== 'active') return;
        const { latitude, longitude, accuracy } = pos.coords;
        setLastAccuracy(accuracy ? accuracy.toFixed(1) : null);

        try {
          const res = await api.post(`/rides/${rideId}/gps`, {
            latitude,
            longitude,
            accuracy_m: accuracy,
            timestamp_ms: pos.timestamp || Date.now(),
          });
          const { evaluation, ride: updatedRide } = res.data;
          setDistanceKm(Number(updatedRide.total_distance_km));
          setValidPoints(updatedRide.valid_points_count);
          setFilteredPoints(updatedRide.filtered_points_count);
          setLastFilterNote(
            evaluation.isValid
              ? `Valid GPS point (+${(evaluation.segmentDistanceKm * 1000).toFixed(1)}m)`
              : `Filtered: ${evaluation.filterReason}`
          );
        } catch (err) {
          console.warn('GPS upload error:', err.message);
        }
      },
      (err) => {
        setLastFilterNote(`GPS error: ${err.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
  };

  const handleStartRide = async () => {
    setStatusMsg({ type: '', text: '' });
    if (!activeBike) {
      setStatusMsg({ type: 'error', text: 'Please add or select a bike first.' });
      return;
    }
    if (!navigator.geolocation) {
      setStatusMsg({ type: 'error', text: 'Browser Geolocation API is unavailable.' });
      return;
    }

    try {
      const res = await api.post('/rides/start', { bike_id: activeBike.id });
      const newRide = res.data.ride;
      setRide(newRide);
      rideRef.current = newRide;
      setDistanceKm(0);
      setValidPoints(0);
      setFilteredPoints(0);
      setLastFilterNote('Tracking active (waiting for GPS fix)...');
      startLocationWatcher(newRide.id);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Could not start ride.' });
    }
  };

  const handlePauseRide = async () => {
    if (!ride) return;
    try {
      await api.post(`/rides/${ride.id}/pause`);
      const updated = { ...ride, status: 'paused' };
      setRide(updated);
      rideRef.current = updated;
      setLastFilterNote('Ride paused — distance accumulation stopped.');
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to pause ride.' });
    }
  };

  const handleResumeRide = async () => {
    if (!ride) return;
    try {
      await api.post(`/rides/${ride.id}/resume`);
      const updated = { ...ride, status: 'active' };
      setRide(updated);
      rideRef.current = updated;
      setLastFilterNote('Ride resumed — tracking GPS.');
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to resume ride.' });
    }
  };

  const handleEndRide = async () => {
    if (!ride) return;
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    try {
      const res = await api.post(`/rides/${ride.id}/end`);
      await loadBikes();
      const remaining = res.data.oilCheck?.remainingKm;
      if (remaining !== undefined && remaining <= 200) {
        await sendBrowserNotification(
          'SmartRide Oil Change Alert',
          `Only ${Math.max(0, remaining).toFixed(1)} km remaining for your next oil change.`
        );
      }
      setStatusMsg({ type: 'success', text: `Ride completed! Total distance saved: ${distanceKm.toFixed(2)} km` });
      setRide(null);
      rideRef.current = null;
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to end ride.' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">GPS Ride Tracker</h1>
      </div>

      {statusMsg.text && <div className={`alert-banner alert-${statusMsg.type}`}>{statusMsg.text}</div>}

      <div className="card" style={{ textAlign: 'center' }}>
        <p style={{ fontSize: 14, color: '#475569' }}>
          {activeBike ? `${activeBike.bike_name} (${activeBike.brand} ${activeBike.model})` : 'No bike selected'}
        </p>

        <div style={{ margin: '28px 0' }}>
          <div style={{ fontSize: 56, fontWeight: 800, color: '#1D4ED8', lineHeight: 1 }}>
            {distanceKm.toFixed(2)}
          </div>
          <div style={{ fontSize: 14, color: '#475569', fontWeight: 600, marginTop: 6 }}>km travelled</div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            padding: '14px 0',
            borderTop: '1px solid #E2E8F0',
            borderBottom: '1px solid #E2E8F0',
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: '#94A3B8' }}>Valid Points</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0A192F' }}>{validPoints}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#94A3B8' }}>Filtered Drift</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0A192F' }}>{filteredPoints}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#94A3B8' }}>GPS Accuracy</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0A192F' }}>
              {lastAccuracy ? `${lastAccuracy}m` : '--'}
            </div>
          </div>
        </div>

        <p style={{ fontSize: 13, color: '#475569', margin: '16px 0' }}>{lastFilterNote}</p>

        {!ride ? (
          <button className="btn btn-success" style={{ minWidth: 200 }} onClick={handleStartRide}>
            <Play size={18} />
            <span>Start Ride</span>
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            {ride.status === 'active' ? (
              <button className="btn btn-warning" onClick={handlePauseRide}>
                <Pause size={18} />
                <span>Pause Ride</span>
              </button>
            ) : (
              <button className="btn btn-success" onClick={handleResumeRide}>
                <Play size={18} />
                <span>Resume Ride</span>
              </button>
            )}
            <button className="btn btn-danger" onClick={handleEndRide}>
              <Square size={18} />
              <span>End Ride</span>
            </button>
          </div>
        )}
      </div>

      <div className="card" style={{ background: '#112240', color: '#CBD5E1' }}>
        <h3 style={{ color: '#fff', fontSize: 15, marginBottom: 8 }}>GPS Accuracy &amp; Filtering Notice</h3>
        <p style={{ fontSize: 13, lineHeight: 1.7 }}>
          • Browser GPS tracking requires location permissions and works best outdoors or on mobile web browsers.
          <br />• SmartRide uses the Haversine formula with accuracy validation (&lt; 35m), minimum movement threshold
          (8m), stationary drift filtering, duplicate filtering, and max speed validation (180 km/h).
        </p>
      </div>
    </div>
  );
}
