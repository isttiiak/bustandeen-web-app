import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import Announcement from '../src/models/Announcement.js';
import Donation from '../src/models/Donation.js';
import FeedbackMessage from '../src/models/FeedbackMessage.js';
import ReferenceCheck from '../src/models/ReferenceCheck.js';
import SadaqahExpense from '../src/models/SadaqahExpense.js';
import User from '../src/models/User.js';
import { calculateQuarterlyPreview } from '../src/services/sadaqah.service.js';
import { handleServiceError, httpError } from '../src/utils/httpError.js';

// Admin audit 2026-12-24, PR 4: the panel shows and stores correct data.

const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const EMAIL = 'servant@data-test.dev';
const now = Math.floor(Date.now() / 1000);
const token = `${part({ alg: 'none' })}.${part({ uid: 's', email: EMAIL, auth_time: now })}.`;
const as = (r) => r.set('x-admin-token', token);
let mongo;

beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_data' });
  await AdminAccount.create({
    firebaseUid: 's',
    email: EMAIL,
    displayName: 'Example Servant',
    role: 'servant',
    createdBy: 'seed',
  });
});
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('banners (B20, B21)', () => {
  const publish = (title, extra = {}) =>
    as(request(app).post('/api/admin/announcements')).send({ title, body: 'Body', ...extra });
  const shown = async () =>
    (await request(app).get('/api/announcements/active')).body.announcement?.title;

  test('a new banner replaces the active one', async () => {
    expect((await publish('First')).status).toBe(201);
    expect((await publish('Second')).status).toBe(201);
    expect(await shown()).toBe('Second');
    expect(await Announcement.countDocuments({ active: true })).toBe(1);
  });

  test('when saving the new banner fails, the old one stays up', async () => {
    jest.spyOn(Announcement, 'create').mockRejectedValueOnce(new Error('database down'));
    expect((await publish('Third')).status).toBe(500);
    expect(await shown()).toBe('Second');
  });

  test('when switching the old one off fails, visitors already get the new one', async () => {
    jest.spyOn(Announcement, 'updateMany').mockRejectedValueOnce(new Error('database down'));
    await publish('Fourth');
    expect(await shown()).toBe('Fourth');
  });

  test('two published together never leave the site without a banner', async () => {
    for (let i = 0; i < 10; i++) {
      await Promise.all([publish('A'), publish('B')]);
      expect(['A', 'B']).toContain(await shown());
    }
    // Saved in the same millisecond, too.
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 1000);
    await Promise.all([publish('C'), publish('D')]);
    expect(['C', 'D']).toContain(await shown());
  });

  test('a past end is refused and changes nothing; a future one is stored', async () => {
    const before = await shown();
    const past = await publish('Past', { expiresAt: '2020-01-01T00:00:00.000Z' });
    expect(past.status).toBe(400);
    expect(past.body.details[0].message).toBe('The end must be in the future');
    expect(await shown()).toBe(before);
    const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
    const ok = await publish('Future', { expiresAt });
    expect(ok.body.announcement.expiresAt).toBe(expiresAt);
  });
});

test('feedback can be read oldest first, page by page (B15)', async () => {
  await FeedbackMessage.insertMany(
    [1, 2, 3].map((n) => ({
      name: `Writer ${n}`,
      email: 'w@example.test',
      message: 'A message that is long enough.',
      kind: 'feedback',
      createdAt: new Date(Date.UTC(2026, 10, n)),
    }))
  );
  const read = async (query) => {
    const res = await as(request(app).get(`/api/admin/feedback?status=open&limit=2${query}`));
    expect(res.body.total).toBe(3);
    return res.body.messages.map((m) => m.name);
  };
  expect(await read('&sort=oldest')).toEqual(['Writer 1', 'Writer 2']);
  expect(await read('&sort=oldest&page=2')).toEqual(['Writer 3']);
  expect(await read('')).toEqual(['Writer 3', 'Writer 2']);
});

test('who saved a reference check is shown to admins only (B9)', async () => {
  await ReferenceCheck.create({
    refId: 'bukhari:1',
    status: 'source-verified',
    by: 'Example Person',
    date: '2026-12-01',
    updatedBy: EMAIL,
  });
  const admin = await as(request(app).get('/api/admin/references/checks'));
  expect(admin.body.checks['bukhari:1'].savedBy).toBe(EMAIL);
  const visitor = await request(app).get('/api/references/checks');
  expect(visitor.body.checks['bukhari:1']).toEqual({
    status: 'source-verified',
    by: 'Example Person',
    date: '2026-12-01',
  });
});

test("the session answer has the admin's own name (B9)", async () => {
  const res = await as(request(app).get('/api/admin/auth/session'));
  expect(res.body).toMatchObject({ email: EMAIL, displayName: 'Example Servant' });
});

test('the retired aiEnabled is not in the user list or detail (B26)', async () => {
  await User.create({ uid: 'u1', email: 'u1@example.test' });
  const list = await as(request(app).get('/api/admin/users'));
  expect(list.body.users).toHaveLength(1);
  expect(list.body.users[0]).not.toHaveProperty('aiEnabled');
  const detail = await as(request(app).get('/api/admin/users/u1'));
  expect(detail.body.user.uid).toBe('u1');
  expect(detail.body.user).not.toHaveProperty('aiEnabled');
});

test('a refusal keeps its status and message, a crash does not (B23)', () => {
  const run = (err) => {
    const res = { status: jest.fn(() => res), json: jest.fn(() => res) };
    const next = jest.fn();
    handleServiceError(err, res, next);
    return { status: res.status.mock.calls[0]?.[0], passedOn: next.mock.calls.length === 1 };
  };
  for (const status of [400, 404, 409, 422, 502, 503])
    expect(run(httpError(status, 'Why'))).toEqual({ status, passedOn: false });
  for (const err of [new Error('boom'), httpError(500, 'boom'), httpError(200, 'odd'), null])
    expect(run(err)).toEqual({ status: undefined, passedOn: true });
});

test('payments and costs on the first and last day belong to their quarter (Q7)', async () => {
  // Stored as plain dates, 00:00 UTC. Amounts add up to a different sum for
  // every possible mistake.
  const days = { '2025-09-30': 10, '2025-10-01': 100, '2025-12-31': 1000, '2026-01-01': 10_000 };
  for (const [day, amount] of Object.entries(days)) {
    await Donation.create({
      email: 'donor@example.test',
      phone: '01700000000',
      paymentMethod: 'bkash',
      transactionId: `EDGE${amount}`,
      amount,
      transactionDate: day,
      status: 'verified',
    });
    await SadaqahExpense.create({
      date: day,
      amount: amount * 2,
      description: 'x',
      createdBy: 's',
    });
  }
  expect(await calculateQuarterlyPreview('2025-Q3')).toEqual({ received: 10, spent: 20 });
  expect(await calculateQuarterlyPreview('2025-Q4')).toEqual({ received: 1100, spent: 2200 });
  expect(await calculateQuarterlyPreview('2026-Q1')).toEqual({ received: 10_000, spent: 20_000 });
});
