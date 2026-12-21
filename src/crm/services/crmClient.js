import axios from 'axios';

/**
 * Ready-to-wire Axios client targeting /kukiy/crm/ on the Django backend.
 * In static demo mode, UI pages consume CrmStoreContext (localStorage-persisted).
 * Swap to live APIs by pointing VITE_API_BASE_URL to your backend origin.
 */
export const CRM_API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'https://api.codingboss.in'}/kukiy/crm/`;

export const crmClient = axios.create({
  baseURL: CRM_API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

crmClient.interceptors.request.use((config) => {
  try {
    const raw = sessionStorage.getItem('crm_staff_session_v1');
    if (raw) {
      const { token } = JSON.parse(raw);
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage read error
  }
  return config;
});

export default crmClient;
