import axios from 'axios';
import { getCookie, deleteCookie, setCookie } from 'cookies-next';
import { ApiResponse, LoginRequest, RegisterRequest, User, EventType, Booking, CreateEventTypeRequest, CreateBookingRequest, GoogleLoginResponse, GoogleCallbackResponse } from '@/types/api';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: false,
  timeout: 60000 // Increase default timeout to 60 seconds
});

const publicApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: false,
  timeout: 60000
});

// Add token to requests if it exists
api.interceptors.request.use((config) => {
  // Always get the latest token from cookie
  const token = getCookie('token');
  const allCookies = document.cookie;
  
  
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
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // If error is 401 and we haven't retried yet
    // if (error.response?.status === 401 && !originalRequest._retry) {
    //   originalRequest._retry = true;
      
    //   try {
    //     // Try to refresh token
    //     const response = await api.post('/auth/refresh');
    //     const { token } = response.data;
        
    //     // Update token in cookie
    //     setCookie('token', token, { 
    //       maxAge: 60 * 60 * 24 * 7, // 7 days
    //       path: '/',
    //       secure: process.env.NODE_ENV === 'production',
    //       sameSite: 'lax'
    //     });
        
    //     // Retry original request with new token
    //     originalRequest.headers.Authorization = `Bearer ${token}`;
    //     return api(originalRequest);
    //   } catch (refreshError) {
    //     // If refresh fails, redirect to login
    //     if (!window.location.pathname.includes('/login')) {
    //       window.location.href = '/login';
    //     }
    //     return Promise.reject(refreshError);
    //   }
    // }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (data: LoginRequest): Promise<ApiResponse<{ token: string; user: User }>> => {
    const response = await api.post('/login', data);
    const result = response.data as ApiResponse<{ token: string; user: User }>; 
    // Lưu role vào cookie để middleware có thể đọc khi SSR
    try {
      const token = (result as any)?.data?.token;
      const role = (result as any)?.data?.user?.role as string | undefined;
      if (token) {
        setCookie('token', token, {
          maxAge: 60 * 60 * 24 * 7,
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
        });
      }
      if (role) {
        setCookie('role', role, {
          maxAge: 60 * 60 * 24 * 7,
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
        });
      }
    } catch {}
    return result;
  },

  register: async (data: RegisterRequest): Promise<ApiResponse<{ token: string; user: User }>> => {
    const response = await api.post('/register', data);
    return response.data;
  },

  logout: async (): Promise<void> => {
    const response = await api.post('/logout');
    
    // Clear all auth data
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('returnUrl');
    localStorage.removeItem('isLinkingGoogle');
    localStorage.removeItem('role');
    
    // Clear cookies
    deleteCookie('token');
    deleteCookie('user');
    deleteCookie('role');
    
    return response.data;
  },

  getUser: async (): Promise<ApiResponse<User>> => {
    const response = await api.get('/user');
    return response.data;
  },

  updateProfile: async (formData: FormData) => {
    try {
      const response = await api.post('/profile/update', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response;
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  },

  // Google login
  googleLogin: async (): Promise<ApiResponse<GoogleLoginResponse>> => {
    try {
      const response = await api.get('/auth/google/redirect');
      return response.data;
    } catch (error) {
      console.error('Google login error:', error);
      throw error;
    }
  },

  // Google callback
  googleCallback: async (params: { code: string; state?: string }): Promise<ApiResponse<GoogleCallbackResponse>> => {
    try {
      const response = await api.get('/auth/google/callback', { params });
      return response.data;
    } catch (error) {
      console.error('Google callback error:', error);
      throw error;
    }
  },

  finalizeGoogleLinking: async (data: { code: string; state?: string }): Promise<ApiResponse<GoogleCallbackResponse>> => {
    try {
      // This should be an authenticated POST request to the new backend endpoint
      const response = await api.post('/auth/google/link/callback', data);
      return response.data;
    } catch (error) {
      console.error('Finalize Google Linking error:', error);
      throw error;
    }
  },
  
  // Update Google information
  updateGoogleInfo: async (data: { google_id: string; avatar?: string }): Promise<ApiResponse<User>> => {
    const response = await api.post('/user/google-info', data);
    return response.data;
  },

  // Google link
  googleLink: async (): Promise<ApiResponse<GoogleLoginResponse>> => {
    try {
      
      const response = await api.get('/auth/google/link/redirect');
      return response.data;
    } catch (error) {
      console.error('Google link error:', error);
      throw error;
    }
  },

  // Profile completion endpoints
  checkProfileCompletion: async () => {
    try {
      const response = await api.get('/profile/completion');
      return response;
    } catch (error) {
      console.error('Error checking profile completion:', error);
      throw error;
    }
  },
  
  completeProfile: async (formData: FormData) => {
    try {
      const response = await api.post('/profile/complete', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response;
    } catch (error) {
      console.error('Error completing profile:', error);
      throw error;
    }
  },

  checkUsername: async (userName: string) => {
    try {
      const response = await api.post('/profile/check-username', { user_name: userName });
      return response.data;
    } catch (error) {
      console.error('Error checking username:', error);
      throw error;
    }
  },

  // Admin API
  checkAdminAccess: async (): Promise<ApiResponse<{ isAdmin: boolean; user: User }>> => {
    try {
      console.log('API Request: Checking admin access');
      const response = await api.get('/admin');
      return response.data;
    } catch (error) {
      console.error('Error checking admin access:', error);
      throw error;
    }
  },
};

// Event Type API
export const eventTypeApi = {
  getAll: async (): Promise<ApiResponse<EventType[]>> => {
    const response = await api.get('/event-types');
    return response.data;
  },

  getActiveForLiblink: async (): Promise<ApiResponse<EventType[]>> => {
    const response = await api.get('/event-types/active-for-liblink');
    return response.data;
  },

  getBySlug: async (slug: string): Promise<ApiResponse<EventType>> => {
    const response = await api.get(`/event-types/slug/${slug}`);
    return response.data;
  },

  getOne: async (id: number): Promise<ApiResponse<EventType>> => {
    const response = await api.get(`/event-types/${id}`);
    return response.data;
  },

  create: async (data: FormData): Promise<ApiResponse<EventType>> => {
    const response = await api.post('/event-types', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  update: async (id: number, data: Partial<EventType>): Promise<ApiResponse<EventType>> => {
    const response = await api.post(`/event-types/${id}?_method=PUT`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/event-types/${id}`);
  },

  updateAvailabilityRules: async (id: number, availabilityRules: any) => {
    const response = await api.post(`/event-types/${id}/availability-rules`, availabilityRules);
    return response.data;
  },
  toggleStatus: async (id: number, status: boolean): Promise<ApiResponse<any>> => {
    const response = await api.post(`/event-types/${id}/toggle-status`, { status });
    return response.data;
  },
  finish: async (id: number): Promise<ApiResponse<{ event_type_id: number; bookings_processed: number; rating_emails_sent: number }>> => {
    const response = await api.post(`/event-types/${id}/finish`);
    return response.data;
  },
};

// Booking API
export const bookingApi = {
  getAll: async (): Promise<ApiResponse<Booking[]>> => {
    const response = await api.get('/bookings');
    return response.data;
  },

  getByEventTypeAndDate: async (eventTypeId: number, date: string): Promise<ApiResponse<Booking[]>> => {
    const response = await api.get(`/bookings/event-type/${eventTypeId}/date/${date}`);
    return response.data;
  },

  getByEventType: async (eventTypeId: number, searchTerm?: string): Promise<ApiResponse<Booking[]>> => {
    const params = searchTerm ? { search: searchTerm } : {};
    const response = await api.get(`/bookings/event-type/${eventTypeId}`, { params });
    return response.data;
  },

  getOne: async (id: number): Promise<ApiResponse<Booking>> => {
    const response = await api.get(`/bookings/${id}`);
    return response.data;
  },

  getForRating: async (bookingId: string): Promise<ApiResponse<{ booking: Booking; has_rating: boolean }>> => {
    const response = await api.get(`/bookings/${bookingId}/rating`);
    return response.data;
  },

  getByCheckinToken: async (token: string): Promise<ApiResponse<Booking>> => {
    const response = await api.get(`/checkin/${token}/status`);
    return response.data;
  },

  confirmByToken: async (token: string): Promise<ApiResponse<Booking>> => {
    const response = await publicApi.get(`/bookings/confirm`, { params: { token } });
    return response.data;
  },

  create: async (data: CreateBookingRequest): Promise<ApiResponse<Booking>> => {
    const response = await api.post('/bookings', data);
    return response.data;
  },


  update: async (id: number, data: { status: 'pending' | 'paid' | 'confirmed' | 'cancelled' | 'rescheduled' | 'completed' }): Promise<ApiResponse<Booking>> => {
    const response = await api.put(`/bookings/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/bookings/${id}`);
  },

  getCheckInUrl: async (id: number): Promise<ApiResponse<{
    booking_id: number;
    checkin_token: string;
    checkin_url: string;
    booker_name: string;
    booker_email: string;
    is_checked_in: boolean;
  }>> => {
    const response = await api.get(`/bookings/${id}/checkin-url`);
    return response.data;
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
      available: boolean;
      ranges: Array<{ start: string; end: string }>;
    }>;
    holidays: Array<{
      date: string;
      name: string;
    }>;
    timezone: string;
    created_at: string;
    updated_at: string;
  }>> => {
    const response = await api.get('/availabilities');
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
      available: boolean;
      ranges: Array<{ start: string; end: string }>;
    }>;
    holidays: Array<{
      date: string;
      name: string;
    }>;
    timezone: string;
  }): Promise<ApiResponse<void>> => {
    const response = await api.post('/availabilities', data);
    return response.data;
  },
};

// Rating API
export const ratingApi = {
  submit: async (bookingId: string, data: { rating: number; comment?: string }): Promise<ApiResponse<any>> => {
    const response = await publicApi.post(`/ratings/${bookingId}`, data);
    return response.data;
  },

  getHostRatings: async (hostId: string): Promise<ApiResponse<any>> => {
    const response = await publicApi.get(`/ratings/host/${hostId}`);
    return response.data;
  },
};

export const liblinkApi = {
  getLiblink: async () => {
    const response = await api.get('/liblink');
    return response.data;
  },
  updateLiblink: async (data: { about?: string; social_links?: any; schedule?: any; events?: any; template?: number; background?: string }) => {
    const response = await api.post('/liblink', data);
    return response.data;
  },
  getLiblinkPublic: async (slug: string) => {
    const response = await publicApi.get(`/liblink-public/${slug}`);
    return response.data;
  },
};

// Check-in API (yêu cầu authentication - host only)
export const checkInApi = {
  checkIn: async (bookingId: string, data: {
    attendee_email?: string;
    email?: string;
  }): Promise<ApiResponse<any>> => {
    // ✅ Use api (with auth token) instead of publicApi
    const response = await api.post(`/bookings/${bookingId}/checkin`, data);
    return response.data;
  },

  checkInByToken: async (token: string): Promise<ApiResponse<any>> => {
    // ✅ Use api (with auth token) instead of publicApi
    const response = await api.post(`/checkin/${token}`);
    return response.data;
  },

  bulkCheckIn: async (bookingIds: string[]): Promise<ApiResponse<any>> => {
    // ✅ Bulk check-in multiple bookings (for hosts)
    const response = await api.post('/bookings/bulk-checkin', { booking_ids: bookingIds });
    return response.data;
  },

  bulkConfirmPayment: async (bookingIds: string[]): Promise<ApiResponse<any>> => {
    // ✅ Bulk confirm payment for multiple bookings (for hosts)
    const response = await api.post('/bookings/bulk-confirm-payment', { booking_ids: bookingIds });
    return response.data;
  },
};

// Admin API
export const adminApi = {
  getEvents: async (params?: { page?: number; per_page?: number; search?: string; creator_id?: number }) => {
    const response = await api.get('/admin/events', { params });
    return response.data;
  },
  getEvent: async (id: number) => {
    const response = await api.get(`/admin/events/${id}`);
    return response.data;
  },
  getUsers: async (params?: { page?: number; per_page?: number; search?: string; role?: string }) => {
    const response = await api.get('/admin/users', { params });
    return response.data;
  },
};

export { api };
