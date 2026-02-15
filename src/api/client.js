const API = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('greva_crm_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || res.statusText || 'Request failed');
  }
  return data;
}

export const api = {
  auth: {
    checkSetup: () => request('/auth/check-setup'),
    setup: (name, username, password) =>
      request('/auth/setup', {
        method: 'POST',
        body: JSON.stringify({ name, username, password })
      }),
    login: (username, password) =>
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      }),
    me: () => request('/auth/me')
  },
  agents: {
    list: () => request('/agents'),
    create: (name, username, password) =>
      request('/agents', {
        method: 'POST',
        body: JSON.stringify({ name, username, password })
      })
  },
  leads: {
    list: () => request('/leads'),
    get: (id) => request(`/leads/${id}`),
    create: (data) =>
      request('/leads', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    bulk: (rows) =>
      request('/leads/bulk', {
        method: 'POST',
        body: JSON.stringify(rows)
      }),
    update: (id, data) =>
      request(`/leads/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data)
      }),
    delete: (id) => request(`/leads/${id}`, { method: 'DELETE' })
  },
  settings: {
    changePassword: (currentPassword, newPassword) =>
      request('/settings/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      }),
    changeUsername: (newUsername) =>
      request('/settings/change-username', {
        method: 'POST',
        body: JSON.stringify({ newUsername })
      }),
    addAdmin: (name, username, password) =>
      request('/settings/add-admin', {
        method: 'POST',
        body: JSON.stringify({ name, username, password })
      })
  },
  activities: {
    list: (params = {}) => {
      const p = Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ''));
      const q = new URLSearchParams(p).toString();
      return request(`/activities${q ? '?' + q : ''}`);
    },
    forLead: (leadId) => request(`/activities/lead/${leadId}`),
    addDisposition: (leadId, disposition) =>
      request('/activities/disposition', {
        method: 'POST',
        body: JSON.stringify({ leadId, disposition })
      })
  },
  attachments: {
    list: (leadId) => request(`/attachments/lead/${leadId}`),
    get: (id) => request(`/attachments/${id}`),
    add: (leadId, filename, dataBase64) =>
      request('/attachments', {
        method: 'POST',
        body: JSON.stringify({ leadId, filename, dataBase64 })
      })
  }
};
