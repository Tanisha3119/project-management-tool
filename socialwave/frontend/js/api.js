/**
 * SocialWave API Client
 * Central module for all HTTP communication with the Django backend.
 * All methods return parsed JSON or throw descriptive errors.
 */

const BASE_URL = 'http://127.0.0.1:8000/api';

/**
 * Core fetch wrapper — attaches auth token and handles errors uniformly.
 * @param {string} endpoint   - Path after /api (e.g. '/posts/')
 * @param {object} options    - fetch options (method, body, headers)
 * @param {boolean} isFormData - Set true when sending FormData (multipart)
 */
async function request(endpoint, options = {}, isFormData = false) {
  const token = localStorage.getItem('sw_token');

  const headers = { ...(options.headers || {}) };

  if (token) {
    headers['Authorization'] = `Token ${token}`;
  }

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const config = {
    ...options,
    headers,
    body: isFormData ? options.body : (options.body ? JSON.stringify(options.body) : undefined),
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, config);

  // Handle no-content responses (DELETE)
  if (response.status === 204) return null;

  const data = await response.json();

  if (!response.ok) {
    // Build a human-readable error from DRF's error format
    const message = extractErrorMessage(data);
    throw new Error(message);
  }

  return data;
}

/** Flattens DRF's nested error objects into a single readable string. */
function extractErrorMessage(data) {
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;

  const messages = [];
  for (const [key, value] of Object.entries(data)) {
    const msg = Array.isArray(value) ? value.join(' ') : String(value);
    messages.push(key === 'non_field_errors' ? msg : `${key}: ${msg}`);
  }
  return messages.join(' | ') || 'An unexpected error occurred.';
}

// ─────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────

const Auth = {
  register: (data) => request('/auth/register/', { method: 'POST', body: data }),
  login: (data) => request('/auth/login/', { method: 'POST', body: data }),
  logout: () => request('/auth/logout/', { method: 'POST' }),
  me: () => request('/auth/me/'),
  updateProfile: (formData) => request('/auth/me/', { method: 'PUT', body: formData }, true),
};

// ─────────────────────────────────────────────
// FEED & POSTS
// ─────────────────────────────────────────────

const Posts = {
  feed: (page = 1) => request(`/feed/?page=${page}`),
  list: (page = 1) => request(`/posts/?page=${page}`),
  get: (id) => request(`/posts/${id}/`),
  create: (formData) => request('/posts/', { method: 'POST', body: formData }, true),
  update: (id, formData) => request(`/posts/${id}/`, { method: 'PUT', body: formData }, true),
  delete: (id) => request(`/posts/${id}/`, { method: 'DELETE' }),
  like: (id) => request(`/posts/${id}/like/`, { method: 'POST' }),
};

// ─────────────────────────────────────────────
// COMMENTS
// ─────────────────────────────────────────────

const Comments = {
  list: (postId) => request(`/posts/${postId}/comments/`),
  create: (postId, content) => request(`/posts/${postId}/comments/`, {
    method: 'POST',
    body: { content },
  }),
  delete: (commentId) => request(`/comments/${commentId}/`, { method: 'DELETE' }),
};

// ─────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────

const Users = {
  search: (q) => request(`/users/?q=${encodeURIComponent(q)}`),
  profile: (username) => request(`/users/${username}/`),
  posts: (username, page = 1) => request(`/users/${username}/posts/?page=${page}`),
  follow: (username) => request(`/users/${username}/follow/`, { method: 'POST' }),
  followers: (username) => request(`/users/${username}/followers/`),
  following: (username) => request(`/users/${username}/following/`),
};

// ─────────────────────────────────────────────
// AUTH STATE HELPERS
// ─────────────────────────────────────────────

const AuthState = {
  getToken: () => localStorage.getItem('sw_token'),
  getUser: () => {
    const raw = localStorage.getItem('sw_user');
    return raw ? JSON.parse(raw) : null;
  },
  setSession: (token, user) => {
    localStorage.setItem('sw_token', token);
    localStorage.setItem('sw_user', JSON.stringify(user));
  },
  clearSession: () => {
    localStorage.removeItem('sw_token');
    localStorage.removeItem('sw_user');
  },
  isLoggedIn: () => !!localStorage.getItem('sw_token'),
};

export { Auth, Posts, Comments, Users, AuthState };
