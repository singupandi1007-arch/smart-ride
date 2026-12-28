import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bike, Navigation, Droplets, Gauge, Thermometer, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { activeBike, bikes } = useAuth();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = useCallback(async () => {
    if (!activeBike) return;
    setRefreshing(true);
    try {
      const res = await api.get(`/bikes/${activeBike.id}/dashboard`);
      setData(res.data);
    } catch (err) {
      console.warn('Dashboard load error:', err.message);
    } finally {
      setRefreshing(false);
    }
  }, [activeBike]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (!activeBike || bikes.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48 }}>
        <Bike size={60} color="#1D4ED8" />
        <h2 style={{ marginTop: 12, color: '#0A192F' }}>No Bike Added Yet</h2>
        <p style={{ color: '#475569', margin: '8px 0 20px' }}>
          Add your motorcycle to start GPS ride tracking and maintenance monitoring.
        </p>
        <Link to="/add-bike" className="btn">
          + Add Your Bike
        </Link>
      </div>
    );
  }

  const oil = data?.oilSummary || {
    travelledSinceOil: 0,
    remainingOilKm: activeBike.oil_change_interval_km,
    oilProgressPct: 0,
    oilStatus: 'Normal',
  };

  const getStatusColor = (status) => {
    if (status === 'Very Low Temperature') return '#2563EB';
    if (status === 'Oil Change Due' || status === 'Critical Temperature') return '#DC2626';
    if (
      status === 'High Temperature Warning' ||
      status === 'Warning' ||
      status === 'Low Pressure' ||
      status === 'High Pressure' ||
      status === 'Upcoming'
    ) {
      return '#EA580C';
    }
    return '#16A34A';
  };

  const rides = (data?.recentRides || []).slice(0, 5).reverse();
  const maxRideKm = Math.max(1, ...rides.map((r) => Number(r.total_distance_km) || 0));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-outline" onClick={fetchDashboard} disabled={refreshing}>
          <RefreshCw size={16} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Bike Header Card */}
      <div className="hero-card">
        <div className="hero-top">
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>{activeBike.bike_name}</h2>
            <p style={{ fontSize: 13, color: '#CBD5E1', marginTop: 2 }}>
              {activeBike.brand} {activeBike.model}
              {activeBike.registration_number ? ` • ${activeBike.registration_number}` : ''}
            </p>
          </div>
          <Link to="/ride" className="btn">
            <Navigation size={16} />
            <span>Start Ride</span>
          </Link>
        </div>

        <div className="hero-stats">
          <div>
            <div className="stat-label">Total Odometer</div>
            <div className="stat-value">{Number(activeBike.current_odometer).toFixed(1)} km</div>
          </div>
          <div>
            <div className="stat-label">GPS Tracked</div>
            <div className="stat-value">{Number(data?.rideTotals?.total_tracked_km || 0).toFixed(1)} km</div>
          </div>
          <div>
            <div className="stat-label">Rides</div>
            <div className="stat-value">{data?.rideTotals?.total_rides || 0}</div>
          </div>
        </div>
      </div>

      {/* Oil Change Progress */}
      <Link to="/oil" style={{ display: 'block' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Droplets size={20} color="#1D4ED8" />
              <strong style={{ fontSize: 16, color: '#0A192F' }}>Engine Oil Change</strong>
            </div>
            <span className="badge" style={{ background: getStatusColor(oil.oilStatus) }}>
              {oil.oilStatus}
            </span>
          </div>

          <div className="progress-bg">
            <div
              className="progress-fill"
              style={{
                width: `${Math.min(100, oil.oilProgressPct)}%`,
                background: getStatusColor(oil.oilStatus),
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: '#475569' }}>Travelled: {oil.travelledSinceOil} km</span>
            <strong style={{ color: '#0A192F' }}>Remaining: {oil.remainingOilKm} km</strong>
          </div>
        </div>
      </Link>

      {/* Tyre Pressure & Engine Temp */}
      <div className="grid-2">
        <Link to="/tyre" style={{ display: 'block' }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Gauge size={20} color="#1D4ED8" />
              <strong style={{ color: '#0A192F' }}>Tyre Pressure</strong>
            </div>
            {data?.latestTyre ? (
              <>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>
                  F: {data.latestTyre.front_psi} | R: {data.latestTyre.rear_psi} PSI
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4, color: getStatusColor(data.latestTyre.front_status) }}>
                  {data.latestTyre.front_status} / {data.latestTyre.rear_status}
                </div>
              </>
            ) : (
              <p style={{ fontSize: 13, color: '#475569' }}>No entry yet</p>
            )}
          </div>
        </Link>

        <Link to="/temperature" style={{ display: 'block' }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Thermometer size={20} color="#EA580C" />
              <strong style={{ color: '#0A192F' }}>Engine Temp</strong>
            </div>
            {data?.latestTemp ? (
              <>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>
                  {data.latestTemp.temperature_c}°C
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4, color: getStatusColor(data.latestTemp.status) }}>
                  {data.latestTemp.status}
                  {data.latestTemp.is_sample_data ? ' (Sample)' : ''}
                </div>
              </>
            ) : (
              <p style={{ fontSize: 13, color: '#475569' }}>No entry yet</p>
            )}
          </div>
        </Link>
      </div>

      {/* Recent Rides Bar Chart */}
      <div className="card">
        <h3 style={{ fontSize: 16, color: '#0A192F', marginBottom: 14 }}>Recent Ride Distances (km)</h3>
        {rides.length === 0 ? (
          <p style={{ fontSize: 13, color: '#475569' }}>No rides recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, height: 160, paddingTop: 12 }}>
            {rides.map((r, i) => {
              const km = Number(r.total_distance_km) || 0;
              const heightPct = Math.max(8, (km / maxRideKm) * 100);
              return (
                <div key={r.id || i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#0A192F', marginBottom: 4 }}>
                    {km.toFixed(1)}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 52,
                      height: `${heightPct}%`,
                      background: '#1D4ED8',
                      borderRadius: '8px 8px 0 0',
                    }}
                  />
                  <span style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>R{i + 1}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Alerts */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ fontSize: 16, color: '#0A192F' }}>Recent Alerts</h3>
          <Link to="/notifications" style={{ color: '#1D4ED8', fontWeight: 600, fontSize: 13 }}>
            View All
          </Link>
        </div>
        {(data?.recentAlerts || []).length === 0 ? (
          <p style={{ fontSize: 13, color: '#475569' }}>No recent alerts. Your bike is in good shape!</p>
        ) : (
          data.recentAlerts.map((alert) => (
            <div key={alert.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0', borderTop: '1px solid #E2E8F0' }}>
              <AlertCircle size={18} color={alert.severity === 'critical' ? '#DC2626' : '#EA580C'} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{alert.title}</div>
                <div style={{ fontSize: 13, color: '#475569' }}>{alert.message}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
