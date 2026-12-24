import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Admin audit 2026-12-24, B3 and B4: an outage must not sign an admin out, and
// ordinary page loads must not use up the sign-in limit.

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};
const token = fakeJwt({ uid: 'outage-servant', auth_time: Math.floor(Date.now() / 1000) - 5 });
const session = (tok) => request(app).get('/api/admin/auth/session').set('X-Admin-Token', tok);

let app;
let mongo;
let AdminAccount;
let adminTokenProblem;
let limits;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_outage' });
  app = (await import('../src/app.js')).default;
  AdminAccount = (await import('../src/models/AdminAccount.js')).default;
  ({ adminTokenProblem } = await import('../src/middleware/auth.js'));
  await AdminAccount.create({
    firebaseUid: 'outage-servant',
    email: 'servant@outage.dev',
    role: 'servant',
    createdBy: 'test-seed',
  });
  // The limits are off outside production, except on Vercel: load a second copy with them on.
  process.env.VERCEL = '1';
  jest.resetModules();
  limits = await import('../src/middleware/rateLimiter.js');
  delete process.env.VERCEL;
});

afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('an outage is not a rejected sign-in (B3)', () => {
  test('a failing database answers 503, and the same sign-in works afterwards', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(AdminAccount, 'findOne').mockImplementationOnce(() => {
      throw new Error('connection closed');
    });
    const down = await session(token);
    expect(down.status).toBe(503);
    expect(down.body).toEqual({ ok: false, error: 'admin_unavailable' });
    expect((await session(token)).status).toBe(200);
  });

  test('a stranger and a broken token are still refused with 401', async () => {
    for (const tok of [fakeJwt({ uid: 'nobody' }), 'not-a-token']) {
      const res = await session(tok);
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('admin_session_required');
    }
  });

  test.each([
    ['auth/id-token-revoked', '', 'ended'],
    ['auth/id-token-expired', '', 'ended'],
    ['auth/user-disabled', '', 'invalid'],
    ['auth/user-not-found', '', 'invalid'],
    ['auth/argument-error', 'Firebase ID token has invalid signature.', 'invalid'],
    ['auth/argument-error', 'Error fetching public keys for Google certs: 503', 'unavailable'],
    ['auth/internal-error', '', 'unavailable'],
    ['app/network-error', '', 'unavailable'],
    [undefined, 'anything else', 'unavailable'],
  ])('%s (%s) is %s', (code, message, expected) => {
    expect(adminTokenProblem({ code, message })).toBe(expected);
  });
});

describe('the sign-in limit counts refused checks only (B4)', () => {
  const hit = async (server, times) => {
    const seen = [];
    for (let i = 0; i < times; i += 1) seen.push((await request(server).get('/s')).status);
    return seen;
  };
  const serverAnswering = async (status) => {
    const express = (await import('express')).default;
    const server = express();
    server.get('/s', limits.adminSessionLimiter, (_req, res) => res.sendStatus(status()));
    return server;
  };

  test('40 good page loads and an outage pass, then 20 refused checks are the limit', async () => {
    let status = 200;
    const server = await serverAnswering(() => status);
    expect(new Set(await hit(server, 40))).toEqual(new Set([200]));
    status = 503;
    expect(new Set(await hit(server, 25))).toEqual(new Set([503]));
    status = 401;
    expect(new Set(await hit(server, 20))).toEqual(new Set([401]));
    expect(await hit(server, 1)).toEqual([429]);
  });
});
