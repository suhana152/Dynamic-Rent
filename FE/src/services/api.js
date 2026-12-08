import axios from 'axios';

export const USER_STORAGE_KEY = 'dr_current_user';

export function getStoredUser() {
  for (const store of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = store.getItem(USER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.token) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
  }
  return null;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  timeout: 45000,
});

api.interceptors.request.use((config) => {
  const url = config.url || '';
  const isAuthCall = url.startsWith('/auth/login') || url.startsWith('/auth/register');
  if (!isAuthCall) {
    const user = getStoredUser();
    if (user?.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthCall = url.startsWith('/auth/login') || url.startsWith('/auth/register');

    if (status === 401 && !isAuthCall && getStoredUser()) {
      window.dispatchEvent(new CustomEvent('dr:unauthorized'));
    }

    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED' || !error.response
        ? 'Cannot reach the server. Please check that the backend is running and try again.'
        : error.message || `Request failed (${status || 'error'})`);

    const normalized = new Error(message);
    normalized.status = status;
    return Promise.reject(normalized);
  }
);

export default api;
