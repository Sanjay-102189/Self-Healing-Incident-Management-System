const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('shims_token') : null);

const headers = (extra = {}) => ({
    'Content-Type': 'application/json',
    ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    ...extra,
});

const handle = async (res) => {
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
};

// Auth
export const authAPI = {
    register: (body) => fetch(`${API_BASE}/api/auth/register`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }).then(handle),
    login: (body) => fetch(`${API_BASE}/api/auth/login`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }).then(handle),
    me: () => fetch(`${API_BASE}/api/auth/me`, { headers: headers() }).then(handle),
};

// Incidents
export const incidentsAPI = {
    list: (params = {}) => {
        const q = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));
        return fetch(`${API_BASE}/api/incidents?${q}`, { headers: headers() }).then(handle);
    },
    get: (id) => fetch(`${API_BASE}/api/incidents/${id}`, { headers: headers() }).then(handle),
    create: (body) => fetch(`${API_BASE}/api/incidents`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }).then(handle),
    update: (id, body) => fetch(`${API_BASE}/api/incidents/${id}`, { method: 'PATCH', headers: headers(), body: JSON.stringify(body) }).then(handle),
    retryHeal: (id) => fetch(`${API_BASE}/api/incidents/${id}/retry-heal`, { method: 'POST', headers: headers() }).then(handle),
    addComment: (id, content) => fetch(`${API_BASE}/api/incidents/${id}/comments`, { method: 'POST', headers: headers(), body: JSON.stringify({ content }) }).then(handle),
};

// Rules
export const rulesAPI = {
    list: () => fetch(`${API_BASE}/api/rules`, { headers: headers() }).then(handle),
    create: (body) => fetch(`${API_BASE}/api/rules`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }).then(handle),
    update: (id, body) => fetch(`${API_BASE}/api/rules/${id}`, { method: 'PATCH', headers: headers(), body: JSON.stringify(body) }).then(handle),
    delete: (id) => fetch(`${API_BASE}/api/rules/${id}`, { method: 'DELETE', headers: headers() }).then(handle),
};

// Analytics
export const analyticsAPI = {
    dashboard: () => fetch(`${API_BASE}/api/analytics/dashboard`, { headers: headers() }).then(handle),
    logs: (params = {}) => {
        const q = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));
        return fetch(`${API_BASE}/api/analytics/logs?${q}`, { headers: headers() }).then(handle);
    },
    users: () => fetch(`${API_BASE}/api/analytics/users`, { headers: headers() }).then(handle),
};
