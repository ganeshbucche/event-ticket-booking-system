import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testApp.js';

describe('Auth API (/api/auth)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without passwordHash', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        id: expect.any(String),
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('normalizes email casing and prevents duplicate registration', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'Alice@Example.com', password: 'Password123!' })
        .expect(201);

      const dup = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice Two', email: 'alice@example.com', password: 'Password123!' });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/email/i);
    });

    it('always assigns user role even if role=admin is passed in payload', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'admin'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects invalid email, short password, or missing name', async () => {
      const badEmail = await request(ctx.app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'Password123!'
      });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(ctx.app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: '123'
      });
      expect(shortPass.status).toBe(400);

      const missingName = await request(ctx.app).post('/api/auth/register').send({
        name: '   ',
        email: 'bob@example.com',
        password: 'Password123!'
      });
      expect(missingName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!'
      });
    });

    it('logs in with valid credentials and returns a JWT token', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'ALICE@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'WrongPassword!'
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects unknown email with 401', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(401);
    });

    it('rejects missing credentials with 400', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'alice@example.com'
      });

      expect(res.status).toBe(400);
    });
  });
});
