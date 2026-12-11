import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, seedAdminUser, TestContext } from './helpers/testApp.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

describe('Edge Cases & Security Guards', () => {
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
      .send({ name: 'Eve', email: 'eve@example.com', password: 'Password123!' });
    userToken = userReg.body.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('rejects malformed or tampered JWT tokens with 401', async () => {
    await request(ctx.app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    await request(ctx.app)
      .get('/api/bookings/me')
      .set('Authorization', 'Token something')
      .expect(401);
  });

  it('handles exact sold-out boundary and accurate decimal totalPrice rounding', async () => {
    const evtRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EDGE-1',
        name: 'Acoustic Session',
        venue: 'Studio 5',
        category: 'concert',
        dateTime: futureIso(4),
        ticketPrice: 19.99,
        seatsAvailable: 3
      })
      .expect(201);

    const bookRes = await request(ctx.app)
      .post(`/api/events/${evtRes.body.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 })
      .expect(201);

    expect(bookRes.body.totalPrice).toBe(59.97);

    const soldOutAttempt = await request(ctx.app)
      .post(`/api/events/${evtRes.body.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(soldOutAttempt.status).toBe(400);
    expect(soldOutAttempt.body.error).toMatch(/0 seat/i);
  });

  it('returns 400 for malformed JSON body', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad json');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_JSON');
  });

  it('normalizes YYYY-MM-DD endDate to include the entire end date', async () => {
    const targetDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const yyyyMmDd = targetDate.toISOString().slice(0, 10);
    const noonIso = `${yyyyMmDd}T15:30:00.000Z`;

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'DATE-END',
        name: 'Afternoon Workshop',
        venue: 'Room B',
        category: 'workshop',
        dateTime: noonIso,
        ticketPrice: 25,
        seatsAvailable: 15
      })
      .expect(201);

    const searchRes = await request(ctx.app)
      .get(`/api/events/search?startDate=${yyyyMmDd}&endDate=${yyyyMmDd}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(searchRes.body).toHaveLength(1);
    expect(searchRes.body[0].eventCode).toBe('DATE-END');
  });
});
