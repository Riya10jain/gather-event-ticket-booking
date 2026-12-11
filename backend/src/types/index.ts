export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

export interface Event {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string; // ISO string
  ticket_price: number;
  seats_available: number;
  created_by: number;
  created_at: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

export interface AuthPayload {
  userId: number;
  email: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}
