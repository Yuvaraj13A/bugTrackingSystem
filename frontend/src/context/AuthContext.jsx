import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setMemoryToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoAvailable, setDemoAvailable] = useState(false);
  const [dbMode, setDbMode] = useState('memory');

  const bootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const me = await api.auth.me();
      setUser(me.user);
      setDemoAvailable(Boolean(me.demoAvailable));
      setDbMode(me.dbMode || 'memory');
    } catch {
      try {
        const status = await api.auth.status();
        setDemoAvailable(Boolean(status.demoAvailable));
        setDbMode(status.dbMode || 'memory');
        if (status.demoAvailable) {
          const demoRes = await api.auth.demo(1);
          setMemoryToken(demoRes.token);
          setUser(demoRes.user);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = useCallback(async (email, password) => {
    const res = await api.auth.login({ email, password });
    setMemoryToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const signInDemo = useCallback(async (userId = 1) => {
    const res = await api.auth.demo(userId);
    setMemoryToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setMemoryToken(null);
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await api.auth.me();
    setUser(res.user);
  }, []);

  return (
    <AuthContext.Provider value={{
      user, loading, demoAvailable, dbMode,
      login, signInDemo, logout, refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
