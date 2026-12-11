export type UserRole = 'user' | 'admin';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'workshop' | 'other';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory | string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingRecord {
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
  };
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}
