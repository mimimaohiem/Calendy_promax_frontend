export interface AuthProvider {
  id: number;
  user_id: number;
  provider: string;
  provider_id: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  jobs?: string;
  user_name?: string;
  profile_completed?: boolean;
  google_id?: string;
  telegram_chat_id?: string;
  auth_providers?: AuthProvider[];
  role?: 'admin' | 'user';
  created_at: string;
  updated_at: string;
}

export interface EventType {
  id: number;
  creator_id: number;
  name: string;
  title: string;
  slug: string;
  duration: number;
  location: 'google_meet' | 'offline';
  location_details?: string;
  description?: string;
  availability_rules: {
    weekly: Array<{
      day: number;
      available: boolean;
      ranges: Array<{
        start: string;
        end: string;
      }>;
    }>;
    date_specific: Array<{
      date: string;
      available: boolean;
      ranges: Array<{
        start: string;
        end: string;
      }>;
    }>;
    holidays: Array<{
      date: string;
      name: string;
    }>;
    timezone: string;
  };
  type: 'one_on_one' | 'group';
  max_participants?: number;
  scheduled_time?: string | null;
  created_at: string;
  updated_at: string;
  banner?: string;
  recurring_type: 'weekly' | 'monthly' | 'none' | null;
  recurring_end_date: string | null;
  creator?: User;
  user?: User;
  status: boolean;
  // Pricing fields
  is_paid?: boolean;
  price?: number;
  currency?: string;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
}

export interface Booking {
  id: number;
  event_type_id: number;
  creator_id: number;
  booker_name: string;
  booker_email: string;
  booker_phone: string;
  selected_date: string;
  selected_time: string;
  status: 'pending' | 'paid' | 'confirmed' | 'cancelled' | 'rescheduled' | 'completed';
  payment_status: 'pending' | 'paid' | 'free';
  is_checked_in: boolean;
  created_at: string;
  updated_at: string;
  event_type: EventType;
  creator?: User;
  meet_link?: string;
  confirmation_token?: string;
  checkin_token?: string;
  payment_proof_note?: string;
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
  type: 'one_on_one' | 'group';
  banner?: File;
  // Pricing fields
  is_paid?: boolean;
  price?: number;
  currency?: string;
  availability_rules?: {
    weekly: Array<{
      day: number;
      available: boolean;
      ranges: Array<{
        start: string;
        end: string;
      }>;
    }>;
    date_specific: Array<{
      date: string;
      available: boolean;
      ranges: Array<{
        start: string;
        end: string;
      }>;
    }>;
    holidays: Array<{
      date: string;
      name: string;
    }>;
    timezone: string;
  };
}

export interface CreateBookingRequest {
  event_type_id: number;
  booker_name: string;
  booker_email: string;
  booker_phone: string;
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