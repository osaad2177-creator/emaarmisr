import axios from 'axios';
import { auth } from '../config/firebase';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_BASE });

// Attach Firebase token to every request
api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  res => res.data,
  err => Promise.reject(err.response?.data || err)
);

export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
};

export const ticketsApi = {
  getAll: (params) => api.get('/tickets', { params }),
  getById: (id) => api.get(`/tickets/${id}`),
  create: (data) => api.post('/tickets', data),
  update: (id, data) => api.put(`/tickets/${id}`, data),
  updateStatus: (id, status, note) => api.patch(`/tickets/${id}/status`, { status, note }),
  addComment: (id, data) => api.post(`/tickets/${id}/comments`, data),
  delete: (id) => api.delete(`/tickets/${id}`),
  getStats: () => api.get('/tickets/stats/summary'),
};

export const storesApi = {
  getAll: (params) => api.get('/stores', { params }),
  getById: (id) => api.get(`/stores/${id}`),
  create: (data) => api.post('/stores', data),
  update: (id, data) => api.put(`/stores/${id}`, data),
  delete: (id) => api.delete(`/stores/${id}`),
  getQR: (id) => api.get(`/stores/${id}/qr`),
};

export const contactsApi = {
  getAll: (params) => api.get('/contacts', { params }),
  create: (data) => api.post('/contacts', data),
  update: (id, data) => api.put(`/contacts/${id}`, data),
  delete: (id) => api.delete(`/contacts/${id}`),
};

export const reportsApi = {
  getAll: () => api.get('/reports'),
  submitDaily: (data) => api.post('/reports/daily', data),
  getWeekly: (params) => api.get('/reports/weekly', { params }),
  exportPDF: (data) => api.post('/reports/export/pdf', data, { responseType: 'blob' }),
};

export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/mark-all-read'),
};

export const authApi = {
  me: () => api.get('/auth/me'),
  createUser: (data) => api.post('/auth/create-user', data),
  getUsers: () => api.get('/auth/users'),
  updateUser: (uid, data) => api.put(`/auth/users/${uid}`, data),
  deleteUser: (uid) => api.delete(`/auth/users/${uid}`),
};

export const uploadApi = {
  uploadImages: (formData) => api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

export default api;
