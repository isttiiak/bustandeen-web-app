import { randomUUID } from 'node:crypto';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import ClientOp from '../src/models/ClientOp.js';
import SalatLog from '../src/models/SalatLog.js';
import { exportBackup, importBackup } from '../src/services/backup.service.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';

// P7-06. Ramadan 1448 (Umm al-Qura): the first fast is 8 Feb 2027 and the last 8 March, so
// its nafl run from Maghrib on 7 Feb to Maghrib on 8 March.
const FIRST = '2027-02-08';
const LAST = '2027-03-08';

const fakeJwt = (payload) => {
  const p = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${p({ alg: 'none', typ: 'JWT' })}.${p(payload)}.`;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  setClientDayBoundForTests(false);
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_nafldays' });
  await Promise.all([SalatLog.init(), ClientOp.init()]);
});
afterAll(async () => {
  setClientDayBoundForTests(true);
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

async function signIn(uid) {
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  await request(app).post('/api/auth/verify').send({ idToken: token });
  const as = (r) => r.set('Authorization', `Bearer ${token}`);
  return {
    put: (body, op) => {
      const r = as(request(app).put('/api/salat/nafl/day'));
      if (op) r.set('X-Client-Op-Id', op);
      return r.send({ completed: true, ...body });
    },
    patch: (body) => as(request(app).patch('/api/salat/nafl')).send({ completed: true, ...body }),
    days: async (from = FIRST, to = LAST) =>
      (await as(request(app).get(`/api/salat/nafl/days?from=${from}&to=${to}`))).body.days,
    log: async (date) => (await as(request(app).get(`/api/salat?date=${date}`))).body.log,
    get: (q) => as(request(app).get(`/api/salat/nafl/days${q}`)),
  };
}

describe('nafl by Hijri day', () => {
  test('Ramadan counts from its first night to its last sunset', async () => {
    const u = await signIn('nd1');
    // The afternoon before, then the first night: both on the row of 7 Feb
    await u.put({ day: '2027-02-07', date: '2027-02-07', types: ['duha'], rakat: 2 });
    const first = await u.put({ day: FIRST, date: '2027-02-07', types: ['witr'], rakat: 3 });
    expect(first.body).toMatchObject({ ok: true, day: FIRST, nafl: { types: ['witr'], rakat: 3 } });
    // The last fast's day, then the evening after it: both on the row of 8 March
    await u.put({ day: LAST, date: LAST, types: ['duha'], rakat: 4 });
    await u.put({ day: '2027-03-09', date: LAST, types: ['witr'], rakat: 3 });

    expect(await u.days()).toMatchObject([
      { day: FIRST, completed: true, types: ['witr'], rakat: 3 },
      { day: LAST, completed: true, types: ['duha'], rakat: 4 },
    ]);
    // The Salat page still reads the whole prayer date
    expect((await u.log('2027-02-07')).nafl).toMatchObject({ types: ['duha', 'witr'], rakat: 5 });
  });

  test('a day joins its evening and its daytime, and a re-sent write counts once', async () => {
    const u = await signIn('nd2');
    await u.put({ day: '2027-02-11', date: '2027-02-10', types: ['tarawih'], rakat: 8 });
    const op = randomUUID();
    const body = { day: '2027-02-11', date: '2027-02-11', types: ['tarawih', 'duha'], rakat: 10 };
    expect((await u.put(body, op)).status).toBe(200);
    const again = await u.put(body, op);
    expect(again.headers['idempotent-replayed']).toBe('true');
    await u.put(body);
    const days = await u.days();
    expect(days).toHaveLength(1);
    expect(days[0]).toMatchObject({ types: ['tarawih', 'duha'], rakat: 10 });
    expect((await u.log('2027-02-10')).nafl).toMatchObject({ types: ['tarawih'], rakat: 8 });
    expect((await u.log('2027-02-11')).nafl).toMatchObject({ types: ['duha'], rakat: 2 });

    await u.put({ day: '2027-02-11', date: '2027-02-11', completed: false });
    expect(await u.days()).toEqual([]);
    expect((await u.log('2027-02-10')).nafl.completed).toBe(false);
  });

  test('clearing a day with nothing on it creates no row', async () => {
    const u = await signIn('nd3');
    expect((await u.put({ day: FIRST, date: FIRST, completed: false })).body.nafl).toBeNull();
    expect(await SalatLog.countDocuments({ userId: 'nd3' })).toBe(0);
  });

  test('two taps at once on the two days of a row both count', async () => {
    const u = await signIn('nd4');
    await Promise.all([
      u.put({ day: '2027-02-12', date: '2027-02-12', types: ['duha'], rakat: 2 }),
      u.put({ day: '2027-02-13', date: '2027-02-12', types: ['witr'], rakat: 3 }),
    ]);
    expect((await u.days()).map((d) => [d.day, d.rakat])).toEqual([
      ['2027-02-12', 2],
      ['2027-02-13', 3],
    ]);
  });

  test('the Salat page: with a day it counts for Ramadan, from an older client it does not', async () => {
    const u = await signIn('nd5');
    const date = '2027-02-14';
    const old = await u.patch({ date, types: ['duha'], rakat: 2 });
    expect(old.body.log.nafl).toMatchObject({ completed: true, types: ['duha'], rakat: 2 });
    expect(await u.days()).toEqual([]);
    await u.patch({ date, types: ['duha', 'witr'], rakat: 5, day: '2027-02-15' });
    expect(await u.days()).toMatchObject([{ day: '2027-02-15', types: ['witr'], rakat: 3 }]);
    // An older client takes the kind off again
    await u.patch({ date, types: ['duha'], rakat: 2 });
    expect(await u.days()).toEqual([]);
  });

  test('refuses a day the prayer date does not touch, and a bad or long range', async () => {
    const u = await signIn('nd6');
    const bad = (day, date) => u.put({ day, date, types: [], rakat: 2 });
    expect((await bad('2027-02-07', FIRST)).status).toBe(400);
    expect((await bad('2027-02-10', FIRST)).status).toBe(400);
    expect((await u.patch({ date: FIRST, day: '2027-02-10', types: [] })).status).toBe(400);
    expect((await u.get('')).status).toBe(400);
    expect((await u.get(`?from=${LAST}&to=${FIRST}`)).status).toBe(400);
    expect((await u.get('?from=2027-01-01&to=2027-06-01')).status).toBe(400);
    expect((await request(app).get(`/api/salat/nafl/days?from=${FIRST}&to=${LAST}`)).status).toBe(
      401
    );
  });

  test('a day that has not begun anywhere is refused with the clock code', async () => {
    const u = await signIn('nd7');
    setClientDayBoundForTests(true);
    try {
      const ahead = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
      const res = await u.put({ day: ahead, date: ahead, types: [], rakat: 2 });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('client_day_mismatch');
    } finally {
      setClientDayBoundForTests(false);
    }
  });

  test('a backup keeps the Hijri days', async () => {
    const u = await signIn('nd8');
    // Real recent days: an import drops days that have not come yet
    const ago = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
    const days = () => u.days(ago(5), ago(1));
    await u.put({ day: ago(2), date: ago(3), types: ['witr'], rakat: 3 });
    const before = await days();
    expect(before).toHaveLength(1);
    const file = JSON.parse(JSON.stringify(await exportBackup('nd8')));
    await SalatLog.deleteMany({ userId: 'nd8' });
    await importBackup('nd8', file);
    expect(await days()).toEqual(before);
  });
});
