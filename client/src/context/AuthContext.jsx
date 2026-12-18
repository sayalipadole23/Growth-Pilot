import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem('gp_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('gp_theme', theme);
  }, [theme]);

  const fetchMe = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setSessionId(data.sessionId);
      if (data.user?.themePreference) {
        setTheme(data.user.themePreference);
      }
    } catch {
      setUser(null);
      localStorage.removeItem('gp_token');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
    const onUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('gp:unauthorized', onUnauthorized);
    return () => window.removeEventListener('gp:unauthorized', onUnauthorized);
  }, []);

  const login = async ({ email, password, rememberMe, expectedRole }) => {
    const { data } = await api.post('/auth/login', { email, password, rememberMe, expectedRole });
    if (data.token) localStorage.setItem('gp_token', data.token);
    setUser(data.user);
    setSessionId(data.sessionId);
    if (data.user?.themePreference) setTheme(data.user.themePreference);
    return data.user;
  };

  const register = async ({ name, email, password, department, role = 'USER' }) => {
    const { data } = await api.post('/auth/register', { name, email, password, department, role });
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('gp_token');
    setUser(null);
    setSessionId(null);
  };

  const toggleTheme = async (forcedTheme = null) => {
    const next = forcedTheme || (theme === 'light' ? 'dark' : 'light');
    setTheme(next);
    if (user) {
      api.put('/auth/profile', { themePreference: next }).catch(() => {});
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        sessionId,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'ADMIN',
        theme,
        toggleTheme,
        login,
        register,
        logout,
        refreshUser: fetchMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
