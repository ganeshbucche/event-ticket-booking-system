import crypto from 'node:crypto';
import { AppDatabase } from '../db/database.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../errors/AppError.js';
import { BookingRecord, BookingWithEvent, EventRecord } from '../models/types.js';
import { BookingRepository } from '../repositories/bookingRepository.js';
import { EventRepository } from '../repositories/eventRepository.js';

function parsePositiveInteger(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldLabel} must be a whole number of at least 1`);
  }
  return value;
}

export class BookingService {
  constructor(
    private readonly db: AppDatabase,
    private readonly eventRepository: EventRepository,
    private readonly bookingRepository: BookingRepository
  ) {}

  bookTickets(userId: string, eventId: string, ticketsInput: unknown): BookingRecord {
    const tickets = parsePositiveInteger(ticketsInput, 'Number of tickets');

    return this.db.transaction(() => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      const now = new Date();
      if (new Date(event.dateTime).getTime() <= now.getTime()) {
        throw new ValidationError('Past events cannot be booked');
      }

      if (tickets > event.seatsAvailable) {
        throw new ValidationError(
          `Only ${event.seatsAvailable} seat(s) available for this event`
        );
      }

      const nowIso = now.toISOString();
      this.eventRepository.adjustSeats(event.id, -tickets, nowIso);

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
      const booking: BookingRecord = {
        id: crypto.randomUUID(),
        userId,
        eventId: event.id,
        tickets,
        totalPrice,
        bookedAt: nowIso,
        status: 'confirmed'
      };

      return this.bookingRepository.create(booking);
    });
  }

  addSeats(eventId: string, seatsInput: unknown): EventRecord {
    const seats = parsePositiveInteger(seatsInput, 'Seats to add');

    return this.db.transaction(() => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      const nowIso = new Date().toISOString();
      this.eventRepository.adjustSeats(event.id, seats, nowIso);

      return this.eventRepository.findById(event.id)!;
    });
  }

  getUserBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvents(userId);
  }

  cancelBooking(userId: string, bookingId: string): BookingRecord {
    return this.db.transaction(() => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      const now = new Date();
      if (new Date(event.dateTime).getTime() <= now.getTime()) {
        throw new ValidationError('Bookings cannot be cancelled after the event has started');
      }

      this.bookingRepository.updateStatus(booking.id, 'cancelled');
      this.eventRepository.adjustSeats(event.id, booking.tickets, now.toISOString());

      return {
        ...booking,
        status: 'cancelled'
      };
    });
  }
}
