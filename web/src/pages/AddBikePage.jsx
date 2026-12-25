import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AddBikePage() {
  const { loadBikes, setActiveBike } = useAuth();
  const navigate = useNavigate();
  const [bikeName, setBikeName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [lastOilOdo, setLastOilOdo] = useState('');
  const [oilInterval, setOilInterval] = useState('3000');
  const [frontPsi, setFrontPsi] = useState('29');
  const [rearPsi, setRearPsi] = useState('33');
  const [maxTemp, setMaxTemp] = useState('105');
  const [status, setStatus] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    if (!bikeName.trim() || !brand.trim() || !model.trim() || lastOilOdo === '' || oilInterval === '') {
      setStatus({ type: 'error', text: 'Please fill in all required bike and oil change fields.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/bikes', {
        bike_name: bikeName.trim(),
        brand: brand.trim(),
        model: model.trim(),
        registration_number: regNumber.trim() || null,
        last_oil_change_odometer: Number(lastOilOdo),
        oil_change_interval_km: Number(oilInterval),
        recommended_front_psi: Number(frontPsi) || 29,
        recommended_rear_psi: Number(rearPsi) || 33,
        max_engine_temp_c: Number(maxTemp) || 105,
      });
      await loadBikes();
      setActiveBike(res.data.bike);
      navigate('/');
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.error || 'Failed to add bike.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Add Motorcycle</h1>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        {status.text && <div className={`alert-banner alert-${status.type}`}>{status.text}</div>}

        <form onSubmit={handleSave}>
          <h3 style={{ marginBottom: 14, color: '#0A192F' }}>Bike Details</h3>

          <div className="form-group">
            <label className="form-label">Bike Name *</label>
            <input className="form-input" placeholder="My Daily Commuter" value={bikeName} onChange={(e) => setBikeName(e.target.value)} />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Brand *</label>
              <input className="form-input" placeholder="Yamaha / Royal Enfield / Honda" value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Model *</label>
              <input className="form-input" placeholder="FZ-S V3 / Classic 350" value={model} onChange={(e) => setModel(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Registration Number (Optional)</label>
            <input className="form-input" placeholder="TN 59 AB 1234" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} />
          </div>

          <h3 style={{ margin: '20px 0 14px', color: '#0A192F' }}>Maintenance Thresholds</h3>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Last Oil Change Odometer (km) *</label>
              <input type="number" className="form-input" placeholder="5000" value={lastOilOdo} onChange={(e) => setLastOilOdo(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Oil Change Interval (km) *</label>
              <input type="number" className="form-input" placeholder="3000" value={oilInterval} onChange={(e) => setOilInterval(e.target.value)} />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Front Tyre (PSI)</label>
              <input type="number" className="form-input" value={frontPsi} onChange={(e) => setFrontPsi(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Rear Tyre (PSI)</label>
              <input type="number" className="form-input" value={rearPsi} onChange={(e) => setRearPsi(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Max Engine Temp Threshold (°C)</label>
            <input type="number" className="form-input" value={maxTemp} onChange={(e) => setMaxTemp(e.target.value)} />
          </div>

          <button type="submit" className="btn" style={{ width: '100%', marginTop: 8 }} disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Bike'}
          </button>
        </form>
      </div>
    </div>
  );
}
