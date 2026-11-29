import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import KazaUnit from '../src/models/KazaUnit.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import * as debt from '../src/services/salatDebt.service.js';
import { getSalatAnalytics, updatePrayerStatus } from '../src/services/salat.service.js';

// Time audit c: a day's prayers are missed only after the next Fajr. Clients send the
// earliest day that is still open as `openDay` when it is before `today` (no saved place:
// yesterday stays open until noon). Clients without it behave as before.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const today = day(0);
const yesterday = day(1);
const FOUR = ['fajr', 'dhuhr', 'asr', 'maghrib'];

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_open_day' });
  await Promise.all([SalatDebt.init(), SalatLog.init(), KazaUnit.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

async function signIn(uid) {
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  await request(app).post('/api/auth/verify').send({ idToken: token });
  // First use was two days ago, so yesterday is inside the counting period.
  await SalatDebt.create({ userId: uid, since: day(2), lastAccrualDate: day(2) });
  for (const p of FOUR) await updatePrayerStatus(uid, p, 'completed', yesterday);
  return (r) => r.set('Authorization', `Bearer ${token}`);
}
const owed = async (uid) => (await SalatDebt.findOne({ userId: uid })).owed.isha;
const ishaOf = async (uid) =>
  (await SalatLog.findOne({ userId: uid, date: yesterday })).prayers.isha.status;

const READS = [
  ['log', (q) => `/api/salat?date=${today}&${q}`],
  ['history', (q) => `/api/salat/history?days=7&${q}`],
  ['analytics', (q) => `/api/salat/analytics?days=7&${q}`],
  ['debt', (q) => `/api/salat/debt?${q}`],
];

describe('openDay keeps a day whose prayers are not over', () => {
  test.each(READS)('%s does not sweep it', async (name, url) => {
    const uid = `open-${name}`;
    const as = await signIn(uid);
    const res = await as(request(app).get(url(`today=${today}&openDay=${yesterday}`)));
    expect(res.status).toBe(200);
    expect(await owed(uid)).toBe(0);
    expect(await ishaOf(uid)).toBe('pending');
  });

  test.each(READS)('%s from an old client (no openDay) sweeps as before', async (name, url) => {
    const uid = `old-${name}`;
    const as = await signIn(uid);
    const res = await as(request(app).get(url(`today=${today}`)));
    expect(res.status).toBe(200);
    expect(await owed(uid)).toBe(1);
    expect(await ishaOf(uid)).toBe('missed');
  });

  test('once it closes it is counted once, and only once', async () => {
    const uid = 'close';
    const as = await signIn(uid);
    for (const q of [
      `today=${today}&openDay=${yesterday}`,
      `today=${today}&openDay=${today}`,
      `today=${today}`,
      `today=${today}&openDay=${yesterday}`,
    ])
      await as(request(app).get(`/api/salat/debt?${q}`));
    expect(await owed(uid)).toBe(1);
    expect(await KazaUnit.countDocuments({ userId: uid })).toBe(1);
    expect(await SalatDebtEvent.countDocuments({ userId: uid })).toBe(1);
  });

  test('analytics: an open day is not missed and does not end the streak', async () => {
    const uid = 'stats';
    await signIn(uid);
    const before = await getSalatAnalytics(uid, 2, today, undefined, yesterday);
    expect(before.missedCount).toBe(1); // an old client
    const open = await getSalatAnalytics(uid, 2, today, undefined, yesterday, undefined, yesterday);
    expect(open.missedCount).toBe(0);
    expect(open.perPrayer.isha.pending).toBe(1);
    expect(open.perPrayer.fajr.currentStreak).toBe(1);
  });

  test('openDay after today changes nothing', async () => {
    const uid = 'after';
    const as = await signIn(uid);
    await as(request(app).get(`/api/salat/debt?today=${yesterday}&openDay=${today}`));
    expect(await owed(uid)).toBe(0);
  });

  test('Isha logged at 00:30 is never a repaid kaza', async () => {
    const uid = 'late';
    const as = await signIn(uid);
    await as(request(app).get(`/api/salat/debt?today=${today}&openDay=${yesterday}`));
    await updatePrayerStatus(uid, 'isha', 'completed', yesterday);
    await as(request(app).get(`/api/salat/debt?today=${today}`));
    expect(await owed(uid)).toBe(0);
    expect(await debt.getDebtRepaidTotal(uid, day(5), today)).toBe(0);
  });

  test('an old tab and a new one on one account count the day once', async () => {
    const uid = 'two';
    const as = await signIn(uid);
    await as(request(app).get(`/api/salat/debt?today=${today}`)); // old tab at 00:30
    await as(request(app).get(`/api/salat/debt?today=${yesterday}`)); // new tab, prayer date
    await updatePrayerStatus(uid, 'isha', 'completed', yesterday);
    await as(request(app).get(`/api/salat/debt?today=${today}`));
    expect(await owed(uid)).toBe(0);
    expect(await KazaUnit.countDocuments({ userId: uid, status: 'owed' })).toBe(0);
  });

  test('a write queued offline and synced days later pays its one kaza back', async () => {
    const uid = 'sync';
    const as = await signIn(uid);
    await as(request(app).get(`/api/salat/debt?today=${today}`));
    expect(await owed(uid)).toBe(1);
    await as(
      request(app)
        .patch('/api/salat/prayer')
        .send({ prayer: 'isha', status: 'completed', date: yesterday })
    );
    expect(await owed(uid)).toBe(0);
  });
});

// A new person with no saved place, before noon: yesterday is still open, but it is a day
// before they started, so it is never counted (v5.194.4 counted it).
describe('someone who starts while yesterday is open', () => {
  async function newPerson(uid) {
    const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
    await request(app).post('/api/auth/verify').send({ idToken: token });
    return (r) => r.set('Authorization', `Bearer ${token}`);
  }
  const total = async (uid) => {
    const d = await SalatDebt.findOne({ userId: uid });
    return Object.values(d.owed.toObject()).reduce((a, b) => a + b, 0);
  };

  test.each(READS)('%s first: starts today and owes nothing of yesterday', async (name, url) => {
    const uid = `start-${name}`;
    const as = await newPerson(uid);
    await as(request(app).get(url(`today=${today}&openDay=${yesterday}`)));
    const d = await SalatDebt.findOne({ userId: uid });
    expect([d.since, d.lastAccrualDate]).toEqual([today, yesterday]);
    await as(request(app).get(url(`today=${today}`))); // after noon
    expect(await total(uid)).toBe(0);
    expect(await SalatLog.countDocuments({ userId: uid })).toBe(0);
  });

  test('several first reads at once agree', async () => {
    const uid = 'start-parallel';
    const as = await newPerson(uid);
    const q = `today=${today}&openDay=${yesterday}`;
    await Promise.all(READS.map(([, url]) => as(request(app).get(url(q)))));
    await as(request(app).get(`/api/salat/debt?today=${today}`));
    expect(await total(uid)).toBe(0);
  });
});
