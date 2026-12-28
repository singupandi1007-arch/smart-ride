import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import {
  Menu,
  X,
  Bike,
  Gauge,
  Navigation,
  Droplets,
  Thermometer,
  Clock,
  Bell,
  User,
  Settings,
  LogOut,
  CircleDot,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Layout() {
  const { bikes, activeBike, setActiveBike, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    api
      .get('/notifications')
      .then((res) => {
        if (mounted) setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [location.pathname]);

  const navItems = [
    { to: '/', label: 'Dashboard', icon: Gauge },
    { to: '/my-bike', label: 'My Bike', icon: Bike },
    { to: '/ride', label: 'GPS Ride Tracking', icon: Navigation },
    { to: '/oil', label: 'Oil Change Monitoring', icon: Droplets },
    { to: '/tyre', label: 'Tyre Pressure Monitoring', icon: CircleDot },
    { to: '/temperature', label: 'Engine Temperature Monitoring', icon: Thermometer },
    { to: '/history', label: 'Maintenance History', icon: Clock },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-wrapper">
      {/* Top Navigation Bar */}
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="hamburger-btn"
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <Link to="/" className="topbar-brand" onClick={closeSidebar}>
            <Bike size={24} color="#3B82F6" />
            <span>SmartMoto</span>
          </Link>
        </div>

        <div className="topbar-right">
          {activeBike && <span className="topbar-bike-pill">{activeBike.bike_name}</span>}
          <Link to="/notifications" className="topbar-bell" aria-label="Notifications">
            <Bell size={20} />
            {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
          </Link>
        </div>
      </header>

      {/* Background Overlay */}
      <div
        className={`sidebar-overlay${sidebarOpen ? ' open' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      {/* Slide-in Sidebar Drawer */}
      <aside className={`sidebar-drawer${sidebarOpen ? ' open' : ''}`} aria-label="Main navigation">
        <div className="brand-row">
          <Bike size={26} color="#3B82F6" />
          <span className="brand-title">SmartMoto</span>
          <button
            type="button"
            className="drawer-close-btn"
            aria-label="Close menu"
            onClick={closeSidebar}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="nav-links">
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={closeSidebar}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={18} style={{ flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{label}</span>
              {badge > 0 && <span className="nav-badge">{badge}</span>}
            </NavLink>
          ))}

          <button
            type="button"
            className="nav-link nav-logout"
            onClick={() => {
              closeSidebar();
              logout();
            }}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            <span>Logout</span>
          </button>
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
