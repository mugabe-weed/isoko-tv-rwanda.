import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest, setAccessToken } from '../services/apiClient';
import type { AuthUser, RoleName } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  needsBootstrap: boolean;
  storageMode: 'mysql' | 'preview_memory';
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: {
    email: string;
    fullName: string;
    location?: string;
    password: string;
  }) => Promise<AuthUser>;
  bootstrapAdmin: (input: {
    email: string;
    fullName: string;
    location?: string;
    password: string;
    bootstrapToken?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  hasRole: (...roles: RoleName[]) => boolean;
  refreshAuthState: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [storageMode, setStorageMode] = useState<'mysql' | 'preview_memory'>('preview_memory');
  const [loading, setLoading] = useState(true);

  const refreshAuthState = useCallback(async () => {
    try {
      const bootRes = await apiRequest<{
        needsBootstrap: boolean;
        storageMode: 'mysql' | 'preview_memory';
      }>('/api/auth/bootstrap-status', { skipAuthRetry: true });
      setNeedsBootstrap(bootRes.data.needsBootstrap);
      setStorageMode(bootRes.data.storageMode);

      if (!bootRes.data.needsBootstrap) {
        try {
          const refreshRes = await apiRequest<{ user: AuthUser; accessToken: string }>(
            '/api/auth/refresh',
            { method: 'POST', skipAuthRetry: true }
          );
          setAccessToken(refreshRes.data.accessToken);
          setUser(refreshRes.data.user);
        } catch {
          setAccessToken(null);
          setUser(null);
        }
      } else {
        setAccessToken(null);
        setUser(null);
      }
    } catch {
      // Backend unreachable or restarting
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuthState();
  }, [refreshAuthState]);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await apiRequest<{ user: AuthUser; accessToken: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    setNeedsBootstrap(false);
    return res.data.user;
  };

  const register = async (input: {
    email: string;
    fullName: string;
    location?: string;
    password: string;
  }): Promise<AuthUser> => {
    const res = await apiRequest<{ user: AuthUser; accessToken: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    setNeedsBootstrap(false);
    return res.data.user;
  };

  const bootstrapAdmin = async (input: {
    email: string;
    fullName: string;
    location?: string;
    password: string;
    bootstrapToken?: string;
  }): Promise<AuthUser> => {
    const res = await apiRequest<{ user: AuthUser; accessToken: string }>(
      '/api/auth/bootstrap-admin',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    setNeedsBootstrap(false);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', skipAuthRetry: true });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const hasRole = (...roles: RoleName[]) =>
    Boolean(user?.roles.some((r) => roles.includes(r)));

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        needsBootstrap,
        storageMode,
        loading,
        login,
        register,
        bootstrapAdmin,
        logout,
        hasRole,
        refreshAuthState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
