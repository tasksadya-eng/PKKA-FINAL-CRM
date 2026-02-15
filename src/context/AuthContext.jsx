import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('greva_crm_token');
    const stored = localStorage.getItem('greva_crm_user');
    if (token && stored) {
      api.auth.me()
        .then((u) => {
          setUser(u);
          localStorage.setItem('greva_crm_user', JSON.stringify(u));
        })
        .catch(() => {
          localStorage.removeItem('greva_crm_token');
          localStorage.removeItem('greva_crm_user');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const setupSuperAdmin = async (username, password, name) => {
    const { user: u, token } = await api.auth.setup(name, username, password);
    localStorage.setItem('greva_crm_token', token);
    localStorage.setItem('greva_crm_user', JSON.stringify(u));
    setUser(u);
    return u;
  };

  const login = async (username, password) => {
    const { user: u, token } = await api.auth.login(username, password);
    localStorage.setItem('greva_crm_token', token);
    localStorage.setItem('greva_crm_user', JSON.stringify(u));
    setUser(u);
    return u;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('greva_crm_token');
    localStorage.removeItem('greva_crm_user');
  };

  const hasSuperAdmin = async () => {
    try {
      const { hasAdmin } = await api.auth.checkSetup();
      return hasAdmin;
    } catch {
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      setupSuperAdmin,
      login,
      logout,
      hasSuperAdmin
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
