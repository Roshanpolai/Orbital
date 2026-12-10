import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import { loginOrCreateGoogleUser } from '../src/services/auth.service';

const app = createApp();
const createdEmails: string[] = [];

afterAll(async () => {
  if (createdEmails.length > 0) {
    await prisma.user.deleteMany({
      where: { email: { in: createdEmails } },
    });
  }
});

describe('Auth & Profile API', () => {
  const email = `auth-test-${Date.now()}@teamflow.dev`;
  const password = 'Password123!';
  let accessToken = '';

  it('registers a new user and returns accessToken', async () => {
    createdEmails.push(email);
    const res = await request(app).post('/api/auth/register').send({
      name: 'Auth Test User',
      email,
      password,
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.accessToken).toBe('string');
    accessToken = res.body.accessToken;
  });

  it('rejects duplicate email registration with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email,
      password,
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_EXISTS');
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email,
      password,
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.user.email).toBe(email);
    accessToken = goodRes.body.accessToken;
  });

  it('returns current user on GET /api/auth/me and rejects unauthenticated requests', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(email);
  });

  it('updates profile via PATCH /api/users/me', async () => {
    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Updated Test User' });

    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Updated Test User');
  });

  it('rejects invalid reset token on POST /api/auth/reset-password', async () => {
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email });
    expect(forgotRes.status).toBe(200);

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: 'invalid-token-123',
      password: 'NewPassword123!',
    });
    expect(resetRes.status).toBe(400);
    expect(resetRes.body.error.code).toBe('INVALID_RESET_TOKEN');
  });

  it('reports auth providers and creates/logs in Google OAuth users', async () => {
    const provRes = await request(app).get('/api/auth/providers');
    expect(provRes.status).toBe(200);
    expect(typeof provRes.body.googleEnabled).toBe('boolean');

    const googleEmail = `google-test-${Date.now()}@teamflow.dev`;
    createdEmails.push(googleEmail);

    const googleResult = await loginOrCreateGoogleUser({
      googleId: `g-${Date.now()}`,
      email: googleEmail,
      name: 'Google Test User',
      avatarUrl: null,
    });
    expect(googleResult.user.email).toBe(googleEmail);
    expect(typeof googleResult.accessToken).toBe('string');

    // Password login on a Google-only account returns helpful GOOGLE_AUTH_ONLY error
    const pwRes = await request(app).post('/api/auth/login').send({
      email: googleEmail,
      password: 'Password123!',
    });
    expect(pwRes.status).toBe(401);
    expect(pwRes.body.error.code).toBe('GOOGLE_AUTH_ONLY');
  });

  it('revokes refresh token on logout so it cannot be reused', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({ email, password });
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['x-ratelimit-limit']).toBeDefined();

    const refreshBefore = await agent.post('/api/auth/refresh');
    expect(refreshBefore.status).toBe(200);
    expect(typeof refreshBefore.body.accessToken).toBe('string');

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    // Replay the original refresh cookie manually to verify Redis revocation
    const setCookie = loginRes.headers['set-cookie'];
    const rawCookie = Array.isArray(setCookie) ? setCookie[0] : setCookie;
    const replayRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', rawCookie ? [rawCookie.split(';')[0]!] : []);
    expect(replayRes.status).toBe(401);
  });
});
