import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken } = response.data;
        localStorage.setItem('accessToken', accessToken);

        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear tokens and redirect to login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  
  register: (data: any) =>
    api.post('/auth/register', data),
  
  logout: (userId: string) =>
    api.post('/auth/logout', { userId }),
  
  refreshToken: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
};

// Packages API
export const packagesAPI = {
  getAll: (tier?: string) =>
    api.get('/packages', { params: { tier } }),
  
  getById: (id: string) =>
    api.get(`/packages/${id}`),
  
  create: (data: any) =>
    api.post('/packages', data),
  
  update: (id: string, data: any) =>
    api.put(`/packages/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/packages/${id}`),
};

// Appointments API
export const appointmentsAPI = {
  getAll: (params?: any) =>
    api.get('/appointments', { params }),
  
  getById: (id: string) =>
    api.get(`/appointments/${id}`),
  
  create: (data: any) =>
    api.post('/appointments', data),
  
  update: (id: string, data: any) =>
    api.put(`/appointments/${id}`, data),
  
  cancel: (id: string) =>
    api.delete(`/appointments/${id}`),
};

// Questionnaires API
export const questionnairesAPI = {
  getAll: (clientId?: string) =>
    api.get('/questionnaires', { params: { clientId } }),
  
  getById: (id: string) =>
    api.get(`/questionnaires/${id}`),
  
  create: (data: any) =>
    api.post('/questionnaires', data),
  
  update: (id: string, data: any) =>
    api.put(`/questionnaires/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/questionnaires/${id}`),
};

// Results API
export const resultsAPI = {
  getAll: (clientId?: string) =>
    api.get('/results', { params: { clientId } }),
  
  getById: (id: string) =>
    api.get(`/results/${id}`),
  
  create: (data: any) =>
    api.post('/results', data),
  
  update: (id: string, data: any) =>
    api.put(`/results/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/results/${id}`),
};

// Interpretations API
export const interpretationsAPI = {
  getAll: (params?: any) =>
    api.get('/interpretations', { params }),
  
  getById: (id: string) =>
    api.get(`/interpretations/${id}`),
  
  create: (data: any) =>
    api.post('/interpretations', data),
  
  update: (id: string, data: any) =>
    api.put(`/interpretations/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/interpretations/${id}`),
  
  getAIAssist: (id: string) =>
    api.post(`/interpretations/${id}/ai-assist`),
};

// Notifications API
export const notificationsAPI = {
  getAll: (unreadOnly?: boolean) =>
    api.get('/notifications', { params: { unreadOnly } }),
  
  markAsRead: (id: string) =>
    api.put(`/notifications/${id}/read`),
  
  markAllAsRead: () =>
    api.put('/notifications/read-all'),
  
  delete: (id: string) =>
    api.delete(`/notifications/${id}`),
};

// Admin API
export const adminAPI = {
  getUsers: (params?: any) =>
    api.get('/admin/users', { params }),
  
  updateUser: (id: string, data: any) =>
    api.put(`/admin/users/${id}`, data),
  
  deleteUser: (id: string) =>
    api.delete(`/admin/users/${id}`),
  
  getAnalytics: (params?: any) =>
    api.get('/admin/analytics', { params }),
  
  getSettings: (category?: string) =>
    api.get('/admin/settings', { params: { category } }),
  
  updateSetting: (key: string, data: any) =>
    api.put(`/admin/settings/${key}`, data),
  
  getClients: (search?: string) =>
    api.get('/admin/clients', { params: { search } }),
};
