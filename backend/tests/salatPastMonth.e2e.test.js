import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatLog from '../src/models/SalatLog.js';

// A past month in Salat analytics (time audit M7): the window ends on `until`, while
// `today` stays the real day, because the missed-prayer sweep stops there.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const DAY = 86_400_000;
const today = new Date().toISOString().slice(0, 10);
const back = (n) => new Date(Date.parse(`${today}T12:00:00Z`) - n * DAY).toISOString().slice(0, 10);
const until = back(40);
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_past_month' });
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

async function log(uid, date, statuses) {
  const doc = new SalatLog({ userId: uid, date });
  for (const [p, s] of Object.entries(statuses)) doc.prayers[p].status = s;
  await doc.save();
}
const all = (s) => Object.fromEntries(PRAYERS.map((p) => [p, s]));

describe('a past month in Salat analytics', () => {
  test('is read up to `until`, and its last day is a finished day', async () => {
    const as = await signIn('pm1');
    await log('pm1', back(42), all('completed'));
    await log('pm1', back(41), all('completed'));
    await log('pm1', until, { fajr: 'completed' }); // four never marked
    const res = await as(
      request(app).get(`/api/salat/analytics?days=3&today=${today}&until=${until}`)
    );
    expect(res.status).toBe(200);
    expect(res.body.completedCount).toBe(11);
    expect(res.body.missedCount).toBe(4);
    expect(res.body.last7Days.at(-1).date).toBe(until);
    expect(res.body.calendarData.at(-1).date).toBe(until);
    expect(res.body.weeklyMosqueTrend.at(-1).weekEnd).toBe(until);
    // The window's last day was not full, so the streak had ended by then.
    expect(res.body.currentStreak).toBe(0);
    expect(res.body.bestStreak).toBe(2);
  });

  test('the sweep still runs to the real today, not to `until`', async () => {
    const as = await signIn('pm2');
    await as(request(app).get(`/api/salat/analytics?days=30&today=${today}&until=${until}`));
    const debt = await SalatDebt.findOne({ userId: 'pm2' });
    expect(debt.lastAccrualDate).toBe(back(1));
  });

  test('the kaza chart ends on `until`', async () => {
    const as = await signIn('pm3');
    const res = await as(
      request(app).get(`/api/salat/debt/history?days=30&today=${today}&until=${until}`)
    );
    expect(res.status).toBe(200);
    expect(res.body.weeks.at(-1).weekEnd).toBe(until);
  });

  test('`until` after today is read as today; a bad one is refused', async () => {
    const as = await signIn('pm4');
    const ahead = await as(
      request(app).get(`/api/salat/analytics?days=7&today=${today}&until=2099-01-01`)
    );
    expect(ahead.status).toBe(200);
    expect(ahead.body.last7Days.at(-1).date).toBe(today);
    const bad = await as(request(app).get('/api/salat/analytics?days=7&until=nope'));
    expect(bad.status).toBe(400);
  });

  test('an old client without `until` gets exactly what it got before', async () => {
    const as = await signIn('pm5');
    await log('pm5', today, { fajr: 'completed' });
    const res = await as(request(app).get(`/api/salat/analytics?days=7&today=${today}`));
    expect(res.status).toBe(200);
    expect(res.body.last7Days.at(-1).date).toBe(today);
    expect(res.body.perPrayer.isha.pending).toBe(1); // today is still open
  });
});
