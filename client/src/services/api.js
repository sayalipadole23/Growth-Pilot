import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gp_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('gp_token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/prototype') {
        window.dispatchEvent(new CustomEvent('gp:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
