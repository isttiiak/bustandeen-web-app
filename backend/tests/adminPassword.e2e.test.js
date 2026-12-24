import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import {
  brandedAdminResetLink,
  requestAdminPasswordReset,
  sendAdminPasswordReset,
} from '../src/services/adminAccount.service.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};
const now = () => Math.floor(Date.now() / 1000);
const tokenFor = (uid, authTime) => fakeJwt({ uid, auth_time: authTime });

let mongo;
let ansarId;
let formerId;

describe('Admin passwords (U8.7)', () => {
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_password' });
    await AdminAccount.create({
      firebaseUid: 'pw-servant',
      email: 'servant@pw.dev',
      role: 'servant',
      createdBy: 'seed',
    });
    const ansar = await AdminAccount.create({
      firebaseUid: 'pw-ansar',
      email: 'ansar@pw.dev',
      displayName: 'Aminah',
      role: 'ansar',
      ansarDomain: 'general',
      createdBy: 'seed',
    });
    ansarId = ansar._id.toString();
    const former = await AdminAccount.create({
      firebaseUid: 'pw-former',
      email: 'former@pw.dev',
      role: 'ansar',
      ansarDomain: 'general',
      active: false,
      createdBy: 'seed',
    });
    formerId = former._id.toString();
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase().catch(() => {});
      await mongoose.disconnect().catch(() => {});
    }
    if (mongo) await mongo.stop();
  });

  describe('changing your own password', () => {
    test('needs a recent sign-in', async () => {
      const res = await request(app)
        .post('/api/admin/auth/password-changed')
        .set('X-Admin-Token', tokenFor('pw-ansar', now() - 3600));
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('admin_reauth_required');
    });

    test('ends every older sign-in and keeps this one', async () => {
      const older = tokenFor('pw-ansar', now() - 120);
      const current = tokenFor('pw-ansar', now() - 10);
      const res = await request(app)
        .post('/api/admin/auth/password-changed')
        .set('X-Admin-Token', current);
      expect(res.status).toBe(200);

      const stale = await request(app).get('/api/admin/auth/session').set('X-Admin-Token', older);
      expect(stale.status).toBe(401);
      expect(stale.body.error).toBe('admin_session_expired');
      const kept = await request(app).get('/api/admin/auth/session').set('X-Admin-Token', current);
      expect(kept.status).toBe(200);
    });
  });

  describe('sending a reset link', () => {
    const asServant = (r) => r.set('X-Admin-Token', tokenFor('pw-servant', now() - 10));

    test('is Servant-only', async () => {
      const res = await request(app)
        .post(`/api/admin/accounts/${ansarId}/password-reset`)
        .set('X-Admin-Token', tokenFor('pw-ansar', now() - 10));
      expect(res.status).toBe(403);
    });

    test('needs a recent sign-in', async () => {
      const res = await request(app)
        .post(`/api/admin/accounts/${ansarId}/password-reset`)
        .set('X-Admin-Token', tokenFor('pw-servant', now() - 3600));
      expect(res.body.error).toBe('admin_reauth_required');
    });

    test('unknown, malformed and deactivated accounts are refused', async () => {
      const unknown = await asServant(
        request(app).post(`/api/admin/accounts/${new mongoose.Types.ObjectId()}/password-reset`)
      );
      expect(unknown.status).toBe(404);
      const bad = await asServant(request(app).post('/api/admin/accounts/nope/password-reset'));
      expect(bad.status).toBe(400);
      const inactive = await asServant(
        request(app).post(`/api/admin/accounts/${formerId}/password-reset`)
      );
      expect(inactive.status).toBe(400);
    });

    test('without Firebase configured it says so instead of failing silently', async () => {
      const res = await asServant(
        request(app).post(`/api/admin/accounts/${ansarId}/password-reset`)
      );
      expect(res.status).toBe(503);
    });

    test('asks Firebase for a link for that account and emails it', async () => {
      const linker = {
        generatePasswordResetLink: jest.fn(async () => 'https://example.test/reset?x=1'),
        getUserByEmail: jest.fn(async () => ({ disabled: false })),
      };
      // SMTP is not configured under test, so the send itself reports 502.
      await expect(sendAdminPasswordReset(ansarId, linker)).rejects.toMatchObject({ status: 502 });
      expect(linker.generatePasswordResetLink).toHaveBeenCalledWith('ansar@pw.dev');
    });

    test('a login disabled in Firebase gets no link (it could never be used)', async () => {
      const linker = {
        generatePasswordResetLink: jest.fn(async () => 'https://example.test/reset?x=1'),
        getUserByEmail: jest.fn(async () => ({ disabled: true })),
      };
      await expect(sendAdminPasswordReset(ansarId, linker)).rejects.toMatchObject({ status: 409 });
      const missing = {
        ...linker,
        getUserByEmail: jest.fn(async () => Promise.reject(new Error('x'))),
      };
      await expect(sendAdminPasswordReset(ansarId, missing)).rejects.toMatchObject({ status: 404 });
      expect(linker.generatePasswordResetLink).not.toHaveBeenCalled();
    });

    test('the emailed link opens the branded bustandeen.com page, not firebaseapp.com', () => {
      const firebase =
        'https://ihsan-9e89b.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=AbC-1_2&apiKey=k&lang=en';
      expect(brandedAdminResetLink(firebase)).toBe(
        'https://bustandeen.com/auth/action?mode=resetPassword&oobCode=AbC-1_2&next=admin'
      );
      expect(brandedAdminResetLink('https://example.test/reset?x=1')).toBe(
        'https://example.test/reset?x=1'
      );
    });
  });

  describe('"Forgot password?" on the sign-in page', () => {
    const forgot = (email) => request(app).post('/api/admin/auth/forgot-password').send({ email });
    const linker = (over = {}) => ({
      generatePasswordResetLink: jest.fn(async () => 'https://example.test/reset?x=1'),
      getUserByEmail: jest.fn(async () => ({ disabled: false })),
      ...over,
    });

    test('answers the same for an admin, a former admin and a stranger', async () => {
      const answers = [];
      for (const email of ['Ansar@pw.dev ', 'former@pw.dev', 'nobody@pw.dev']) {
        const res = await forgot(email);
        answers.push([res.status, res.body]);
      }
      expect(answers).toEqual(Array(3).fill([200, { ok: true }]));
      expect((await forgot('not an email')).status).toBe(400);
      expect((await forgot({ $ne: null })).status).toBe(400);
    });

    test('is recorded for the admin it was asked for, and for nobody else', async () => {
      const rows = await AdminAuditLog.find({ action: 'account.forgotPassword' }).lean();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        actorEmail: 'ansar@pw.dev',
        actorRole: 'ansar',
        targetId: ansarId,
        // No Firebase under test: the log says why no email went out.
        metadata: { sent: false, problem: 'Password reset is not configured here' },
      });
    });

    test('asks Firebase only for an active admin', async () => {
      const l = linker();
      expect(await requestAdminPasswordReset('former@pw.dev', l)).toBeNull();
      expect(await requestAdminPasswordReset('nobody@pw.dev', l)).toBeNull();
      expect(l.generatePasswordResetLink).not.toHaveBeenCalled();
      // SMTP is not configured under test, so the send itself fails, quietly.
      const { problem } = await requestAdminPasswordReset('ansar@pw.dev', l);
      expect(problem).toMatch(/Send failed/);
      expect(l.generatePasswordResetLink).toHaveBeenCalledWith('ansar@pw.dev');
    });

    test('a crash in Firebase never reaches the person asking', async () => {
      const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { problem } = await requestAdminPasswordReset(
        'ansar@pw.dev',
        linker({ generatePasswordResetLink: async () => Promise.reject(new Error('quota')) })
      );
      expect(problem).toBe('The link could not be created');
      quiet.mockRestore();
    });
  });

  test('reactivating an account ends its older sign-ins', async () => {
    const before = tokenFor('pw-former', now() - 60);
    const res = await request(app)
      .patch(`/api/admin/accounts/${formerId}/active`)
      .set('X-Admin-Token', tokenFor('pw-servant', now() - 10))
      .send({ active: true });
    expect(res.status).toBe(200);
    const stale = await request(app).get('/api/admin/auth/session').set('X-Admin-Token', before);
    expect(stale.body.error).toBe('admin_session_expired');
  });
});
