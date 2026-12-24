import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import Donation from '../src/models/Donation.js';
import FeedbackMessage from '../src/models/FeedbackMessage.js';
import ZikrRequest from '../src/models/ZikrRequest.js';

// Admin audit 2026-12-24, N1 and E4: one list of what waits, per role.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000);
const get = (uid, path = 'queue') =>
  request(app).get(`/api/admin/stats/${path}`).set('X-Admin-Token', fakeJwt({ uid }));

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_queue' });
  const ansar = (id, ansarDomain) => ({
    firebaseUid: id,
    email: `${id}@test.dev`,
    role: 'ansar',
    ansarDomain,
    createdBy: 's',
  });
  await AdminAccount.create([
    { firebaseUid: 'q-servant', email: 's@test.dev', role: 'servant', createdBy: 's' },
    ansar('q-general', 'general'),
    ansar('q-sadaqah', 'sadaqah'),
  ]);
  // The unique index first, so the inserts never race it.
  await Donation.init();
  // Raw inserts, so createdAt is exactly what the test says.
  await Donation.collection.insertMany([
    {
      transactionId: 'TRX1',
      amount: 1500,
      name: 'Private',
      status: 'pending',
      createdAt: hoursAgo(50),
    },
    { transactionId: 'TRX2', amount: 20, status: 'verified', createdAt: hoursAgo(500) },
  ]);
  await ZikrRequest.collection.insertMany([
    {
      name: 'Ya Latif',
      userEmail: 'private@test.dev',
      status: 'pending',
      possibleDuplicateOf: new mongoose.Types.ObjectId(),
      createdAt: hoursAgo(30),
    },
    { name: 'Old', status: 'approved', createdAt: hoursAgo(900) },
  ]);
  const open = { status: 'open', name: 'Private', email: 'private@test.dev' };
  await FeedbackMessage.collection.insertMany([
    {
      ...open,
      kind: 'feedback',
      category: ['Bug', 'Idea'],
      message: `Line one\n\nline two ${'x'.repeat(300)}`,
      createdAt: hoursAgo(100),
    },
    ...Array.from({ length: 12 }, (_, i) => ({
      ...open,
      kind: 'contact',
      category: [],
      message: `Question ${i}`,
      createdAt: hoursAgo(12 - i),
    })),
    { ...open, status: 'archived', kind: 'contact', category: [], message: 'Done' },
  ]);
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect().catch(() => {});
  }
  if (mongo) await mongo.stop();
});

describe('what waits for an admin', () => {
  test('the Servant: every area, oldest first, and the full counts', async () => {
    const { status, body } = await get('q-servant');
    expect(status).toBe(200);
    expect(body.counts).toEqual({ sadaqah: 1, zikr: 1, feedback: 13 });
    expect(body.items.slice(0, 4).map((i) => i.title)).toEqual([
      'Feedback: Bug',
      'Donation of ৳1,500',
      'Zikr request: Ya Latif',
      'Contact message',
    ]);
    // Ten of an area at most: the oldest ones.
    const feedback = body.items.filter((i) => i.kind === 'feedback');
    expect(feedback).toHaveLength(10);
    expect(feedback[1].detail).toBe('Question 0');
    expect(feedback[0].detail).toMatch(/^Line one line two x+$/);
    expect(feedback[0].detail).toHaveLength(120);
    expect(body.items[2].detail).toBe('Looks like one that already exists');
  });

  test('nobody is named in it', async () => {
    const { body } = await get('q-servant');
    expect(JSON.stringify(body)).not.toMatch(/private/i);
  });

  test('each Ansar gets their own area only', async () => {
    const general = (await get('q-general')).body;
    expect(general.counts).toEqual({ zikr: 1, feedback: 13 });
    expect(general.items.some((i) => i.kind === 'sadaqah')).toBe(false);
    const sadaqah = (await get('q-sadaqah')).body;
    expect(sadaqah.counts).toEqual({ sadaqah: 1 });
    expect(sadaqah.items.map((i) => i.kind)).toEqual(['sadaqah']);
  });

  test('someone who is not an admin gets nothing', async () => {
    expect((await get('q-nobody')).status).toBe(401);
  });
});

test('recent activity on Home shows the work, not the sign-ins', async () => {
  const entry = {
    actorUid: 'q-servant',
    actorEmail: 's@test.dev',
    actorRole: 'servant',
    targetType: 'x',
    targetId: 'x',
  };
  await AdminAuditLog.create([
    { ...entry, action: 'donation.verify' },
    { ...entry, action: 'account.signIn' },
  ]);
  const { body } = await get('q-servant', 'overview');
  expect(body.servant.recentAuditLog.map((e) => e.action)).toEqual(['donation.verify']);
});
