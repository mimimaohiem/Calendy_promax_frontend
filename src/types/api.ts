export interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  google_id?: string;
  created_at: string;
  updated_at: string;
}

export interface EventType {
  id: number;
  creator_id: number;
  name: string;
  slug: string;
  duration: number;
  location: string;
  description?: string;
  availability_rules: any;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: number;
  event_type_id: number;
  creator_id: number;
  booker_name: string;
  booker_email: string;
  selected_date: string;
  selected_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'rescheduled';
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  confirm_password: string;
}

export interface CreateEventTypeRequest {
  name: string;
  duration: number;
  location: string;
  description?: string;
  availability_rules: any;
}

export interface CreateBookingRequest {
  event_type_id: number;
  selected_date: string;
  selected_time: string;
}

export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  message?: string;
  data?: T;
}

export interface GoogleLoginResponse {
  url: string;
}

export interface GoogleCallbackResponse {
  token: string;
  user: User;
} 