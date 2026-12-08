import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getStoredUser, USER_STORAGE_KEY } from '../services/api';
import { getMe, loginUser, registerUser } from '../services/authService';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

function normalizeUser(data, fallbackToken) {
  if (!data) return null;
  return {
    id: data._id || data.id,
    name: data.name,
    email: data.email,
    phone: data.phone || '',
    role: data.role || 'user',
    avatar: data.avatar || '',
    createdAt: data.createdAt || null,
    token: data.token || fallbackToken,
  };
}

function persistUser(user, remember = true) {
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.sessionStorage.removeItem(USER_STORAGE_KEY);
  if (!user) return;
  const target = remember ? window.localStorage : window.sessionStorage;
  target.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => !!getStoredUser());
  const { toast } = useToast();

  const logout = useCallback((silent = false) => {
    persistUser(null);
    setUser(null);
    if (!silent) {
      toast('Signed out. See you next time.', 'info');
    }
  }, [toast]);

  // Verify stored JWT against /api/auth/me on initial mount
  useEffect(() => {
    const stored = getStoredUser();
    if (!stored?.token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    getMe()
      .then((me) => {
        if (cancelled) return;
        const fresh = normalizeUser(me, stored.token);
        const remembered = !!window.localStorage.getItem(USER_STORAGE_KEY);
        persistUser(fresh, remembered);
        setUser(fresh);
      })
      .catch(() => {
        if (cancelled) return;
        persistUser(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for 401 unauthorized events from Axios interceptor
  useEffect(() => {
    const handleUnauthorized = () => {
      persistUser(null);
      setUser(null);
      toast('Your session expired. Please log in again.', 'error');
    };
    window.addEventListener('dr:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('dr:unauthorized', handleUnauthorized);
  }, [toast]);

  const login = useCallback(async ({ email, password, remember = true }) => {
    const data = await loginUser({ email, password });
    const nextUser = normalizeUser(data);
    persistUser(nextUser, remember);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signup = useCallback(async ({ name, email, phone, password }) => {
    const data = await registerUser({ name, email, phone, password });
    const nextUser = normalizeUser(data);
    persistUser(nextUser, true);
    setUser(nextUser);
    return nextUser;
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      const remembered = !!window.localStorage.getItem(USER_STORAGE_KEY);
      persistUser(updated, remembered);
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user?.token,
        isAdmin: user?.role === 'admin',
        login,
        signup,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
