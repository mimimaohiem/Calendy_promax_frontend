export interface User {
  id: string;
  name: string;
  email: string;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EventType {
  id: string;
  creatorId: string;
  name: string;
  duration: number;
  location: string;
  description?: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  banner?: string;
}

export interface Availability {
  id: string;
  eventTypeId: string;
  days: number[]; // 0-6 for Sunday-Saturday
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  eventTypeId: string;
  creatorId: string;
  bookerName: string;
  bookerEmail: string;
  selectedDate: string;
  selectedTime: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface BookingState {
  selectedDate: Date | null;
  selectedTime: string | null;
  eventType: EventType | null;
  bookerDetails: {
    name: string;
    email: string;
  } | null;
} 