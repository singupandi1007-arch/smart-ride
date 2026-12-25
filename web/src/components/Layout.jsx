import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Bike,
  Gauge,
  Navigation,
  Droplets,
  Thermometer,
  Clock,
  Bell,
  User,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { bikes, activeBike, setActiveBike } = useAuth();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: Gauge },
    { to: '/ride', label: 'Start Ride', icon: Navigation },
    { to: '/oil', label: 'Oil Change', icon: Droplets },
    { to: '/tyre', label: 'Tyre Pressure', icon: Gauge },
    { to: '/temperature', label: 'Engine Temp', icon: Thermometer },
    { to: '/history', label: 'History', icon: Clock },
    { to: '/notifications', label: 'Alerts', icon: Bell },
    { to: '/add-bike', label: 'Add Bike', icon: PlusCircle },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <Bike size={28} color="#3B82F6" />
          <span className="brand-title">SmartRide</span>
        </div>

        <nav className="nav-links">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {bikes.length > 0 && (
          <div className="bike-selector">
            <label htmlFor="active-bike-select">Active Bike</label>
            <select
              id="active-bike-select"
              value={activeBike?.id || ''}
              onChange={(e) => {
                const selected = bikes.find((b) => b.id === Number(e.target.value));
                if (selected) setActiveBike(selected);
              }}
            >
              {bikes.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bike_name} ({b.brand})
                </option>
              ))}
            </select>
          </div>
        )}
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
