import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, clearSession, getAccessToken, getRefreshToken, type AuthUser } from '@/lib/api';

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  authOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) {
      setReady(true);
      return;
    }
    let cancelled = false;
    api<{ user: AuthUser }>('/api/auth/me')
      .then((result) => {
        if (!cancelled) setUser(result.user);
      })
      .catch(() => {
        clearSession();
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ email, password }),
    });
    setUser(result.user);
    setAuthOpen(false);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await api<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ name, email, password }),
    });
    setUser(result.user);
    setAuthOpen(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: getRefreshToken() }),
      });
    } catch {
      /* Local sign-out still stands if the API is unreachable. */
    }
    clearSession();
    setUser(null);
  }, []);

  const updateName = useCallback(async (name: string) => {
    const result = await api<{ user: AuthUser }>('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    setUser(result.user);
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const result = await api<{ user: AuthUser }>('/api/auth/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setUser(result.user);
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      authOpen,
      openAuth: () => setAuthOpen(true),
      closeAuth: () => setAuthOpen(false),
      login,
      register,
      logout,
      updateName,
      changePassword,
    }),
    [user, ready, authOpen, login, register, logout, updateName, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
