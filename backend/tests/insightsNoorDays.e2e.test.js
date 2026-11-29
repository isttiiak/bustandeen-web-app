import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import CycleLog from '../src/models/CycleLog.js';
import FastingLog from '../src/models/FastingLog.js';
import QuranLog from '../src/models/QuranLog.js';
import SalatLog from '../src/models/SalatLog.js';
import SocialProfile from '../src/models/SocialProfile.js';
import ZikrDaily from '../src/models/ZikrDaily.js';
import ZikrGoal from '../src/models/ZikrGoal.js';
import ZikrStreak from '../src/models/ZikrStreak.js';
import { getWorshipCorrelation } from '../src/services/insights.service.js';
import { getNoorSummary } from '../src/services/noor.service.js';
import { updatePrayerStatus } from '../src/services/salat.service.js';
import { getResets } from '../src/services/statsReset.service.js';

// Time audit j, M10, M11, M12, M21: each area is read on its own day.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_insights_days' });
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
const pray = async (uid, date, prayers = FIVE) => {
  for (const p of prayers) await updatePrayerStatus(uid, p, 'completed', date);
};
const zikr = (uid, date, count = 100) =>
  ZikrDaily.create({
    userId: uid,
    zikrType: 'SubhanAllah',
    date: new Date(`${date}T00:00:00.000Z`),
    count,
  });
const quran = (uid, date, ayat) => QuranLog.create({ userId: uid, date, ayat });
const fast = (uid, date, status = 'completed') =>
  FastingLog.create({ userId: uid, date, category: 'voluntary', status });

describe('insights compare finished days only (j)', () => {
  test('the day still open changes nothing, whatever is on it', async () => {
    const u = 'in-open';
    for (const n of [1, 2, 3]) {
      await fast(u, day(n));
      await pray(u, day(n));
      await zikr(u, day(n));
      await quran(u, day(n), 20);
    }
    const before = await getWorshipCorrelation(u, 30, day(0), 0);
    await fast(u, day(0));
    await pray(u, day(0), ['fajr']);
    await zikr(u, day(0), 3);
    const after = await getWorshipCorrelation(u, 30, day(0), 0);
    expect(after).toEqual(before);
    expect(after.fastingDays).toEqual({
      days: 3,
      avgSalatCompletionPct: 100,
      avgZikrCount: 100,
      avgQuranUnits: 20,
    });
  });

  test('the window is that many finished days', async () => {
    const r = await getWorshipCorrelation('in-window', 30, day(0), 0);
    expect(r.fastingDays.days + r.nonFastingDays.days).toBe(30);
  });

  test('prayers excused by Rayhanah are not missed prayers', async () => {
    const u = 'in-excused';
    for (const n of [6, 7, 8]) await fast(u, day(n));
    for (const n of [1, 2, 6, 7, 8]) await pray(u, day(n));
    await CycleLog.create({ userId: u, type: 'hayd', startDate: day(5), endDate: day(3) });
    const r = await getWorshipCorrelation(u, 8, day(0), 0);
    expect(r.nonFastingDays.days).toBe(5);
    expect(r.nonFastingDays.avgSalatCompletionPct).toBe(100);
  });
});

describe('Noor on the day a Rayhanah episode starts or ends (M10)', () => {
  const episode = (u, startMark, start = day(0), end = null) =>
    CycleLog.create({ userId: u, type: 'hayd', startDate: start, endDate: end, startMark });

  test('the prayers prayed before it started count', async () => {
    const u = 'noor-start';
    await episode(u, { slot: 'maghrib', prayed: false, enough: false });
    await pray(u, day(0), ['fajr', 'dhuhr', 'asr']);
    const s = await getNoorSummary(u, day(0));
    expect(s.today.base).toBe(30);
    expect(s.today.acts).toBe(3);
  });

  test('it is never lower than the score of a rest day', async () => {
    const u = 'noor-start-zikr';
    await episode(u, { slot: 'fajr', prayed: true });
    await ZikrGoal.create({ userId: u, dailyTarget: 100 });
    await zikr(u, day(0));
    expect((await getNoorSummary(u, day(0))).today.base).toBe(40);
  });

  test('a day with all five excused is scored as before', async () => {
    const u = 'noor-full';
    await episode(u, null, day(3));
    await pray(u, day(1));
    const s = await getNoorSummary(u, day(1));
    expect(s.today.score).toBe(0);
  });

  test('a day outside an episode is scored as before', async () => {
    const u = 'noor-plain';
    await pray(u, day(0));
    expect((await getNoorSummary(u, day(0))).today.base).toBe(50);
  });
});

