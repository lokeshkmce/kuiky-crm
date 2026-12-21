import axios from 'axios';

export const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || 'https://kebab-grout-recoil.ngrok-free.dev'
).replace(/\/+$/, '');

export const API_PATH = `/${(import.meta.env.VITE_API_PATH || '/kukiy/').replace(/^\/+|\/+$/g, '')}/`;

export const CRM_API_BASE = `${API_ORIGIN}${API_PATH}`;

/**
 * Resolves relative Django media URLs (e.g. /media/product_images/foo.jpg)
 * against the configured API origin.
 */
export function resolveMediaUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

export const crmClient = axios.create({
  baseURL: CRM_API_BASE,
  timeout: 20000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

function readActiveRealSession() {
  for (const key of ['crm_staff_session_v1', 'kuiky_demo_admin_session_v1', 'kuiky_demo_seller_session_v1']) {
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const token = parsed?.token || parsed?.accessToken;
      if (token && !String(token).startsWith('static-crm-jwt-')) {
        return { key, parsed, token, refreshToken: parsed?.refreshToken || null };
      }
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

// Legacy /kukiy/ endpoints use DRF's default SimpleJWT which rejects custom /kukiy/m/ tokens
// with "Token contained no recognizable user identification".
function isLegacyPublicEndpoint(url = '') {
  const clean = String(url).replace(/^\/+/, '');
  return (
    !clean.startsWith('m/') &&
    !clean.startsWith('find') &&
    !clean.startsWith('profiles/')
  );
}

crmClient.interceptors.request.use((config) => {
  config.headers['ngrok-skip-browser-warning'] = 'true';
  if (isLegacyPublicEndpoint(config.url)) {
    delete config.headers.Authorization;
    return config;
  }
  const active = readActiveRealSession();
  if (active?.token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${active.token}`;
  }
  return config;
});

let refreshPromise = null;

crmClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config;
    const status = error?.response?.status;
    const isAuthCall = /\/auth\/(login|refresh)|\/login\/|\/token\/refresh\//.test(original?.url || '');

    if (status === 401 && original && !original._retried && !isAuthCall) {
      const active = readActiveRealSession();
      if (active?.refreshToken) {
        original._retried = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(
                `${CRM_API_BASE}m/auth/refresh/`,
                { refresh_token: active.refreshToken, refresh: active.refreshToken },
                { headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' } }
              )
              .then((res) => {
                const newAccess =
                  res.data?.access_token || res.data?.access || res.data?.token || null;
                if (newAccess) {
                  const updated = { ...active.parsed, token: newAccess, accessToken: newAccess };
                  sessionStorage.setItem(active.key, JSON.stringify(updated));
                }
                refreshPromise = null;
                return newAccess;
              })
              .catch((err) => {
                refreshPromise = null;
                throw err;
              });
          }
          const newToken = await refreshPromise;
          if (newToken) {
            original.headers.Authorization = `Bearer ${newToken}`;
            return crmClient(original);
          }
        } catch {
          // refresh failed — let caller receive original 401
        }
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(err, fallback = 'Request failed') {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.length < 220 && !data.trim().startsWith('<')) return data;
  if (data?.detail) return String(data.detail);
  if (data?.error) return String(data.error);
  if (data?.message) return String(data.message);
  if (err?.response?.status) return `HTTP ${err.response.status}`;
  return err?.message || fallback;
}

export default crmClient;
