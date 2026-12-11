import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { loadConfig } from '../config.js';
import { AppDatabase, createDatabase } from './database.js';

function futureDaysIso(days: number, hourUtc = 19): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d.toISOString();
}

export function ensureSeedData(db: AppDatabase): { seeded: boolean } {
  const userCountRow = db.raw.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (userCountRow.count > 0) {
    return { seeded: false };
  }

  const now = new Date().toISOString();
  const adminHash = bcrypt.hashSync('Admin@123', 10);
  const userHash = bcrypt.hashSync('User@123', 10);

  db.transaction(() => {
    db.raw
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(crypto.randomUUID(), 'StagePass Admin', 'admin@stagepass.com', adminHash, 'admin', now);

    db.raw
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(crypto.randomUUID(), 'Alex Rivera', 'user@stagepass.com', userHash, 'user', now);

    const sampleEvents = [
      {
        eventCode: 'CON-2026-01',
        name: 'Midnight Resonance: Synthwave Live',
        venue: 'Aurora Skyline Arena',
        category: 'concert',
        dateTime: futureDaysIso(6, 20),
        ticketPrice: 65,
        seatsAvailable: 140
      },
      {
        eventCode: 'CONF-2026-02',
        name: 'Modern Systems & AI Engineering Summit',
        venue: 'Metro Convention Hall B',
        category: 'conference',
        dateTime: futureDaysIso(12, 9),
        ticketPrice: 149,
        seatsAvailable: 220
      },
      {
        eventCode: 'SPR-2026-03',
        name: 'National Championship Finals: City vs United',
        venue: 'Emerald National Stadium',
        category: 'sports',
        dateTime: futureDaysIso(18, 17),
        ticketPrice: 89,
        seatsAvailable: 18
      },
      {
        eventCode: 'THT-2026-04',
        name: 'The Glass Symphony (Evening Premiere)',
        venue: 'Royal Lyric Theatre',
        category: 'theatre',
        dateTime: futureDaysIso(24, 19),
        ticketPrice: 54,
        seatsAvailable: 0
      },
      {
        eventCode: 'WRK-2026-05',
        name: 'Hands-On TypeScript & TDD Masterclass',
        venue: 'Foundry Innovation Loft',
        category: 'workshop',
        dateTime: futureDaysIso(9, 14),
        ticketPrice: 39,
        seatsAvailable: 32
      },
      {
        eventCode: 'CON-2026-06',
        name: 'Acoustic Sessions by Candlelight',
        venue: 'St. Jude Conservatory',
        category: 'concert',
        dateTime: futureDaysIso(31, 20),
        ticketPrice: 48,
        seatsAvailable: 75
      }
    ];

    const insertEvent = db.raw.prepare(
      `INSERT INTO events (
        id, event_code, name, venue, category, date_time, ticket_price,
        seats_available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const evt of sampleEvents) {
      insertEvent.run(
        crypto.randomUUID(),
        evt.eventCode,
        evt.name,
        evt.venue,
        evt.category,
        evt.dateTime,
        evt.ticketPrice,
        evt.seatsAvailable,
        now,
        now
      );
    }
  });

  return { seeded: true };
}

const isMainModule =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isMainModule) {
  const config = loadConfig();
  const db = createDatabase(config.dbPath);
  const { seeded } = ensureSeedData(db);
  console.log(seeded ? 'Seeded initial demo accounts and events.' : 'Database already contains data; skipped seeding.');
  db.close();
}
