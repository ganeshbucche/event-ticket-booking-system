import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, seedAdminUser, TestContext } from './helpers/testApp.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seats API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = seedAdminUser(ctx.db);
    const adminLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });
    adminToken = adminLogin.body.token;

    const aliceReg = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123!' });
    aliceToken = aliceReg.body.token;

    const bobReg = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@example.com', password: 'Password123!' });
    bobToken = bobReg.body.token;

    const upcomingRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-101',
        name: 'Neon Synth Concert',
        venue: 'Pulse Dome',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 40,
        seatsAvailable: 10
      })
      .expect(201);
    upcomingEventId = upcomingRes.body.id;

    const pastRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-101',
        name: 'Yesterday Show',
        venue: 'Old Stage',
        category: 'theatre',
        dateTime: pastIso(1),
        ticketPrice: 30,
        seatsAvailable: 20
      })
      .expect(201);
    pastEventId = pastRes.body.id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('requires authentication', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .send({ tickets: 2 })
        .expect(401);
    });

    it('books tickets, calculates totalPrice, stores status=confirmed, and decreases seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(String),
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 120,
        status: 'confirmed',
        bookedAt: expect.any(String)
      });

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const updatedEvent = eventsRes.body.find((e: { id: string }) => e.id === upcomingEventId);
      expect(updatedEvent.seatsAvailable).toBe(7);
    });

    it('preserves historical booking totalPrice even if admin later changes event ticketPrice', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 })
        .expect(201);
      expect(bookRes.body.totalPrice).toBe(80);

      await request(ctx.app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99 })
        .expect(200);

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);
      expect(myBookings.body[0].totalPrice).toBe(80);
    });

    it('rejects invalid ticket counts (0, negative, decimal, > seatsAvailable) without changing seats', async () => {
      for (const badPayload of [{ tickets: 0 }, { tickets: -1 }, { tickets: 1.5 }, { tickets: 11 }, {}]) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send(badPayload);

        expect(res.status).toBe(400);
        expect(res.body.error).toBeTruthy();
      }

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const evt = eventsRes.body.find((e: { id: string }) => e.id === upcomingEventId);
      expect(evt.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already/i);
    });

    it('returns 404 when booking a non-existent event', async () => {
      await request(ctx.app)
        .post('/api/events/non-existent-id/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 })
        .expect(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('forbids non-admin users from adding seats', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 50 })
        .expect(403);
    });

    it('allows admin to add seats and rejects invalid seat counts', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 })
        .expect(400);

      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 2.5 })
        .expect(400);

      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 })
        .expect(201);

      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 4 })
        .expect(201);

      const aliceBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);

      expect(aliceBookings.body).toHaveLength(1);
      expect(aliceBookings.body[0].tickets).toBe(2);
      expect(aliceBookings.body[0].event.eventCode).toBe('BOOK-101');
    });

    it('cancels a booking, restores seatsAvailable, and prevents double cancellation', async () => {
      const bookingRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 })
        .expect(201);

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const evt = eventsRes.body.find((e: { id: string }) => e.id === upcomingEventId);
      expect(evt.seatsAvailable).toBe(10);

      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(409);

      const eventsAfter = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const evtAfter = eventsAfter.body.find((e: { id: string }) => e.id === upcomingEventId);
      expect(evtAfter.seatsAvailable).toBe(10);
    });

    it('prevents another user (including admin) from cancelling someone else booking', async () => {
      const bookingRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 })
        .expect(201);

      await request(ctx.app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(403);

      await request(ctx.app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);
    });

    it('rejects cancelling a booking once the event has already started', async () => {
      const soonEvent = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOON-1',
          name: 'Starting Soon',
          venue: 'Main Hall',
          category: 'workshop',
          dateTime: futureIso(1),
          ticketPrice: 20,
          seatsAvailable: 10
        })
        .expect(201);

      const bookingRes = await request(ctx.app)
        .post(`/api/events/${soonEvent.body.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 })
        .expect(201);

      // Simulate time passing by moving event date_time into the past
      ctx.db.raw
        .prepare('UPDATE events SET date_time = ? WHERE id = ?')
        .run(pastIso(1), soonEvent.body.id);

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
