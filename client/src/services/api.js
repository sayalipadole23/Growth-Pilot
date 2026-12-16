import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('workspace_ai_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthRoute = error.config?.url?.includes('/auth/login');
      if (!isAuthRoute) {
        localStorage.removeItem('workspace_ai_token');
        localStorage.removeItem('workspace_ai_user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
  getIntegrationStatus: () => api.get('/auth/status'),
};

export const usersAPI = {
  list: (params) => api.get('/users', { params }),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  remove: (id) => api.delete(`/users/${id}`),
};

export const dashboardAPI = {
  getOverview: () => api.get('/dashboard/overview'),
  getActivities: (params) => api.get('/dashboard/activities', { params }),
};

export const projectsAPI = {
  list: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  remove: (id) => api.delete(`/projects/${id}`),
  addNote: (id, data) => api.post(`/projects/${id}/notes`, data),
  getFolderTree: (params) => api.get('/projects/folders/tree', { params }),
  uploadFiles: (id, formData) =>
    api.post(`/projects/${id}/files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteFile: (projectId, fileId) => api.delete(`/projects/${projectId}/files/${fileId}`),
};

export const adminUploadsAPI = {
  getFolders: (params) => api.get('/admin-uploads/folders', { params }),
  createFolder: (data) => api.post('/admin-uploads/folders', data),
  listFiles: (params) => api.get('/admin-uploads', { params }),
  uploadFiles: (formData) =>
    api.post('/admin-uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateFile: (id, data) => api.put(`/admin-uploads/${id}`, data),
  moveFile: (id, data) => api.put(`/admin-uploads/${id}/move`, data),
  shareFile: (id, data) => api.put(`/admin-uploads/${id}/share`, data),
  removeFile: (id) => api.delete(`/admin-uploads/${id}`),
};

export const clientsAPI = {
  list: (params) => api.get('/clients', { params }),
  getById: (id) => api.get(`/clients/${id}`),
  create: (formData) =>
    api.post('/clients', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, data) => api.put(`/clients/${id}`, data),
  remove: (id) => api.delete(`/clients/${id}`),
  uploadFiles: (id, formData) =>
    api.post(`/clients/${id}/files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteFile: (clientId, fileId) => api.delete(`/clients/${clientId}/files/${fileId}`),
  addNote: (id, data) => api.post(`/clients/${id}/notes`, data),
  addFeedback: (id, data) => api.post(`/clients/${id}/feedback`, data),
  createRequirement: (clientId, data) => api.post(`/clients/${clientId}/requirements`, data),
  updateRequirement: (reqId, data) => api.put(`/clients/requirements/${reqId}`, data),
  deleteRequirement: (reqId) => api.delete(`/clients/requirements/${reqId}`),
};

export const aiAPI = {
  listConversations: () => api.get('/ai/conversations'),
  getConversation: (id) => api.get(`/ai/conversations/${id}`),
  createConversation: (data) => api.post('/ai/conversations', data),
  deleteConversation: (id) => api.delete(`/ai/conversations/${id}`),
  generateTopic: (data) => api.post('/ai/generate', data),
  analyzeVideo: (formData) =>
    api.post('/ai/analyze-video', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  regenerate: (conversationId, data) =>
    api.post(`/ai/conversations/${conversationId}/regenerate`, data),
  saveIdea: (data) => api.post('/ai/ideas', data),
  listIdeas: (params) => api.get('/ai/ideas', { params }),
  deleteIdea: (id) => api.delete(`/ai/ideas/${id}`),
};

export const reportsAPI = {
  getMonthly: (params) => api.get('/reports/monthly', { params }),
};

export const searchAPI = {
  global: (q) => api.get('/search', { params: { q } }),
};

export const notificationsAPI = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  sendAnnouncement: (data) => api.post('/notifications/announcement', data),
};

export default api;
