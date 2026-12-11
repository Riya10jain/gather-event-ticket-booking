const BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as Record<string, string> || {}) };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const authApi = {
  register: (body: { name: string; email: string; password: string; role?: string }) =>
    api<{ user: any; token: string }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    api<{ user: any; token: string }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
};

export const eventsApi = {
  list: () => api<{ events: any[] }>('/events'),
  search: (params: Record<string, string>) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
    return api<{ events: any[] }>(`/events/search?${q.toString()}`);
  },
  create: (body: any) => api<{ event: any }>('/events', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: number, body: any) => api<{ event: any }>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id: number) => api<{ message: string }>(`/events/${id}`, { method: 'DELETE' }),
  book: (id: number, tickets: number) => api<{ booking: any }>(`/events/${id}/book`, { method: 'POST', body: JSON.stringify({ tickets }) }),
  addSeats: (id: number, seats: number) => api<{ event: any }>(`/events/${id}/add-seats`, { method: 'POST', body: JSON.stringify({ seats }) }),
};

export const bookingsApi = {
  mine: () => api<{ bookings: any[] }>('/bookings/me'),
  cancel: (id: number) => api<{ booking: any }>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
