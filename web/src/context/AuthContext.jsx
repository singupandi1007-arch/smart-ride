import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { requestNotificationPermission } from '../services/notifications';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [bikes, setBikes] = useState([]);
  const [activeBike, setActiveBike] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadBikes = useCallback(async () => {
    try {
      const res = await api.get('/bikes');
      const list = res.data.bikes || [];
      setBikes(list);
      setActiveBike((prev) => {
        if (list.length === 0) return null;
        if (!prev) return list[0];
        return list.find((b) => b.id === prev.id) || list[0];
      });
    } catch (err) {
      console.warn('Failed to load bikes:', err.message);
    }
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const token = localStorage.getItem('smartride_token');
        if (token) {
          const res = await api.get('/auth/me');
          setUser(res.data.user);
          await loadBikes();
          requestNotificationPermission().catch(() => {});
        }
      } catch {
        localStorage.removeItem('smartride_token');
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, [loadBikes]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('smartride_token', res.data.token);
    setUser(res.data.user);
    await loadBikes();
    requestNotificationPermission().catch(() => {});
    return res.data;
  };

  const register = async (name, email, password, phone) => {
    const res = await api.post('/auth/register', { name, email, password, phone });
    localStorage.setItem('smartride_token', res.data.token);
    setUser(res.data.user);
    await loadBikes();
    requestNotificationPermission().catch(() => {});
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('smartride_token');
    setUser(null);
    setBikes([]);
    setActiveBike(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        bikes,
        activeBike,
        setActiveBike,
        loadBikes,
        login,
        register,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
