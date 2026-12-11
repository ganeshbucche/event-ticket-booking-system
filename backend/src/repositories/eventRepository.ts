import { AppDatabase } from '../db/database.js';
import { EventRecord } from '../models/types.js';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  nowIso: string;
  includePast?: boolean;
}

function mapEventRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

const EVENT_COLUMNS = `
  id, event_code, name, venue, category, date_time, ticket_price,
  seats_available, created_at, updated_at
`;

export class EventRepository {
  constructor(private readonly db: AppDatabase) {}

  findById(id: string): EventRecord | null {
    const row = this.db.raw
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE id = ?`)
      .get(id) as EventRow | undefined;

    return row ? mapEventRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const row = this.db.raw
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE event_code = ?`)
      .get(eventCode.trim()) as EventRow | undefined;

    return row ? mapEventRow(row) : null;
  }

  findUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db.raw
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE date_time > ? ORDER BY date_time ASC`)
      .all(nowIso) as unknown as EventRow[];

    return rows.map(mapEventRow);
  }

  findAll(): EventRecord[] {
    const rows = this.db.raw
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events ORDER BY date_time ASC`)
      .all() as unknown as EventRow[];

    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(filters.nowIso);
    }

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }

    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }

    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db.raw
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as unknown as EventRow[];

    return rows.map(mapEventRow);
  }

  create(event: EventRecord): EventRecord {
    this.db.raw
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, category, date_time, ticket_price,
          seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        event.id,
        event.eventCode,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        event.ticketPrice,
        event.seatsAvailable,
        event.createdAt,
        event.updatedAt
      );

    return event;
  }

  update(event: EventRecord): EventRecord {
    this.db.raw
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
             ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        event.eventCode,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        event.ticketPrice,
        event.seatsAvailable,
        event.updatedAt,
        event.id
      );

    return event;
  }

  adjustSeats(eventId: string, delta: number, updatedAt: string): void {
    this.db.raw
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`
      )
      .run(delta, updatedAt, eventId);
  }

  delete(id: string): boolean {
    const result = this.db.raw.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }
}
