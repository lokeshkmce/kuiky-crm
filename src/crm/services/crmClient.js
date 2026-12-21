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

crmClient.interceptors.request.use((config) => {
  config.headers['ngrok-skip-browser-warning'] = 'true';
  try {
    const raw = sessionStorage.getItem('crm_staff_session_v1');
    if (raw) {
      const { token } = JSON.parse(raw);
      // Only send real JWT tokens (skip local placeholder tokens)
      if (token && !String(token).startsWith('static-crm-jwt-')) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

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
