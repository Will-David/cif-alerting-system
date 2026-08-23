// CIF Alerting System – Client API centralisé
// Tous les appels passent par ce module (contrat FRONTEND-CONTRACT.md)

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw { status: res.status, ...data };
  return data;
}

export const api = {
  // Dashboard
  dashboard: {
    get: () => request('/dashboard'),
  },

  // Clients
  clients: {
    list: (params) => request(`/clients?${new URLSearchParams(params)}`),
    get: (id) => request(`/clients/${id}`),
    create: (data) => request('/clients', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  },

  // Transactions
  transactions: {
    list: (params) => request(`/transactions?${new URLSearchParams(params)}`),
    get: (id) => request(`/transactions/${id}`),
    create: (data) => request('/transactions', { method: 'POST', body: JSON.stringify(data) }),
    listByClient: (clientId) => request(`/transactions/client/${clientId}`),
  },

  // Alerts
  alerts: {
    list: (params) => request(`/alerts?${new URLSearchParams(params)}`),
    get: (id) => request(`/alerts/${id}`),
    validate: (id, notes) =>
      request(`/alerts/${id}/validate`, {
        method: 'PUT',
        body: JSON.stringify({ notes }),
      }),
    reject: (id, reason) =>
      request(`/alerts/${id}/reject`, {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      }),
    stats: () => request('/alerts/stats'),
  },

  // Declarations
  declarations: {
    list: (params) => request(`/declarations?${new URLSearchParams(params)}`),
    get: (id) => request(`/declarations/${id}`),
    update: (id, data) =>
      request(`/declarations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    submit: (id) => request(`/declarations/${id}/submit`, { method: 'POST' }),
  },

  // Sanctions
  sanctions: {
    list: (params) => request(`/sanctions?${new URLSearchParams(params)}`),
    check: (name) => request(`/sanctions/check/${encodeURIComponent(name)}`),
  },
};
