import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('gp_token') || localStorage.getItem('gp_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      sessionStorage.removeItem('gp_token');
      localStorage.removeItem('gp_token');
      if (window.location.pathname !== '/login') {
        window.dispatchEvent(new CustomEvent('gp:unauthorized'));
      }
    } else if (
      error.response?.status === 403 &&
      error.response?.data?.message?.includes('Administrator permissions') &&
      window.location.pathname !== '/login'
    ) {
      window.dispatchEvent(new CustomEvent('gp:forbidden-admin'));
    }
    return Promise.reject(error);
  }
);

export default api;
