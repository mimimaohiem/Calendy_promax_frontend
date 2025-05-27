export interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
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
  description: string | null;
  availability_rules: {
    [key: string]: {
      start: string;
      end: string;
    }[];
  };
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
  status: 'confirmed' | 'cancelled' | 'rescheduled';
  created_at: string;
  updated_at: string;
  event_type?: EventType;
  creator?: User;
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
  availability_rules: {
    [key: string]: {
      start: string;
      end: string;
    }[];
  };
}

export interface CreateBookingRequest {
  event_type_id: number;
  booker_name: string;
  booker_email: string;
  selected_date: string;
  selected_time: string;
}

export interface ApiResponse<T> {
  status: 'success' | 'error';
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
} 