describe('the friends circle', () => {
  const summary = (as, q) => as(request(app).get(`/api/social/summary?${q}`));
  const me = (res) => res.body.circle.find((f) => f.isMe);

  test('salat and Noor are read on the prayer date, zikr and Quran on the counter day (M12)', async () => {
    const u = 'm12';
    const as = await signIn(u);
    await ZikrGoal.create({ userId: u, dailyTarget: 100 });
    // Thursday 20:00 in the Hijri day: the counter day is already Friday.
    const [thu, fri] = [day(0), day(-1)];
    await pray(u, thu, ['fajr', 'dhuhr', 'asr', 'maghrib']);
    await zikr(u, thu, 100);
    await zikr(u, fri, 7);
    await quran(u, fri, 3);
    const row = me(await summary(as, `today=${fri}&salatDay=${thu}&prayersDue=4&timezoneOffset=0`));
    expect([row.salatToday, row.prayersDue]).toEqual([4, 4]);
    expect([row.zikrToday, row.quranPagesToday]).toEqual([7, 3]);
    // The score belongs to the prayer date: it does not fall when the counter day changes.
    expect(row.score).toBe((await getNoorSummary(u, thu)).today.score);
  });

  test('an old client (no salatDay) is read on its one day, as before', async () => {
    const u = 'm12-old';
    const as = await signIn(u);
    await pray(u, day(0), ['fajr']);
    const row = me(await summary(as, `today=${day(0)}&timezoneOffset=0`));
    expect(row.salatToday).toBe(1);
    expect(typeof row.prayersDue).toBe('number');
  });

  test.each(['prayersDue=6', 'prayersDue=-1', 'salatDay=2031-01-01'])(
    '%s is refused',
    async (q) => {
      const as = await signIn('m12-bad');
      expect((await summary(as, `today=${day(0)}&${q}`)).status).toBe(400);
    }
  );

  test("reading a friend's row writes nothing to their streak record (M11)", async () => {
    const as = await signIn('m11-viewer');
    await signIn('m11-friend');
    await SocialProfile.create({
      userId: 'm11-viewer',
      inviteCode: 'M11VIEWER',
      visibility: 'detail',
      friends: ['m11-friend'],
    });
    await SocialProfile.create({
      userId: 'm11-friend',
      inviteCode: 'M11FRIEND',
      visibility: 'detail',
      friends: ['m11-viewer'],
    });
    await ZikrGoal.create({ userId: 'm11-friend', dailyTarget: 10 });
    await zikr('m11-friend', day(0), 20);
    const res = await summary(as, `today=${day(0)}&timezoneOffset=0`);
    expect(res.body.circle.find((f) => f.uid === 'm11-friend').zikrStreak).toBe(1);
    expect(await ZikrStreak.countDocuments({ userId: 'm11-friend' })).toBe(0);
  });

  test('a rest day that began after prayers shows no fewer prayers than were prayed', async () => {
    const u = 'm10-row';
    const as = await signIn(u);
    await CycleLog.create({
      userId: u,
      type: 'hayd',
      startDate: day(0),
      endDate: null,
      startMark: { slot: 'maghrib', prayed: false, enough: false },
    });
    await pray(u, day(0), ['fajr', 'dhuhr', 'asr']);
    const row = me(
      await summary(as, `today=${day(0)}&salatDay=${day(0)}&prayersDue=5&timezoneOffset=0`)
    );
    expect(row.salatToday).toBe(3);
  });
});

describe('a fresh start begins on each area’s own day (M21)', () => {
  const ALL = ['zikr', 'salat', 'fasting', 'quran'];
  const reset = (as, body) => as(request(app).post('/api/stats/reset')).send(body);
  const dates = async (u) => {
    const r = await getResets(u);
    return ALL.map((a) => r[a].date);
  };

  test('salat on the prayer date, fasting on the fast date, the rest on the counter day', async () => {
    const as = await signIn('m21');
    const res = await reset(as, {
      areas: ALL,
      today: day(-1),
      salatDay: day(1),
      fastDay: day(0),
    });
    expect(res.status).toBe(200);
    expect(await dates('m21')).toEqual([day(-1), day(1), day(0), day(-1)]);
  });

  test('twice on one day adds nothing', async () => {
    const as = await signIn('m21-twice');
    const body = { areas: ALL, today: day(0), salatDay: day(1), fastDay: day(0) };
    await reset(as, body);
    await reset(as, body);
    const r = await getResets('m21-twice');
    expect(ALL.map((a) => r[a].history.length)).toEqual([1, 1, 1, 1]);
  });

  test('an old client uses its one day for every area, as before', async () => {
    const as = await signIn('m21-old');
    await reset(as, { areas: ALL, today: day(0) });
    expect(await dates('m21-old')).toEqual([day(0), day(0), day(0), day(0)]);
  });
});

test('SalatLog rows are only read here', async () => {
  // The summary and the insights never create a row for a day that was only viewed.
  expect(await SalatLog.countDocuments({ userId: 'in-window' })).toBe(0);
});
