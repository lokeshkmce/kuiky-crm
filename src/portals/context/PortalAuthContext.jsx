import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { ADMIN_DEMO_CREDS, SELLER_DEMO_CREDS } from '../data/mockPortalData';
import { loginApi } from '../../crm/services/kuikyApi';
import { extractApiError } from '../../crm/services/crmClient';

const ADMIN_KEY = 'kuiky_demo_admin_session_v1';
const SELLER_KEY = 'kuiky_demo_seller_session_v1';

const PortalAuthContext = createContext(null);

function readSession(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Real JWT authentication against POST /kukiy/m/auth/login/ ({ identifier, password })
 * with strictly separated Admin & Seller sessions + optional preview mode fallback.
 */
export function PortalAuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(() => readSession(ADMIN_KEY));
  const [sellerUser, setSellerUser] = useState(() => readSession(SELLER_KEY));

  const loginAdmin = useCallback(async (identifier, password, preview = false) => {
    if (preview) {
      const user = {
        email: ADMIN_DEMO_CREDS.email,
        name: ADMIN_DEMO_CREDS.name,
        role: 'admin',
        isRealJwt: false,
        loggedInAt: new Date().toISOString(),
      };
      sessionStorage.setItem(ADMIN_KEY, JSON.stringify(user));
      setAdminUser(user);
      return { ok: true, user };
    }

    try {
      const res = await loginApi(identifier, password);
      if (!res.accessToken) {
        return { ok: false, error: 'Server did not return a JWT access token.' };
      }
      const user = {
        id: res.user.id,
        email: res.user.email,
        name: res.user.name,
        phone: res.user.phone,
        role: 'admin',
        backendRole: res.user.backendRole,
        token: res.accessToken,
        refreshToken: res.refreshToken,
        isRealJwt: true,
        loggedInAt: new Date().toISOString(),
      };
      sessionStorage.setItem(ADMIN_KEY, JSON.stringify(user));
      setAdminUser(user);
      return { ok: true, user };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Invalid mobile / email or password.') };
    }
  }, []);

  const logoutAdmin = useCallback(() => {
    sessionStorage.removeItem(ADMIN_KEY);
    setAdminUser(null);
  }, []);

  const loginSeller = useCallback(async (identifier, password, preview = false) => {
    if (preview) {
      const user = {
        sellerId: SELLER_DEMO_CREDS.sellerId,
        email: SELLER_DEMO_CREDS.email,
        name: SELLER_DEMO_CREDS.name,
        storeName: SELLER_DEMO_CREDS.storeName,
        role: 'seller',
        isRealJwt: false,
        loggedInAt: new Date().toISOString(),
      };
      sessionStorage.setItem(SELLER_KEY, JSON.stringify(user));
      setSellerUser(user);
      return { ok: true, user };
    }

    try {
      const res = await loginApi(identifier, password);
      if (!res.accessToken) {
        return { ok: false, error: 'Server did not return a JWT access token.' };
      }
      const user = {
        id: res.user.id,
        sellerId: res.user.sellerId || 1,
        email: res.user.email,
        name: res.user.name,
        phone: res.user.phone,
        storeName: res.user.storeName || SELLER_DEMO_CREDS.storeName,
        role: 'seller',
        backendRole: res.user.backendRole,
        token: res.accessToken,
        refreshToken: res.refreshToken,
        isRealJwt: true,
        loggedInAt: new Date().toISOString(),
      };
      sessionStorage.setItem(SELLER_KEY, JSON.stringify(user));
      setSellerUser(user);
      return { ok: true, user };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Invalid mobile / email or password.') };
    }
  }, []);

  const logoutSeller = useCallback(() => {
    sessionStorage.removeItem(SELLER_KEY);
    setSellerUser(null);
  }, []);

  const value = useMemo(
    () => ({ adminUser, sellerUser, loginAdmin, logoutAdmin, loginSeller, logoutSeller }),
    [adminUser, sellerUser, loginAdmin, logoutAdmin, loginSeller, logoutSeller]
  );

  return <PortalAuthContext.Provider value={value}>{children}</PortalAuthContext.Provider>;
}

export function usePortalAuth() {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) throw new Error('usePortalAuth must be used inside PortalAuthProvider');
  return ctx;
}
