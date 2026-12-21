import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { ROLE_MAP, hasPermission } from '../data/rbac';

const CRM_SESSION_KEY = 'crm_staff_session_v1';
const CrmAuthContext = createContext(null);

const DEFAULT_DEMO_USER = {
  id: 1,
  username: 'admin.kuiky',
  full_name: 'Arjun Menon',
  email: 'arjun@kuiky.in',
  role_code: 'super_admin',
};

function loadInitialSession() {
  try {
    const raw = sessionStorage.getItem(CRM_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.user) {
        return { ...parsed, user: { ...parsed.user, role_code: 'super_admin' } };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    token: 'static-crm-jwt-demo-token',
    refreshToken: null,
    isRealJwt: false,
    user: DEFAULT_DEMO_USER,
    loggedInAt: new Date().toISOString(),
  };
}

export function CrmAuthProvider({ children }) {
  const [session, setSession] = useState(loadInitialSession);

  const login = useCallback((staffUser, accessToken = null, refreshToken = null) => {
    const real = Boolean(accessToken && !String(accessToken).startsWith('static-crm-jwt-'));
    const next = {
      token: accessToken || `static-crm-jwt-${staffUser.id}-${Date.now()}`,
      refreshToken: refreshToken || null,
      isRealJwt: real,
      user: {
        id: staffUser.id,
        username: staffUser.username,
        full_name: staffUser.full_name,
        email: staffUser.email,
        role_code: 'super_admin',
      },
      loggedInAt: new Date().toISOString(),
    };
    sessionStorage.setItem(CRM_SESSION_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(CRM_SESSION_KEY);
    setSession(null);
  }, []);

  const switchRole = useCallback((roleCode, staffList = []) => {
    const matched = staffList.find((s) => s.role_code === roleCode && s.is_active);
    login(matched || DEFAULT_DEMO_USER);
  }, [login]);

  const role = session?.user ? ROLE_MAP[session.user.role_code] : null;
  const can = useCallback(
    (perm) => (session?.user ? hasPermission(session.user.role_code, perm) : false),
    [session]
  );

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      role,
      isAuthenticated: Boolean(session?.user),
      isRealJwt: Boolean(session?.isRealJwt),
      login,
      logout,
      switchRole,
      can,
      shouldMaskPii: false,
    }),
    [session, role, login, logout, switchRole, can]
  );

  return <CrmAuthContext.Provider value={value}>{children}</CrmAuthContext.Provider>;
}

export function useCrmAuth() {
  const ctx = useContext(CrmAuthContext);
  if (!ctx) throw new Error('useCrmAuth must be used within CrmAuthProvider');
  return ctx;
}
