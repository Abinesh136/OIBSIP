import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('forno_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('forno_token') || '');
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('forno_token')));
  const [socket, setSocket] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const logout = useCallback(() => {
    localStorage.removeItem('forno_token');
    localStorage.removeItem('forno_user');
    setToken('');
    setUser(null);
    disconnectSocket();
    setSocket(null);
  }, []);

  const persistSession = useCallback((jwt, userObj) => {
    localStorage.setItem('forno_token', jwt);
    localStorage.setItem('forno_user', JSON.stringify(userObj));
    setToken(jwt);
    setUser(userObj);
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      disconnectSocket();
      setSocket(null);
      return;
    }

    let cancelled = false;
    api
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) {
          setUser(res.data.user);
          localStorage.setItem('forno_user', JSON.stringify(res.data.user));
          const s = connectSocket(token);
          setSocket(s);
        }
      })
      .catch(() => {
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const loginUser = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const loginAdmin = async (email, password) => {
    const res = await api.post('/auth/admin/login', { email, password });
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        socket,
        toast,
        showToast,
        loginUser,
        loginAdmin,
        logout,
      }}
    >
      {children}
      {toast && (
        <div className="live-toast" role="status">
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: toast.tone === 'danger' ? '#f87171' : '#34d399',
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: '0.9rem', lineHeight: 1.4 }}>{toast.message}</span>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
