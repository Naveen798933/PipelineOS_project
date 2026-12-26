import axios from 'axios';
import { hasDemoSession } from './demoAccess';
import { demoAdapter } from './demoApi';

const env = (import.meta as any).env;
const BACKEND_URL = env.DEV ? (env.VITE_API_URL || 'http://localhost:5000/api') : '/api';

export const api = axios.create({
  baseURL: BACKEND_URL,
  withCredentials: true,
  timeout: 90000,
  headers: { 'Content-Type': 'application/json' },
});

let accessToken: string | null = null;
let refreshPromise: Promise<string> | null = null;

export const setAccessToken = (token: string | null) => { accessToken = token; };
export const getAccessToken = () => accessToken;

export const refreshAccessToken = (): Promise<string> => {
  if (hasDemoSession()) return Promise.reject(new Error('Sample session has no production token'));
  if (!refreshPromise) {
    refreshPromise = axios.post(`${BACKEND_URL}/auth/refresh`, {}, { withCredentials: true, timeout: 90000 })
      .then(response => {
        const token = response.data?.data?.accessToken;
        if (typeof token !== 'string') throw Error('Invalid session response');
        setAccessToken(token);
        return token;
      })
      .catch(error => {
        setAccessToken(null);
        window.dispatchEvent(new Event('auth:unauthorized'));
        throw error;
      })
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
};

api.interceptors.request.use(config => {
  if (hasDemoSession()) { config.adapter = demoAdapter; config.withCredentials = false; config.headers.delete('Authorization'); return config; }
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
}, undefined, { synchronous: true });

api.interceptors.response.use(response => response, async error => {
  const request = error.config;
  if (hasDemoSession() || !request || error.response?.status !== 401 || request._retry ||
      /\/auth\/(login|signup|refresh|forgot-password|reset-password)(?:$|\?)/.test(request.url || '')) {
    throw error;
  }
  request._retry = true;
  const token = await refreshAccessToken();
  request.headers.Authorization = `Bearer ${token}`;
  return api(request);
});
