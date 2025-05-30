import axios from 'axios';
import { getCookie, deleteCookie } from 'cookies-next';
import { ApiResponse, LoginRequest, RegisterRequest, User, EventType, Booking, CreateEventTypeRequest, CreateBookingRequest, GoogleLoginResponse, GoogleCallbackResponse } from '@/types/api';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true
});
console.log();
// Add token to requests if it exists
api.interceptors.request.use((config) => {
  // Always get the latest token from cookie
  const token = getCookie('token');
  console.log('API Request Interceptor - Current Token:', token);
  
  if (token) {
    // Clear any existing Authorization header
    delete config.headers.Authorization;
    // Set new Authorization header with latest token
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

// Add response interceptor to handle token errors
api.interceptors.response.use(
  (response) => {
    // Log successful responses for debugging
    console.log('API Response:', response.config.url, response.status);
    return response;
  },
  (error) => {
    console.log('API Error:', error.config?.url, error.response?.status);
    if (error.response?.status === 401) {
      console.log('API Response Interceptor - Unauthorized');
      // Only redirect to login if we're not already on the login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (data: LoginRequest): Promise<ApiResponse<{ token: string; user: User }>> => {
    console.log('API Request:', { url: '/login', method: 'POST', data });
    const response = await api.post('/login', data);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<ApiResponse<{ token: string; user: User }>> => {
    console.log('API Request:', { url: '/register', method: 'POST', data });
    const response = await api.post('/register', data);
    return response.data;
  },

  logout: async (): Promise<void> => {
    console.log('API Request:', { url: '/logout', method: 'POST' });
    const response = await api.post('/logout');
    return response.data;
  },
  // logout: async (): Promise<void> => {
  //   await api.post('/logout');
  //   localStorage.removeItem('token');
  // },

  getUser: async (): Promise<ApiResponse<User>> => {
    console.log('API Request: Getting user data');
    const response = await api.get('/user');
    console.log('API Response: User data', response.data);
    return response.data;
  },

  // Google login
  googleLogin: async (): Promise<ApiResponse<GoogleLoginResponse>> => {
    const response = await api.get('/auth/google', { baseURL: process.env.NEXT_PUBLIC_WEB_URL || 'http://localhost/' });
    return response.data;
  },

  // Google callback
  googleCallback: async (params: { code: string; state: string }): Promise<ApiResponse<GoogleCallbackResponse>> => {
    const response = await api.get('/auth/google/callback', { params, baseURL: process.env.NEXT_PUBLIC_WEB_URL || 'http://localhost/' });
    return response.data;
  },
};

// Event Type API
export const eventTypeApi = {
  getAll: async (): Promise<ApiResponse<EventType[]>> => {
    console.log('API Request:', { url: '/event-types', method: 'GET' });
    const response = await api.get('/event-types');
    return response.data;
  },

  getBySlug: async (slug: string): Promise<ApiResponse<EventType>> => {
    console.log('API Request:', { url: `/event-types/slug/${slug}`, method: 'GET' });
    const response = await api.get(`/event-types/slug/${slug}`);
    return response.data;
  },

  getOne: async (id: number): Promise<ApiResponse<EventType>> => {
    const response = await api.get(`/event-types/${id}`);
    return response.data;
  },

  create: async (data: CreateEventTypeRequest): Promise<ApiResponse<EventType>> => {
    console.log('API Request:', { url: '/event-types', method: 'POST', data });
    const response = await api.post('/event-types', data);
    return response.data;
  },

  update: async (id: number, data: Partial<CreateEventTypeRequest>): Promise<ApiResponse<EventType>> => {
    console.log('API Request:', { url: `/event-types/${id}`, method: 'PUT', data });
    const response = await api.put(`/event-types/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    console.log('API Request:', { url: `/event-types/${id}`, method: 'DELETE' });
    await api.delete(`/event-types/${id}`);
  },
};

// Booking API
export const bookingApi = {
  getAll: async (): Promise<ApiResponse<Booking[]>> => {
    console.log('API Request:', { url: '/bookings', method: 'GET' });
    const response = await api.get('/bookings');
    return response.data;
  },

  getByEventTypeAndDate: async (eventTypeId: number, date: string): Promise<ApiResponse<Booking[]>> => {
    console.log('API Request:', { url: `/bookings/event-type/${eventTypeId}/date/${date}`, method: 'GET' });
    const response = await api.get(`/bookings/event-type/${eventTypeId}/date/${date}`);
    return response.data;
  },

  getOne: async (id: number): Promise<ApiResponse<Booking>> => {
    const response = await api.get(`/bookings/${id}`);
    return response.data;
  },

  create: async (data: CreateBookingRequest): Promise<ApiResponse<Booking>> => {
    console.log('API Request:', { url: '/bookings', method: 'POST', data });
    const response = await api.post('/bookings', data);
    return response.data;
  },

  update: async (id: number, data: { status: 'confirmed' | 'cancelled' | 'rescheduled' }): Promise<ApiResponse<Booking>> => {
    console.log('API Request:', { url: `/bookings/${id}`, method: 'PUT', data });
    const response = await api.put(`/bookings/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    console.log('API Request:', { url: `/bookings/${id}`, method: 'DELETE' });
    await api.delete(`/bookings/${id}`);
  },
};

// Availability API
export const availabilityApi = {
  get: async (): Promise<ApiResponse<{
    id: number;
    user_id: number;
    weekly: Array<{
      day: number;
      available: boolean;
      ranges: Array<{ start: string; end: string }>;
    }>;
    date_specific: Array<{
      date: string;
      ranges: Array<{ start: string; end: string }>;
    }>;
    holidays: string[];
    timezone: string;
    created_at: string;
    updated_at: string;
  }>> => {
    const response = await api.get('/availabilities');
    console.log('API Response:', response);
    return response.data;
  },

  update: async (data: {
    weekly: Array<{
      day: number;
      available: boolean;
      ranges: Array<{ start: string; end: string }>;
    }>;
    date_specific: Array<{
      date: string;
      ranges: Array<{ start: string; end: string }>;
    }>;
    holidays: string[];
    timezone: string;
  }): Promise<ApiResponse<void>> => {
    const response = await api.post('/availabilities', data);
    console.log('Update Response:', response);
    return response.data;
  },
};

export default api; 