import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import SalatLog from '../src/models/SalatLog.js';
import User from '../src/models/User.js';
import ZikrDaily from '../src/models/ZikrDaily.js';
import { getSalatJourney } from '../src/services/salat.service.js';

// Time audit h, i, M8, M9, M22: the moment of a prayer, the fallbacks of the server's own
// clock, zikr counted offline for days, the last day of a closed journey phase, and dates
// that have not happened yet.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const DAY = 86_400_000;
const day = (n) => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_day_fallbacks' });
  await Promise.all([SalatLog.init(), ZikrDaily.init(), User.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

async function signIn(uid) {
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  await request(app).post('/api/auth/verify').send({ idToken: token });
  return (r) => r.set('Authorization', `Bearer ${token}`);
}
const mark = async (as, body) => {
  const res = await as(request(app).patch('/api/salat/prayer')).send({
    prayer: 'isha',
    status: 'completed',
    date: day(3),
    ...body,
  });
  return { status: res.status, at: res.body.log && new Date(res.body.log.prayers.isha.prayedAt) };
};
const near = (a, b) => Math.abs(a - b) < 60_000;

describe('the moment a prayer was marked (h)', () => {
  test('an offline tap keeps its own moment when it is synced three days later', async () => {
    const as = await signIn('h-offline');
    const tapped = new Date(Date.now() - 3 * DAY);
    const r = await mark(as, { prayedAt: tapped.toISOString() });
    expect(r.status).toBe(200);
    expect(near(r.at, tapped)).toBe(true);
  });

  test('an edit (place, tasbih) does not move it', async () => {
    const as = await signIn('h-edit');
    const tapped = new Date(Date.now() - 2 * DAY);
    await mark(as, { prayedAt: tapped.toISOString() });
    const r = await mark(as, {
      location: 'mosque',
      tasbeeh: true,
      prayedAt: new Date().toISOString(),
    });
    expect(near(r.at, tapped)).toBe(true);
  });

  test('a new status is a new moment', async () => {
    const as = await signIn('h-status');
    await mark(as, { prayedAt: new Date(Date.now() - 2 * DAY).toISOString() });
    const now = new Date();
    const r = await mark(as, { status: 'kaza', prayedAt: now.toISOString() });
    expect(near(r.at, now)).toBe(true);
  });

  test.each([
    ['ahead of the clock', 2 * DAY],
    ['older than the offline queue', -30 * DAY],
  ])('a moment %s is not believed', async (name, shift) => {
    const as = await signIn(`h-bad-${shift}`);
    const r = await mark(as, { prayedAt: new Date(Date.now() + shift).toISOString() });
    expect(r.status).toBe(200);
    expect(near(r.at, new Date())).toBe(true);
  });

  test('an old client without it gets the server clock, as before', async () => {
    const as = await signIn('h-old');
    expect(near((await mark(as, {})).at, new Date())).toBe(true);
  });

  test('clearing the mark clears it', async () => {
    const as = await signIn('h-clear');
    await mark(as, {});
    await mark(as, { status: 'pending' });
    const log = await SalatLog.findOne({ userId: 'h-clear' });
    expect(log.prayers.isha.prayedAt).toBeUndefined();
  });

  test('nafl: the tap moment is kept, and changing the rakat does not move it', async () => {
    const as = await signIn('h-nafl');
    const tapped = new Date(Date.now() - 2 * DAY);
    const nafl = (body) =>
      as(request(app).patch('/api/salat/nafl')).send({
        completed: true,
        types: ['duha'],
        rakat: 2,
        date: day(2),
        ...body,
      });
    await nafl({ completedAt: tapped.toISOString() });
    const res = await nafl({ rakat: 4, completedAt: new Date().toISOString() });
    expect(near(new Date(res.body.log.nafl.completedAt), tapped)).toBe(true);
    const more = await nafl({ types: ['duha', 'ishraq'], completedAt: new Date().toISOString() });
    expect(near(new Date(more.body.log.nafl.completedAt), new Date())).toBe(true);
  });
});

describe('the server fallbacks (i)', () => {
  test('salat history ends on the day it is asked for', async () => {
    const as = await signIn('i-history');
    const tomorrow = day(-1); // a place east of UTC
    await SalatLog.create({ userId: 'i-history', date: tomorrow });
    const res = await as(request(app).get(`/api/salat/history?days=3&today=${tomorrow}`));
    expect(res.body.logs.map((l) => l.date)).toContain(tomorrow);
  });

  test.each([
    ['the journey', '/api/salat/journey?', (b) => b.phases[0].days],
    ['the analytics', '/api/salat/analytics?days=30&', (b) => b.totalDays],
  ])("%s start on the sign-up date at the person's place", async (name, url, days) => {
    const uid = `i-${name.split(' ')[1]}`;
    const as = await signIn(uid);
    // 03:00 in Dhaka, two dates ago: still the date before in UTC.
    await User.collection.updateOne(
      { uid },
      { $set: { createdAt: new Date(`${day(3)}T21:00:00Z`) } }
    );
    const q = `${url}today=${day(0)}`;
    const old = await as(request(app).get(q));
    expect(days(old.body)).toBe(4); // an old client: the UTC date
    const res = await as(request(app).get(`${q}&timezoneOffset=360`));
    expect(res.status).toBe(200);
    expect(days(res.body)).toBe(3);
  });
});

describe('a closed journey phase (M9)', () => {
  test('its last day is a finished day', async () => {
    const u = 'm9';
    await SalatLog.create({ userId: u, date: day(5) });
    const phases = await getSalatJourney(
      u,
      new Date(`${day(5)}T06:00:00Z`),
      [{ date: day(4), note: '' }],
      day(0)
    );
    expect(phases[1].missed).toBe(5);
    expect(phases[1].days).toBe(1);
  });

  test('today is still open in the running phase', async () => {
    const phases = await getSalatJourney('m9b', new Date(`${day(0)}T00:00:00Z`), [], day(0));
    expect(phases[0].missed).toBe(0);
  });
});

describe('zikr counted offline for days (M8)', () => {
  const noon = (n) => Date.parse(`${day(n)}T12:00:00Z`);
  const batch = (as, n, extra = {}) =>
    as(request(app).post('/api/zikr/increment/batch')).send({
      increments: [{ zikrType: 'SubhanAllah', amount: 33, ts: noon(n), realTs: noon(n), ...extra }],
      timezoneOffset: 0,
      today: day(n),
    });

  test.each([4, 5, 9, 14])('%d days later it lands on its own day', async (n) => {
    const uid = `m8-${n}`;
    const as = await signIn(uid);
    expect((await batch(as, n)).status).toBe(200);
    const rows = await ZikrDaily.find({ userId: uid }).lean();
    expect(rows.map((r) => [r.date.toISOString().slice(0, 10), r.count])).toEqual([[day(n), 33]]);
  });

  test('not beyond the life of the offline queue', async () => {
    const as = await signIn('m8-late');
    expect((await batch(as, 20)).status).toBe(400);
  });

  test("only for the batch's own day: an old count under a new day is still refused", async () => {
    const as = await signIn('m8-mixed');
    const res = await as(request(app).post('/api/zikr/increment/batch')).send({
      increments: [{ zikrType: 'SubhanAllah', amount: 33, ts: noon(6) }],
      timezoneOffset: 0,
      today: day(0),
    });
    expect(res.status).toBe(400);
  });
});

describe('a date that has not happened anywhere is refused (M22)', () => {
  const FAR = '2031-01-01';
  const writes = (d) => [
    ['patch', '/api/salat/prayer', { prayer: 'fajr', status: 'completed', date: d }],
    ['patch', '/api/salat/nafl', { completed: true, types: ['duha'], rakat: 2, date: d }],
    ['put', '/api/adhkar/day', { date: d, period: 'morning' }],
    ['post', '/api/quran/read-ayat', { date: d, count: 1 }],
    ['post', '/api/quran/read', { date: d, pages: 1 }],
    ['post', '/api/cycle/start', { date: d }],
  ];
  test.each(writes(FAR))('%s %s', async (method, url, body) => {
    const as = await signIn('m22');
    const res = await as(request(app)[method](url)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('client_day_mismatch');
  });
  test.each(writes(day(-1)).slice(0, 5))(
    '%s %s: tomorrow in UTC is today somewhere',
    async (m, url, body) => {
      const as = await signIn('m22b');
      const res = await as(request(app)[m](url)).send(body);
      expect(res.status).toBeLessThan(300);
    }
  );
});
