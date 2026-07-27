import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api', withCredentials: true });
let getToken; let setToken;
export function configureAuth(accessor, setter) { getToken = accessor; setToken = setter; }
api.interceptors.request.use(config => { const token = getToken?.(); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
api.interceptors.response.use(r => r, async error => {
  const req = error.config;
  if (error.response?.status === 401 && !req._retry && !req.url.includes('/auth/refresh')) {
    req._retry = true;
    try { const { data } = await api.post('/auth/refresh'); setToken(data.accessToken, data.user); req.headers.Authorization = `Bearer ${data.accessToken}`; return api(req); } catch { setToken(null, null); }
  }
  return Promise.reject(error);
});
