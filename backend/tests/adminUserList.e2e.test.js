import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import User from '../src/models/User.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Admin audit 2026-12-24, PR 9: search (E10), filters (E12) and one person's
// email history (E15).

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};
const servant = fakeJwt({ uid: 'list-servant' });
const ansar = fakeJwt({ uid: 'list-ansar' });
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (d) => new Date(Date.now() - d * DAY);

let mongo;

const get = (path, query = {}, token = servant) =>
  request(app).get(`/api/admin/users${path}`).query(query).set('X-Admin-Token', token);
const uids = async ({ search = '', ...query }) => {
  const res = await get('', query).set('X-Admin-Search', encodeURIComponent(search));
  expect(res.status).toBe(200);
  expect(res.body.total).toBe(res.body.users.length);
  return res.body.users.map((u) => u.uid).sort();
};

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_user_list' });
  await AdminAuditLog.init();
  await AdminAccount.create([
    { firebaseUid: 'list-servant', email: 's@list.dev', role: 'servant', createdBy: 's' },
    {
      firebaseUid: 'list-ansar',
      email: 'a@list.dev',
      role: 'ansar',
      ansarDomain: 'general',
      createdBy: 's',
    },
  ]);
  // Raw inserts, so createdAt is exactly what the test says.
  await User.collection.insertMany([
    {
      uid: 'Uid-Amina',
      email: 'amina@list.dev',
      firstName: 'Amina',
      lastName: 'Rahman',
      gender: 'female',
      country: 'Bangladesh',
      createdAt: daysAgo(100),
      lastActiveAt: daysAgo(1),
    },
    {
      uid: 'Uid-Bilal',
      email: 'bilal@list.dev',
      displayName: 'Bilal (dev)',
      gender: 'male',
      country: 'Malaysia',
      createdAt: daysAgo(50),
      lastActiveAt: daysAgo(45),
    },
    // Never seen since joining, no gender, no country.
    {
      uid: 'Uid-Quiet',
      email: 'quiet@list.dev',
      firstName: 'Rahman',
      country: '',
      createdAt: daysAgo(70),
      lastActiveAt: null,
    },
    {
      uid: 'Uid-New',
      email: 'new@list.dev',
      gender: 'prefer_not_say',
      country: 'Bangladesh',
      createdAt: daysAgo(2),
    },
  ]);
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect().catch(() => {});
  }
  if (mongo) await mongo.stop();
});

describe('search', () => {
  test('first and last names, in any order, together', async () => {
    expect(await uids({ search: 'rahman' })).toEqual(['Uid-Amina', 'Uid-Quiet']);
    expect(await uids({ search: 'Rahman  amina' })).toEqual(['Uid-Amina']);
  });

  test('a uid only when it is exact', async () => {
    expect(await uids({ search: 'Uid-Bilal' })).toEqual(['Uid-Bilal']);
    expect(await uids({ search: 'Uid-Bil' })).toEqual([]);
  });

  test('typed text is never a pattern or an operator', async () => {
    expect(await uids({ search: '(dev)' })).toEqual(['Uid-Bilal']);
    expect(await uids({ search: '.*' })).toEqual([]);
    const res = await request(app)
      .get('/api/admin/users?country[$ne]=x')
      .set('X-Admin-Token', servant);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(4);
  });
});

describe('filters', () => {
  test('country, and the list of countries in use', async () => {
    expect(await uids({ country: 'Bangladesh' })).toEqual(['Uid-Amina', 'Uid-New']);
    const res = await get('/countries');
    expect(res.body.countries).toEqual(['Bangladesh', 'Malaysia']);
  });

  test('brother, sister, or not said', async () => {
    expect(await uids({ gender: 'brother' })).toEqual(['Uid-Bilal']);
    expect(await uids({ gender: 'sister' })).toEqual(['Uid-Amina']);
    expect(await uids({ gender: 'notSet' })).toEqual(['Uid-New', 'Uid-Quiet']);
  });

  test('joined between two moments, the second one left out', async () => {
    const joined = (await User.findOne({ uid: 'Uid-Bilal' })).createdAt;
    const at = joined.toISOString();
    const after = new Date(joined.getTime() + 1).toISOString();
    expect(await uids({ joinedFrom: at })).toEqual(['Uid-Bilal', 'Uid-New']);
    expect(await uids({ joinedBefore: at })).toEqual(['Uid-Amina', 'Uid-Quiet']);
    expect(await uids({ joinedFrom: at, joinedBefore: after })).toEqual(['Uid-Bilal']);
  });

  test('inactive: someone never seen counts from the day they joined', async () => {
    expect(await uids({ inactiveDays: 30 })).toEqual(['Uid-Bilal', 'Uid-Quiet']);
    expect(await uids({ inactiveDays: 60 })).toEqual(['Uid-Quiet']);
    expect(await uids({ inactiveDays: 90 })).toEqual([]);
  });

  test('they work together, and an unknown value is left out', async () => {
    expect(await uids({ country: 'Bangladesh', gender: 'sister', search: 'amina' })).toEqual([
      'Uid-Amina',
    ]);
    expect(await uids({ inactiveDays: 31, gender: 'x', joinedFrom: 'x' })).toHaveLength(4);
  });
});

describe('the emails one person was sent', () => {
  const sent = (action, targetId, days) => ({
    actorEmail: 's@list.dev',
    actorRole: 'servant',
    action,
    targetType: 'User',
    targetId,
    createdAt: daysAgo(days),
  });

  test('newest first, with the sender, and only theirs', async () => {
    await AdminAuditLog.create([
      sent('user.reengagementEmail', 'Uid-Amina', 5),
      sent('user.customEmail', 'Uid-Amina', 2),
      sent('user.view', 'Uid-Amina', 1),
      sent('user.customEmail', 'Uid-Bilal', 1),
    ]);
    // Welcomed by the system: only the stamp on the account knows it.
    await User.updateOne({ uid: 'Uid-Amina' }, { $set: { welcomeEmailSentAt: daysAgo(3) } });
    const res = await get('/Uid-Amina/emails');
    expect(res.body.emails.map((e) => [e.kind, e.sentBy])).toEqual([
      ['custom', 's@list.dev'],
      ['welcome', null],
      ['reengagement', 's@list.dev'],
    ]);
  });

  test('a welcome email an admin sent is listed once', async () => {
    await User.updateOne({ uid: 'Uid-New' }, { $set: { welcomeEmailSentAt: daysAgo(1) } });
    await AdminAuditLog.create(sent('user.resendWelcome', 'Uid-New', 1));
    const res = await get('/Uid-New/emails');
    expect(res.body.emails.map((e) => [e.kind, e.sentBy])).toEqual([['welcome', 's@list.dev']]);
  });

  test('nobody there is a 404, and an Ansar gets none of it', async () => {
    expect((await get('/nobody/emails')).status).toBe(404);
    expect((await get('/Uid-Amina/emails', {}, ansar)).status).toBe(403);
    expect((await get('/countries', {}, ansar)).status).toBe(403);
  });
});
