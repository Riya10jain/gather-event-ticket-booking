import { createContext, useContext, useEffect, useState } from 'react';
import type { User } from './types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isReady: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredAuth(): { user: User | null; token: string | null } {
  try {
    const token = localStorage.getItem('token');
    const rawUser = localStorage.getItem('user');
    if (!token || !rawUser) return { user: null, token: null };
    const parsed = JSON.parse(rawUser) as User;
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.role !== 'string') {
      return { user: null, token: null };
    }
    return { user: parsed, token };
  } catch {
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const restored = readStoredAuth();
    setUser(restored.user);
    setToken(restored.token);
    if (!restored.user || !restored.token) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    setIsReady(true);
  }, []);

  const login = (u: User, t: string) => {
    setUser(u);
    setToken(t);
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return <AuthContext.Provider value={{ user, token, isReady, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
