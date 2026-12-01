import { useState, useEffect, type ReactNode } from 'react';
import api from '../lib/api';
import {
  clearSessionToken,
  readSessionToken,
  writeSessionToken,
} from '../lib/session';
import { AuthContext, type Admin } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [token, setToken] = useState<string | null>(
    () => readSessionToken(),
  );
  const [loading, setLoading] = useState(() => token !== null);

  useEffect(() => {
    if (!token) {
      return;
    }

    api
      .get('/admin-auth/me')
      .then((res) => setAdmin(res.data))
      .catch(() => {
        clearSessionToken();
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = async (email: string, password: string) => {
    const res = await api.post('/admin-auth/login', { email, password });
    const { accessToken, ...adminData } = res.data;
    writeSessionToken(accessToken);
    setToken(accessToken);
    setAdmin(adminData);
  };

  const logout = () => {
    clearSessionToken();
    setToken(null);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
