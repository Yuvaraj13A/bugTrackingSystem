let memoryToken = null;

export function setMemoryToken(token) {
  memoryToken = token || null;
}

export async function apiRequest(endpoint, options = {}) {
  const headers = {
    'X-Requested-With': 'BugPilot',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = data?.details || null;
    throw error;
  }

  return data;
}

function qs(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const api = {
  auth: {
    status: () => apiRequest('/auth/status'),
    demoAccounts: () => apiRequest('/auth/demo-accounts'),
    me: () => apiRequest('/auth/me'),
    login: (body) => apiRequest('/auth/login', { method: 'POST', body }),
    demo: (userId) => apiRequest('/auth/demo', { method: 'POST', body: { userId } }),
    logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  },
  dashboard: (projectId = '', moduleId = '') => apiRequest(`/dashboard${qs({ projectId, moduleId })}`),
  reports: (params = {}) => apiRequest(`/reports${qs(params)}`),
  search: (q) => apiRequest(`/search${qs({ q })}`),
  labels: () => apiRequest('/labels'),
  issues: {
    list: (params = {}) => apiRequest(`/issues${qs(params)}`),
    get: (id) => apiRequest(`/issues/${encodeURIComponent(id)}`),
    create: (body) => apiRequest('/issues', { method: 'POST', body }),
    update: (id, body) => apiRequest(`/issues/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
    bulk: (body) => apiRequest('/issues/bulk', { method: 'POST', body }),
    remove: (id) => apiRequest(`/issues/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    addComment: (id, body) => apiRequest(`/issues/${encodeURIComponent(id)}/comments`, { method: 'POST', body: { body } }),
    editComment: (issueId, commentId, body) => apiRequest(`/issues/${encodeURIComponent(issueId)}/comments/${commentId}`, { method: 'PATCH', body: { body } }),
    deleteComment: (issueId, commentId) => apiRequest(`/issues/${encodeURIComponent(issueId)}/comments/${commentId}`, { method: 'DELETE' }),
  },
  projects: {
    list: (params = {}) => apiRequest(`/projects${qs(params)}`),
    get: (id) => apiRequest(`/projects/${id}`),
    create: (body) => apiRequest('/projects', { method: 'POST', body }),
    update: (id, body) => apiRequest(`/projects/${id}`, { method: 'PATCH', body }),
    remove: (id) => apiRequest(`/projects/${id}`, { method: 'DELETE' }),
  },
  modules: {
    list: (params = {}) => apiRequest(`/modules${qs(params)}`),
    get: (id) => apiRequest(`/modules/${id}`),
    create: (body) => apiRequest('/modules', { method: 'POST', body }),
    update: (id, body) => apiRequest(`/modules/${id}`, { method: 'PATCH', body }),
    remove: (id) => apiRequest(`/modules/${id}`, { method: 'DELETE' }),
  },
  sprints: {
    list: (params = {}) => apiRequest(`/sprints${qs(params)}`),
    create: (body) => apiRequest('/sprints', { method: 'POST', body }),
    update: (id, body) => apiRequest(`/sprints/${id}`, { method: 'PATCH', body }),
    remove: (id) => apiRequest(`/sprints/${id}`, { method: 'DELETE' }),
  },
  users: {
    list: (params = {}) => apiRequest(`/users${qs(params)}`),
    invite: (body) => apiRequest('/users/invite', { method: 'POST', body }),
    update: (id, body) => apiRequest(`/users/${id}`, { method: 'PATCH', body }),
    remove: (id) => apiRequest(`/users/${id}`, { method: 'DELETE' }),
  },
  notifications: {
    list: () => apiRequest('/notifications'),
    markRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
  },
  settings: {
    get: () => apiRequest('/settings'),
    update: (body) => apiRequest('/settings', { method: 'PATCH', body }),
  },
  roles: {
    list: () => apiRequest('/roles'),
    get: (id) => apiRequest(`/roles/${id}`),
    create: (body) => apiRequest('/roles', { method: 'POST', body }),
    update: (id, body) => apiRequest(`/roles/${id}`, { method: 'PUT', body }),
    remove: (id) => apiRequest(`/roles/${id}`, { method: 'DELETE' }),
  },
};
