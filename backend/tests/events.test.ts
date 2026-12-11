import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, seedAdminUser, TestContext } from './helpers/testApp.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = seedAdminUser(ctx.db);
    const adminLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });
    adminToken = adminLogin.body.token;

    const userReg = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Regular User', email: 'user@example.com', password: 'Password123!' });
    userToken = userReg.body.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated access to GET /api/events and POST /api/events', async () => {
      await request(ctx.app).get('/api/events').expect(401);
      await request(ctx.app).get('/api/events/search?name=Jazz').expect(401);
      await request(ctx.app).post('/api/events').send({}).expect(401);
    });

    it('forbids non-admin users from creating, updating, or deleting events', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-001',
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 45,
          seatsAvailable: 100
        })
        .expect(403);

      await request(ctx.app)
        .put('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' })
        .expect(403);

      await request(ctx.app)
        .delete('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('POST /api/events (Admin)', () => {
    it('creates a new event when valid payload is provided by admin', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-101',
          name: 'Symphony Under Stars',
          venue: 'Grand Amphitheatre',
          category: 'concert',
          dateTime: futureIso(15),
          ticketPrice: 75.5,
          seatsAvailable: 200
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(String),
        eventCode: 'EVT-101',
        name: 'Symphony Under Stars',
        venue: 'Grand Amphitheatre',
        category: 'concert',
        ticketPrice: 75.5,
        seatsAvailable: 200
      });
    });

    it('rejects duplicate eventCode (case-insensitive) with 409', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP',
          name: 'First Event',
          venue: 'Hall A',
          category: 'conference',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 50
        })
        .expect(201);

      const dup = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'evt-dup',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'conference',
          dateTime: futureIso(6),
          ticketPrice: 60,
          seatsAvailable: 40
        });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/event code/i);
    });

    it('validates negative price, non-integer seats, or invalid dateTime', async () => {
      const badPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Price',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(4),
          ticketPrice: -10,
          seatsAvailable: 10
        });
      expect(badPrice.status).toBe(400);

      const badSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(4),
          ticketPrice: 20,
          seatsAvailable: 12.5
        });
      expect(badSeats.status).toBe(400);

      const badDate = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-3',
          name: 'Bad Date',
          venue: 'Arena',
          category: 'sports',
          dateTime: 'not-a-date',
          ticketPrice: 20,
          seatsAvailable: 10
        });
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'PAST-1',
          name: 'Past Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 30,
          seatsAvailable: 25
        },
        {
          eventCode: 'CON-1',
          name: 'Indie Rock Fest',
          venue: 'Skyline Arena',
          category: 'concert',
          dateTime: futureIso(3),
          ticketPrice: 55,
          seatsAvailable: 120
        },
        {
          eventCode: 'TECH-1',
          name: 'TypeScript Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureIso(10),
          ticketPrice: 199,
          seatsAvailable: 300
        },
        {
          eventCode: 'THEA-1',
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: futureIso(20),
          ticketPrice: 85,
          seatsAvailable: 80
        }
      ];

      for (const evt of events) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt)
          .expect(201);
      }
    });

    it('lists only upcoming events ordered by dateTime ascending', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(3);
      expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-1',
        'TECH-1',
        'THEA-1'
      ]);
    });

    it('searches by name, venue, category, date range, and price range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('CON-1');

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=royal')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body).toHaveLength(1);
      expect(byVenue.body[0].eventCode).toBe('THEA-1');

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('TECH-1');

      const byPrice = await request(ctx.app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-1',
        'THEA-1'
      ]);

      const byDateRange = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureIso(5))}&endDate=${encodeURIComponent(futureIso(15))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['TECH-1']);
    });

    it('rejects invalid price or date search ranges with 400', async () => {
      const res = await request(ctx.app)
        .get('/api/events/search?minPrice=100&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id (Admin)', () => {
    it('updates event details while allowing same eventCode, and rejects colliding eventCode', async () => {
      const evt1 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'sports',
          dateTime: futureIso(8),
          ticketPrice: 40,
          seatsAvailable: 60
        });

      const evt2 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-2',
          name: 'Other Event',
          venue: 'Venue 2',
          category: 'sports',
          dateTime: futureIso(9),
          ticketPrice: 50,
          seatsAvailable: 60
        });

      const updated = await request(ctx.app)
        .put(`/api/events/${evt1.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Updated Name',
          ticketPrice: 45
        });
      expect(updated.status).toBe(200);
      expect(updated.body.name).toBe('Updated Name');
      expect(updated.body.ticketPrice).toBe(45);

      const collision = await request(ctx.app)
        .put(`/api/events/${evt1.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: evt2.body.eventCode });
      expect(collision.status).toBe(409);
    });

    it('deletes an event and returns 404 for unknown event', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'To Be Deleted',
          venue: 'Arena',
          category: 'workshop',
          dateTime: futureIso(5),
          ticketPrice: 25,
          seatsAvailable: 30
        });

      await request(ctx.app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      await request(ctx.app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});
