import { AppDatabase } from '../db/database.js';
import { BookingRecord, BookingStatus, BookingWithEvent } from '../models/types.js';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

function mapBookingRow(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status
  };
}

function mapBookingWithEventRow(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...mapBookingRow(row),
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      dateTime: row.event_date_time,
      ticketPrice: row.event_ticket_price
    }
  };
}

export class BookingRepository {
  constructor(private readonly db: AppDatabase) {}

  findById(id: string): BookingRecord | null {
    const row = this.db.raw
      .prepare(
        `SELECT id, user_id, event_id, tickets, total_price, booked_at, status
         FROM bookings WHERE id = ?`
      )
      .get(id) as BookingRow | undefined;

    return row ? mapBookingRow(row) : null;
  }

  findByUserIdWithEvents(userId: string): BookingWithEvent[] {
    const rows = this.db.raw
      .prepare(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
           e.event_code, e.name AS event_name, e.venue AS event_venue,
           e.category AS event_category, e.date_time AS event_date_time,
           e.ticket_price AS event_ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as unknown as BookingWithEventRow[];

    return rows.map(mapBookingWithEventRow);
  }

  create(booking: BookingRecord): BookingRecord {
    this.db.raw
      .prepare(
        `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        booking.id,
        booking.userId,
        booking.eventId,
        booking.tickets,
        booking.totalPrice,
        booking.bookedAt,
        booking.status
      );

    return booking;
  }

  updateStatus(id: string, status: BookingStatus): void {
    this.db.raw
      .prepare('UPDATE bookings SET status = ? WHERE id = ?')
      .run(status, id);
  }
}
