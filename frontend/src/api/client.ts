import { AuthResponse, BookingItem, EventItem, EventPayload, SearchFilters } from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const apiClient = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  listEvents: (token: string, includePast = false) =>
    request<EventItem[]>(`/events${includePast ? '?includePast=true' : ''}`, {}, token),

  searchEvents: (token: string, filters: Partial<SearchFilters>, includePast = false) => {
    const params = new URLSearchParams();
    if (filters.name?.trim()) params.set('name', filters.name.trim());
    if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
    if (filters.category?.trim()) params.set('category', filters.category.trim());
    if (filters.startDate?.trim()) params.set('startDate', filters.startDate.trim());
    if (filters.endDate?.trim()) params.set('endDate', filters.endDate.trim());
    if (filters.minPrice?.trim()) params.set('minPrice', filters.minPrice.trim());
    if (filters.maxPrice?.trim()) params.set('maxPrice', filters.maxPrice.trim());
    if (includePast) params.set('includePast', 'true');
    const qs = params.toString();
    return request<EventItem[]>(`/events/search${qs ? `?${qs}` : ''}`, {}, token);
  },

  createEvent: (token: string, payload: EventPayload) =>
    request<EventItem>('/events', { method: 'POST', body: JSON.stringify(payload) }, token),

  updateEvent: (token: string, id: string, payload: Partial<EventPayload>) =>
    request<EventItem>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token),

  deleteEvent: (token: string, id: string) =>
    request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token),

  bookTickets: (token: string, eventId: string, tickets: number) =>
    request<BookingItem>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    ),

  addSeats: (token: string, eventId: string, seats: number) =>
    request<EventItem>(
      `/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    ),

  myBookings: (token: string) => request<BookingItem[]>('/bookings/me', {}, token),

  cancelBooking: (token: string, bookingId: string) =>
    request<BookingItem>(`/bookings/${bookingId}/cancel`, { method: 'POST' }, token)
};
