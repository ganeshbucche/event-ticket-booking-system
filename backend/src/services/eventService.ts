import crypto from 'node:crypto';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError.js';
import { EventRecord } from '../models/types.js';
import { EventRepository, EventSearchFilters } from '../repositories/eventRepository.js';

export interface CreateEventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export interface UpdateEventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export interface SearchEventsQuery {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
  includePast?: unknown;
}

function parseRequiredString(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${fieldLabel} is required`);
  }
  return value.trim();
}

function parseIsoDateTime(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${fieldLabel} is required`);
  }
  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldLabel} must be a valid date and time`);
  }
  return parsed.toISOString();
}

function parseNonNegativeNumber(value: unknown, fieldLabel: string): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (typeof value === 'boolean' || value === '' || value === null || value === undefined || !Number.isFinite(num) || num < 0) {
    throw new ValidationError(`${fieldLabel} must be a non-negative number`);
  }
  return num;
}

function parseNonNegativeInteger(value: unknown, fieldLabel: string): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (typeof value === 'boolean' || value === '' || value === null || value === undefined || !Number.isInteger(num) || num < 0) {
    throw new ValidationError(`${fieldLabel} must be a whole number of at least 0`);
  }
  return num;
}

function normalizeBoundaryDate(raw: string, isEndOfDay: boolean): string {
  const trimmed = raw.trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const parsed = new Date(isDateOnly && isEndOfDay ? `${trimmed}T23:59:59.999Z` : trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError('Invalid date range parameter');
  }
  return parsed.toISOString();
}

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  createEvent(input: CreateEventInput): EventRecord {
    const eventCode = parseRequiredString(input.eventCode, 'Event code');
    const name = parseRequiredString(input.name, 'Event name');
    const venue = parseRequiredString(input.venue, 'Venue');
    const category = parseRequiredString(input.category, 'Category').toLowerCase();
    const dateTime = parseIsoDateTime(input.dateTime, 'Event date and time');
    const ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'Ticket price');
    const seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'Seats available');

    const existing = this.eventRepository.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictError(`Event code "${eventCode}" is already in use`);
    }

    const now = new Date().toISOString();
    return this.eventRepository.create({
      id: crypto.randomUUID(),
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
      createdAt: now,
      updatedAt: now
    });
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    if (includePast) {
      return this.eventRepository.findAll();
    }
    return this.eventRepository.findUpcoming(new Date().toISOString());
  }

  searchEvents(query: SearchEventsQuery): EventRecord[] {
    const filters: EventSearchFilters = {
      nowIso: new Date().toISOString(),
      includePast: query.includePast === 'true' || query.includePast === true
    };

    if (typeof query.name === 'string' && query.name.trim()) {
      filters.name = query.name.trim();
    }
    if (typeof query.venue === 'string' && query.venue.trim()) {
      filters.venue = query.venue.trim();
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      filters.category = query.category.trim();
    }
    if (typeof query.startDate === 'string' && query.startDate.trim()) {
      filters.startDate = normalizeBoundaryDate(query.startDate, false);
    }
    if (typeof query.endDate === 'string' && query.endDate.trim()) {
      filters.endDate = normalizeBoundaryDate(query.endDate, true);
    }
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      throw new ValidationError('startDate must not be after endDate');
    }

    if (query.minPrice !== undefined && query.minPrice !== '') {
      filters.minPrice = parseNonNegativeNumber(query.minPrice, 'minPrice');
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filters.maxPrice = parseNonNegativeNumber(query.maxPrice, 'maxPrice');
    }
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationError('minPrice must not exceed maxPrice');
    }

    return this.eventRepository.search(filters);
  }

  updateEvent(id: string, input: UpdateEventInput): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const eventCode =
      input.eventCode !== undefined
        ? parseRequiredString(input.eventCode, 'Event code')
        : existing.eventCode;

    const ownerOfCode = this.eventRepository.findByEventCode(eventCode);
    if (ownerOfCode && ownerOfCode.id !== id) {
      throw new ConflictError(`Event code "${eventCode}" is already in use`);
    }

    const updated: EventRecord = {
      ...existing,
      eventCode,
      name: input.name !== undefined ? parseRequiredString(input.name, 'Event name') : existing.name,
      venue: input.venue !== undefined ? parseRequiredString(input.venue, 'Venue') : existing.venue,
      category:
        input.category !== undefined
          ? parseRequiredString(input.category, 'Category').toLowerCase()
          : existing.category,
      dateTime:
        input.dateTime !== undefined
          ? parseIsoDateTime(input.dateTime, 'Event date and time')
          : existing.dateTime,
      ticketPrice:
        input.ticketPrice !== undefined
          ? parseNonNegativeNumber(input.ticketPrice, 'Ticket price')
          : existing.ticketPrice,
      seatsAvailable:
        input.seatsAvailable !== undefined
          ? parseNonNegativeInteger(input.seatsAvailable, 'Seats available')
          : existing.seatsAvailable,
      updatedAt: new Date().toISOString()
    };

    return this.eventRepository.update(updated);
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
