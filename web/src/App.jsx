import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import MyBikePage from './pages/MyBikePage';
import StartRidePage from './pages/StartRidePage';
import AddBikePage from './pages/AddBikePage';
import OilChangePage from './pages/OilChangePage';
import TyrePressurePage from './pages/TyrePressurePage';
import EngineTempPage from './pages/EngineTempPage';
import MaintenanceHistoryPage from './pages/MaintenanceHistoryPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import SettingsPage from './pages/SettingsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-page" style={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>
        Loading SmartMoto...
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/my-bike" element={<MyBikePage />} />
        <Route path="/ride" element={<StartRidePage />} />
        <Route path="/add-bike" element={<AddBikePage />} />
        <Route path="/oil" element={<OilChangePage />} />
        <Route path="/tyre" element={<TyrePressurePage />} />
        <Route path="/temperature" element={<EngineTempPage />} />
        <Route path="/history" element={<MaintenanceHistoryPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfileSettingsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
