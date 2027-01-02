import fs from 'fs';
import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import CronRun from '../src/models/CronRun.js';
import DeletionCount from '../src/models/DeletionCount.js';
import FeedbackMessage from '../src/models/FeedbackMessage.js';
import SalatLog from '../src/models/SalatLog.js';
import SocialProfile from '../src/models/SocialProfile.js';
import User from '../src/models/User.js';
import { deleteDueAccounts } from '../src/services/accountDeletion.service.js';
import { getAudienceSummary } from '../src/services/updateEmail.service.js';
import { stubMail } from './support/stubMail.js';

// Owner, 2026-12-28: a deleted account can come back for 30 days; an admin may delete at
// once or after 7, 15 or 30 days; feedback says who deleted the account; deletions are counted.

const CRON = 'test-cron-secret-deletions';
const DAY = 24 * 60 * 60 * 1000;
const jwt = (payload) =>
  `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.`;
const as = (uid) => `Bearer ${jwt({ uid, email: `${uid}@test.dev` })}`;
const admin = jwt({ uid: 'boss', email: 'boss@test.dev' });

const call = (method, path, uid) => request(app)[method](path).set('Authorization', as(uid));
const verify = (uid) => call('post', '/api/auth/verify', uid).send({});
const panel = (method, path) =>
  request(app)[method](`/api/admin${path}`).set('X-Admin-Token', admin);
const runJob = () =>
  request(app).get('/api/cron/account-deletions').set('Authorization', `Bearer ${CRON}`);
const daysLeft = (date) => Math.round((new Date(date).getTime() - Date.now()) / DAY);
const isDue = (uid) =>
  User.updateOne({ uid }, { $set: { deleteAfter: new Date(Date.now() - 1000) } });

let mongo;
beforeAll(async () => {
  stubMail();
  process.env.CRON_SECRET = CRON;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_account_wait' });
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});
beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
  await AdminAccount.create({
    firebaseUid: 'boss',
    email: 'boss@test.dev',
    role: 'servant',
    createdBy: 'test',
  });
  await User.create([
    { uid: 'amina', email: 'amina@test.dev', displayName: 'Amina' },
    { uid: 'huda', email: 'huda@test.dev', displayName: 'Huda' },
  ]);
  await SalatLog.create({ userId: 'amina', date: '2026-12-01' });
  await FeedbackMessage.create([
    { name: 'Amina', email: 'amina@test.dev', message: 'One', kind: 'feedback', userId: 'amina' },
    { name: 'Amina', email: 'AMINA@test.dev', message: 'Two', kind: 'contact' },
    { name: 'Huda', email: 'huda@test.dev', message: 'Three', kind: 'feedback', userId: 'huda' },
  ]);
});
afterEach(() => jest.restoreAllMocks());

const tags = async () =>
  (await FeedbackMessage.find().sort({ message: 1 }).lean()).map(
    (m) => `${m.message}:${m.accountDeletedBy ?? '-'}:${m.name}`
  );

