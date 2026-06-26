import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally — redirect to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Auth ──────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  me:       ()     => api.get('/auth/me'),
  logout:   ()     => api.post('/auth/logout'),
};

// ── Projects ──────────────────────────
export const projectAPI = {
  getAll:        ()         => api.get('/projects'),
  getOne:        (id)       => api.get(`/projects/${id}`),
  create:        (data)     => api.post('/projects', data),
  update:        (id, data) => api.put(`/projects/${id}`, data),
  delete:        (id)       => api.delete(`/projects/${id}`),
  join:          (code)     => api.post('/projects/join', { inviteCode: code }),
  getActivity:   (id)       => api.get(`/projects/${id}/activity`),
  removeMember:  (pid, uid) => api.delete(`/projects/${pid}/members/${uid}`),
};

// ── Tasks ─────────────────────────────
export const taskAPI = {
  create:   (data)     => api.post('/tasks', data),
  getOne:   (id)       => api.get(`/tasks/${id}`),
  update:   (id, data) => api.put(`/tasks/${id}`, data),
  reorder:  (data)     => api.put('/tasks/reorder', data),
  delete:   (id)       => api.delete(`/tasks/${id}`),
};

// ── Comments ──────────────────────────
export const commentAPI = {
  getForTask: (taskId)         => api.get(`/comments/task/${taskId}`),
  create:     (taskId, content) => api.post('/comments', { taskId, content }),
  update:     (id, content)    => api.put(`/comments/${id}`, { content }),
  delete:     (id)             => api.delete(`/comments/${id}`),
};

// ── Notifications ─────────────────────
export const notificationAPI = {
  getAll:      ()   => api.get('/notifications'),
  markRead:    (id) => api.put(`/notifications/${id}/read`),
  markAllRead: ()   => api.put('/notifications/read-all'),
  delete:      (id) => api.delete(`/notifications/${id}`),
};

// ── Users ─────────────────────────────
export const userAPI = {
  search:          (q)     => api.get(`/users/search?q=${q}`),
  updateProfile:   (data)  => api.put('/users/me', data),
  changePassword:  (data)  => api.put('/users/me/password', data),
};
