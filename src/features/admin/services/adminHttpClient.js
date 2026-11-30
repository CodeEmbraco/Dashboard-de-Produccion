import axios from 'axios';

const TOKEN_STORAGE_KEY = 'nidec_admin_token';

const resolveBaseUrl = () => {
  const raw = import.meta.env.VITE_LOCAL_BACKEND_URL || 'http://localhost:3001';
  return raw.replace(/\/api\/?$/, '').replace(/\/$/, '');
};

export const getStoredAdminToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setStoredAdminToken = (token) => {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
};

export const clearStoredAdminToken = () => {
  setStoredAdminToken(null);
};

export const adminHttpClient = axios.create({
  baseURL: resolveBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

adminHttpClient.interceptors.request.use((config) => {
  const token = getStoredAdminToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminHttpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      clearStoredAdminToken();
    }
    return Promise.reject(error);
  }
);

export const extractApiErrorMessage = (error, fallback = 'Ocurrió un error inesperado.') => {
  const backendMessage = error?.response?.data?.error || error?.response?.data?.message;
  if (backendMessage) return backendMessage;
  if (error?.code === 'ERR_NETWORK') {
    return 'No se pudo conectar con el servidor backend. Verifica que esté activo.';
  }
  return error?.message || fallback;
};

export default adminHttpClient;