describe('a person deletes their account on the website', () => {
  test('it closes at once, keeps the data and can be brought back', async () => {
    const closed = await call('post', '/api/user/me/close', 'amina');
    expect(closed.status).toBe(200);
    expect(daysLeft(closed.body.deleteAfter)).toBe(30);

    const locked = await call('get', '/api/user/me', 'amina');
    expect([locked.status, locked.body.error]).toEqual([403, 'account_closed']);
    // Another device that opens the app does not bring it back by itself.
    const seen = await verify('amina');
    expect(seen.status).toBe(403);
    expect(seen.body).toMatchObject({ error: 'account_closed', canReopen: true });
    expect((await User.findOne({ uid: 'amina' })).deleteAfter).not.toBeNull();
    expect(await SalatLog.countDocuments({ userId: 'amina' })).toBe(1);
    expect(await tags()).toEqual(['One:user:Amina', 'Three:-:Huda', 'Two:user:Amina']);

    expect((await call('post', '/api/user/me/reopen', 'amina')).status).toBe(200);
    expect((await verify('amina')).status).toBe(200);
    expect((await call('get', '/api/user/me', 'amina')).status).toBe(200);
    expect(await tags()).toEqual(['One:-:Amina', 'Three:-:Huda', 'Two:-:Amina']);
    expect(await DeletionCount.countDocuments()).toBe(0);
  });

  test('deleting now, and the Android app, still delete at once', async () => {
    expect((await call('delete', '/api/user/me', 'amina')).status).toBe(200);
    expect(await User.countDocuments({ uid: 'amina' })).toBe(0);
    expect(await SalatLog.countDocuments({ userId: 'amina' })).toBe(0);
    expect(await tags()).toEqual([
      'One:user:Deleted account',
      'Three:-:Huda',
      'Two:user:Deleted account',
    ]);
    expect(await DeletionCount.findOne().lean()).toMatchObject({ byUser: 1, byAdmin: 0 });
  });

  test('an active admin login cannot be closed, and an old sign-in is asked again', async () => {
    await User.create({ uid: 'boss', email: 'boss@test.dev' });
    expect((await call('post', '/api/user/me/close', 'boss')).body.error).toBe('staff_account');
    const old = jwt({ uid: 'amina', auth_time: Math.floor(Date.now() / 1000) - 3600 });
    const res = await request(app).post('/api/user/me/close').set('Authorization', `Bearer ${old}`);
    expect([res.status, res.body.error]).toEqual([401, 'reauth_required']);
  });

  test('a disabled account cannot open itself again through the way back', async () => {
    await call('post', '/api/user/me/close', 'amina');
    await User.updateOne({ uid: 'amina' }, { $set: { disabled: true } });
    const res = await call('post', '/api/user/me/reopen', 'amina');
    expect([res.status, res.body.error]).toEqual([403, 'account_disabled']);
  });
});

describe('while an account waits', () => {
  const befriend = async () => {
    await SocialProfile.create([
      { userId: 'amina', inviteCode: 'AMINA123', friends: ['huda'] },
      { userId: 'huda', inviteCode: 'HUDA1234', friends: ['amina'] },
    ]);
  };
  const seenByHuda = async () => {
    // The real day: the server refuses a "today" far from its own clock.
    const today = new Date().toISOString().slice(0, 10);
    const circle = await call('get', `/api/social/summary?today=${today}`, 'huda');
    expect(circle.status).toBe(200);
    const friends = await call('get', '/api/social/friends', 'huda');
    return [JSON.stringify(circle.body), JSON.stringify(friends.body)].map((s) =>
      s.includes('Amina')
    );
  };

  test('friends do not see it, and see it again when it comes back', async () => {
    await befriend();
    expect(await seenByHuda()).toEqual([true, true]);
    await call('post', '/api/user/me/close', 'amina');
    expect(await seenByHuda()).toEqual([false, false]);
    await call('post', '/api/user/me/reopen', 'amina');
    expect(await seenByHuda()).toEqual([true, true]);
  });

  test('its invite link and its waiting request are not found', async () => {
    await SocialProfile.create([
      { userId: 'amina', inviteCode: 'AMINA123', pendingOutgoing: ['huda'] },
      { userId: 'huda', inviteCode: 'HUDA1234', pendingIncoming: ['amina'] },
    ]);
    await call('post', '/api/user/me/close', 'amina');
    const { connectByCode, getInvitePreview, getPendingIncoming, acceptRequest } =
      await import('../src/services/social.service.js');
    expect(await getInvitePreview('AMINA123')).toBeNull();
    expect(await getPendingIncoming('huda')).toEqual([]);
    expect((await acceptRequest('huda', 'amina')).ok).toBe(false);
    expect(await connectByCode('huda', 'AMINA123')).toEqual({
      ok: false,
      message: 'This invite link is not valid.',
    });
  });

  test('no update email, welcome or "we miss you" goes to it', async () => {
    const before = await getAudienceSummary();
    await call('post', '/api/user/me/close', 'amina');
    expect((await getAudienceSummary()).notSet).toBe(before.notSet - 1);
    for (const kind of ['welcome-send', 'reengagement-send']) {
      const res = await panel('post', `/users/amina/${kind}`).send({ subject: 'S', body: 'B' });
      expect(res.status).toBe(409);
    }
  });
});

