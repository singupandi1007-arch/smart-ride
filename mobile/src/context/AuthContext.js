import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [bikes, setBikes] = useState([]);
  const [activeBike, setActiveBike] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadBikes = async () => {
    try {
      const res = await api.get('/bikes');
      const list = res.data.bikes || [];
      setBikes(list);
      if (list.length > 0 && !activeBike) {
        setActiveBike(list[0]);
      } else if (list.length > 0 && activeBike) {
        const updated = list.find((b) => b.id === activeBike.id) || list[0];
        setActiveBike(updated);
      } else {
        setActiveBike(null);
      }
    } catch (err) {
      console.warn('Failed to load bikes:', err.message);
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const token = await AsyncStorage.getItem('smartride_token');
        if (token) {
          const res = await api.get('/auth/me');
          setUser(res.data.user);
          await loadBikes();
        }
      } catch (err) {
        await AsyncStorage.removeItem('smartride_token');
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    await AsyncStorage.setItem('smartride_token', res.data.token);
    setUser(res.data.user);
    await loadBikes();
    return res.data;
  };

  const register = async (name, email, password, phone) => {
    const res = await api.post('/auth/register', { name, email, password, phone });
    await AsyncStorage.setItem('smartride_token', res.data.token);
    setUser(res.data.user);
    await loadBikes();
    return res.data;
  };

  const logout = async () => {
    await AsyncStorage.removeItem('smartride_token');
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
