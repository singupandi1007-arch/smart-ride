import React from 'react';
import { Link } from 'react-router-dom';
import { Bike, PlusCircle, CheckCircle2, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MyBikePage() {
  const { bikes, activeBike, setActiveBike } = useAuth();

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Bike</h1>
        <Link to="/add-bike" className="btn">
          <PlusCircle size={16} />
          <span>Add Bike</span>
        </Link>
      </div>

      {bikes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <Bike size={52} color="#1D4ED8" />
          <h3 style={{ marginTop: 12, color: '#0A192F' }}>No Motorcycles Added</h3>
          <p style={{ color: '#475569', margin: '8px 0 18px', fontSize: 14 }}>
            Add your motorcycle to track odometer, oil changes, tyre pressure, and engine temperature.
          </p>
          <Link to="/add-bike" className="btn">
            + Add Your First Bike
          </Link>
        </div>
      ) : (
        <div className="grid-2">
          {bikes.map((b) => {
            const isActive = activeBike?.id === b.id;
            return (
              <div
                key={b.id}
                className="card"
                style={{
                  border: `2px solid ${isActive ? '#1D4ED8' : 'transparent'}`,
                  cursor: 'pointer',
                }}
                onClick={() => setActiveBike(b)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0A192F' }}>{b.bike_name}</h3>
                    <p style={{ fontSize: 13, color: '#475569' }}>
                      {b.brand} {b.model}
                      {b.registration_number ? ` • ${b.registration_number}` : ''}
                    </p>
                  </div>
                  {isActive && (
                    <span className="badge" style={{ background: '#1D4ED8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle2 size={12} /> Active
                    </span>
                  )}
                </div>

                <div style={{ marginTop: 14, fontSize: 13, color: '#475569', display: 'grid', gap: 4 }}>
                  <div>Odometer: <strong>{Number(b.current_odometer).toFixed(1)} km</strong></div>
                  <div>Oil Interval: <strong>{b.oil_change_interval_km} km</strong></div>
                  <div>Recommended PSI: <strong>F {b.recommended_front_psi} / R {b.recommended_rear_psi} PSI</strong></div>
                  <div>
                    Temp Range: <strong>{b.min_engine_temp_c ?? 80}°C – {b.max_engine_temp_c}°C</strong>
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <Link
                    to="/settings"
                    className="btn btn-outline"
                    style={{ width: '100%' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveBike(b);
                    }}
                  >
                    <Settings size={15} />
                    <span>Configure Thresholds</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