describe('an admin deletes an account', () => {
  test.each([7, 15, 30])('after %i days, and can keep it', async (days) => {
    const res = await panel('post', '/users/amina/delete-later').send({ days, reason: 'Spam' });
    expect(res.status).toBe(200);
    expect(daysLeft(res.body.deleteAfter)).toBe(days);
    expect(await tags()).toContain('One:admin:Amina');
    // Only an admin can take this back.
    expect((await verify('amina')).body.canReopen).toBe(false);
    expect((await call('post', '/api/user/me/reopen', 'amina')).status).toBe(409);

    const closed = await panel('get', '/users?show=closed');
    expect(closed.body.users.map((u) => u.uid)).toEqual(['amina']);
    expect((await panel('post', '/users/amina/delete-later').send({ days })).status).toBe(409);

    expect((await panel('post', '/users/amina/keep')).status).toBe(200);
    expect((await verify('amina')).status).toBe(200);
    const actions = (await AdminAuditLog.find().sort({ createdAt: 1 }).lean()).map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(['user.deleteLater', 'user.keep']));
  });

  test('any other wait is refused and changes nothing', async () => {
    for (const body of [{}, { days: 1 }, { days: 0 }, { days: '7' }])
      expect((await panel('post', '/users/amina/delete-later').send(body)).status).toBe(400);
    expect((await User.findOne({ uid: 'amina' })).deleteAfter).toBeNull();
  });

  test('cannot undo what the person asked for, but can delete it now', async () => {
    await call('post', '/api/user/me/close', 'amina');
    expect((await panel('post', '/users/amina/keep')).status).toBe(409);
    expect((await panel('delete', '/users/amina')).status).toBe(200);
    expect(await User.countDocuments({ uid: 'amina' })).toBe(0);
    expect(await DeletionCount.findOne().lean()).toMatchObject({ byUser: 0, byAdmin: 1 });
  });
});

describe('the daily job', () => {
  test('deletes only what is due, and counts it for who asked', async () => {
    await User.create({ uid: 'third', email: 'third@test.dev' });
    await call('post', '/api/user/me/close', 'amina');
    await panel('post', '/users/huda/delete-later').send({ days: 7 });
    await call('post', '/api/user/me/close', 'third');
    await isDue('amina');
    await isDue('huda');
    // Its day has come: too late to come back, so it cannot meet the job halfway.
    expect((await call('post', '/api/user/me/reopen', 'amina')).status).toBe(409);

    const res = await runJob();
    expect([res.status, res.body.detail]).toEqual([200, '2 accounts deleted']);
    expect((await User.find().lean()).map((u) => u.uid)).toEqual(['third']);
    expect(await SalatLog.countDocuments()).toBe(0);
    expect(await tags()).toEqual([
      'One:user:Deleted account',
      'Three:admin:Deleted account',
      'Two:user:Deleted account',
    ]);
    expect(await CronRun.findById('account-deletions').lean()).toMatchObject({ ok: true });

    const { deletions } = (await panel('get', '/stats/overview')).body.servant;
    expect(deletions.total).toEqual({ byUser: 1, byAdmin: 1 });
    expect(deletions.waiting).toEqual({ byUser: 1, byAdmin: 0 });
    expect(deletions.months).toHaveLength(1);
    // Numbers only.
    expect(Object.keys(deletions.months[0]).sort()).toEqual(['byAdmin', 'byUser', 'month']);
  });

  test('a failure leaves the account for the next run, and is counted once', async () => {
    await call('post', '/api/user/me/close', 'amina');
    await isDue('amina');
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(SalatLog, 'deleteMany').mockRejectedValueOnce(new Error('boom'));
    expect((await runJob()).status).toBe(502);
    expect(await User.countDocuments({ uid: 'amina' })).toBe(1);
    expect((await deleteDueAccounts()).detail).toBe('1 accounts deleted');
    expect(await DeletionCount.findOne().lean()).toMatchObject({ byUser: 1 });
  });

  test('never deletes a login that became an admin during the wait', async () => {
    await call('post', '/api/user/me/close', 'amina');
    await isDue('amina');
    await AdminAccount.create({
      firebaseUid: 'amina',
      email: 'amina@test.dev',
      role: 'ansar',
      createdBy: 'test',
    });
    expect((await deleteDueAccounts()).ok).toBe(false);
    expect(await User.countDocuments({ uid: 'amina' })).toBe(1);
  });

  test('needs the cron secret, and runs where it may take 300 seconds', async () => {
    const path = '/api/cron/account-deletions';
    expect((await request(app).get(path)).status).toBe(401);
    const vercel = JSON.parse(fs.readFileSync(new URL('../../vercel.json', import.meta.url)));
    const first = vercel.rewrites.find(({ source }) => new RegExp(`^${source}$`).test(path));
    expect(first.destination).toBe('/api/send');
  });
});
