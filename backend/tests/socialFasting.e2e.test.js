import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import CycleLog from '../src/models/CycleLog.js';
import FastingLog from '../src/models/FastingLog.js';
import SalatLog from '../src/models/SalatLog.js';
import SocialProfile from '../src/models/SocialProfile.js';
import User from '../src/models/User.js';
import ZikrDaily from '../src/models/ZikrDaily.js';

// Friends never see fasting, in any month and for anybody (owner, 2026-12-27). In Ramadan the
// days a sister does not fast would name her days, and in other months the "fast" once filled
// in for her did the same. Everyone still sees their own.

setClientDayBoundForTests(false);

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const get = async (uid, path, today) => {
  const res = await request(app)
    .get(`/api/social/${path}`)
    .query({ today, salatDay: today, timezoneOffset: 360, prayersDue: 5 })
    .set('Authorization', `Bearer ${fakeJwt({ user_id: uid, uid, email: `${uid}@example.test` })}`);
  expect(res.status).toBe(200);
  return res.body;
};
const rowSeenBy = async (viewer, uid, today) =>
  (await get(viewer, 'summary', today)).circle.find((r) => r.uid === uid);

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const shift = (day, by) =>
  new Date(Date.parse(`${day}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const range = (from, to) => {
  const out = [];
  for (let d = from; d <= to; d = shift(d, 1)) out.push(d);
  return out;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_social_fasting' });
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

/** Two friends with the same prayers and zikr; `fastDays` are hers only. */
async function friends(tag, fastDays, days) {
  const [viewer, her, other] = ['viewer', 'her', 'other'].map((r) => `${r}-${tag}`);
  for (const uid of [viewer, her, other]) {
    await User.create({ uid, email: `${uid}@example.test` });
    await SocialProfile.create({
      userId: uid,
      inviteCode: `code-${uid}`,
      friends: [viewer, her, other].filter((x) => x !== uid),
      visibility: 'detail',
    });
  }
  for (const userId of [her, other]) {
    await ZikrDaily.insertMany(
      days.map((d) => ({
        userId,
        date: new Date(`${d}T00:00:00Z`),
        zikrType: 'SubhanAllah',
        count: 120,
      }))
    );
    await SalatLog.insertMany(
      days.map((date) => ({
        userId,
        date,
        prayers: Object.fromEntries(PRAYERS.map((p) => [p, { status: 'completed' }])),
      }))
    );
  }
  await FastingLog.insertMany(
    fastDays.map((date) => ({ userId: her, date, category: 'ramadan', status: 'completed' }))
  );
  return { viewer, her, other };
}

const strip = ({ uid, displayName, ...row }) => row;

describe('fasting in a friend’s row', () => {
  test('is absent every day of Ramadan, on her days and on the others', async () => {
    const days = range('2026-02-20', '2026-03-05');
    const hers = range('2026-02-26', '2026-03-02');
    const { viewer, her } = await friends(
      'ramadan',
      days.filter((d) => !hers.includes(d)),
      days
    );
    await CycleLog.create({ userId: her, startDate: hers[0], endDate: hers.at(-1) });
    const shapes = new Set();
    for (const day of days) {
      const row = await rowSeenBy(viewer, her, day);
      for (const key of ['fastedToday', 'fastsThisMonth', 'actsToday']) {
        expect(row).not.toHaveProperty(key);
      }
      expect(row.week).not.toHaveProperty('fasts');
      shapes.add(Object.keys(row).sort().join());
    }
    expect(shapes.size).toBe(1); // the same fields on every day
  });

  test('is absent in an ordinary month too, where she never fasts', async () => {
    const days = range('2026-06-06', '2026-06-18');
    const { viewer, her } = await friends('ordinary', [], days);
    await CycleLog.create({ userId: her, startDate: '2026-06-10', endDate: '2026-06-14' });
    for (const day of days)
      expect(await rowSeenBy(viewer, her, day)).not.toHaveProperty('fastedToday');
  });

  test('cannot be worked out from the numbers either: with or without fasts the row is the same', async () => {
    const days = range('2026-02-20', '2026-02-26');
    const { viewer, her, other } = await friends('numbers', days, days);
    for (const day of days) {
      expect(strip(await rowSeenBy(viewer, her, day))).toEqual(
        strip(await rowSeenBy(viewer, other, day))
      );
    }
    const { allTime } = await get(viewer, 'alltime', days.at(-1));
    expect(allTime[her]).toBe(allTime[other]);
  });

  test('stays in a person’s own row, and in their own Noor', async () => {
    const days = range('2026-02-20', '2026-02-26');
    const { viewer, her } = await friends('own', days, days);
    const today = days.at(-1);
    const own = await rowSeenBy(her, her, today);
    expect(own.fastedToday).toBe(true);
    expect(own.fastsThisMonth).toBe(7);
    expect(own.week.fasts).toBeGreaterThan(0);
    expect(own.actsToday).toBeGreaterThan(0);
    expect(own.score).toBeGreaterThan((await rowSeenBy(viewer, her, today)).score);
    expect((await get(her, 'alltime', today)).allTime[her]).toBeGreaterThan(
      (await get(viewer, 'alltime', today)).allTime[her]
    );
  });
});
