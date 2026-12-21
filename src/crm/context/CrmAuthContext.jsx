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
    user: DEFAULT_DEMO_USER,
    loggedInAt: new Date().toISOString(),
  };
}

export function CrmAuthProvider({ children }) {
  const [session, setSession] = useState(loadInitialSession);

  const login = useCallback((staffUser) => {
    const next = {
      token: `static-crm-jwt-${staffUser.id}-${Date.now()}`,
      user: {
        id: staffUser.id,
        username: staffUser.username,
        full_name: staffUser.full_name,
        email: staffUser.email,
        role_code: staffUser.role_code,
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
    const nextUser = matched
      ? {
          id: matched.id,
          username: matched.username,
          full_name: matched.full_name,
          email: matched.email,
          role_code: matched.role_code,
        }
      : {
          ...DEFAULT_DEMO_USER,
          role_code: roleCode,
        };
    login(nextUser);
  }, [login]);

  const role = session?.user ? ROLE_MAP[session.user.role_code] : null;

  const can = useCallback(
    (perm) => (session?.user ? hasPermission(session.user.role_code, perm) : false),
    [session]
  );

  const shouldMaskPii = useMemo(() => {
    const code = session?.user?.role_code;
    return code === 'finance_manager';
  }, [session]);

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      role,
      isAuthenticated: Boolean(session?.user),
      login,
      logout,
      switchRole,
      can,
      shouldMaskPii,
    }),
    [session, role, login, logout, switchRole, can, shouldMaskPii]
  );

  return <CrmAuthContext.Provider value={value}>{children}</CrmAuthContext.Provider>;
}

export function useCrmAuth() {
  const ctx = useContext(CrmAuthContext);
  if (!ctx) throw new Error('useCrmAuth must be used within CrmAuthProvider');
  return ctx;
}
