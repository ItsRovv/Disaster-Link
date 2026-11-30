// Thin client for the DisasterLink API (see /server).
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'disasterlink.token';

export const tokenStore = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(token) {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* storage unavailable */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
  },
};

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the DisasterLink API. Is the server running?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  bootstrap: () => request('/bootstrap'),
  health: () => request('/health'),

  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  register: (details) => request('/auth/register', { method: 'POST', body: details }),
  me: () => request('/auth/me'),

  createReport: (report) => request('/reports', { method: 'POST', body: report }),
  updateReportStatus: (id, status) =>
    request(`/reports/${id}/status`, { method: 'PATCH', body: { status } }),
  voteReport: (id) => request(`/reports/${id}/vote`, { method: 'POST', body: {} }),

  createAnnouncement: (announcement) =>
    request('/announcements', { method: 'POST', body: announcement }),
};
