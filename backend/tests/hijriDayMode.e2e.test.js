import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import KazaUnit from '../src/models/KazaUnit.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatLog from '../src/models/SalatLog.js';
import User from '../src/models/User.js';
import ZikrDaily from '../src/models/ZikrDaily.js';
import ZikrGoal from '../src/models/ZikrGoal.js';
import * as debt from '../src/services/salatDebt.service.js';
import { getSalatAnalytics, updatePrayerStatus } from '../src/services/salat.service.js';
import { getStreakStatus } from '../src/services/streak.service.js';

// Time audit a and l: the Hijri day mode (`maghrib`) used to store Fajr, Dhuhr and Asr
// under the date before, so the first update of the app would count three prayers that
// were prayed. Owner, 2026-11-29: the server does not count the two dates around a person's
// switch, and the app asks them to confirm those prayers. Nothing stored is changed.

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
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_hijri_day' });
  await Promise.all([SalatDebt.init(), SalatLog.init(), KazaUnit.init(), User.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

async function signIn(uid, dayStartMode = 'maghrib') {
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  await request(app).post('/api/auth/verify').send({ idToken: token });
  await User.updateOne({ uid }, { $set: { dayStartMode } });
  return (r) => r.set('Authorization', `Bearer ${token}`);
}
const pray = async (uid, date, prayers = FIVE) => {
  for (const p of prayers) await updatePrayerStatus(uid, p, 'completed', date);
};
const owed = async (uid) => {
  const d = await SalatDebt.findOne({ userId: uid });
  return Object.values(d.owed.toObject()).reduce((a, b) => a + b, 0);
};
const statuses = async (uid, date) => {
  const log = await SalatLog.findOne({ userId: uid, date });
  return FIVE.map((p) => log?.prayers[p].status ?? 'pending');
};
const debtOf = (as, q) => as(request(app).get(`/api/salat/debt?${q}`));

/** The rows of a person in the old mode who prayed everything, at noon of `s`: the row of
 * the day before holds the Fajr and Dhuhr of `s`, and no Asr yet. */
async function oldRows(uid, s) {
  await SalatDebt.create({ userId: uid, since: day(s + 4), lastAccrualDate: day(s + 2) });
  await pray(uid, day(s + 3));
  await pray(uid, day(s + 2));
  await pray(uid, day(s + 1), ['fajr', 'dhuhr', 'maghrib', 'isha']);
}

describe('the switch to prayer dates', () => {
  test('someone who prayed everything owes nothing, whatever is read first and in parallel', async () => {
    const uid = 'hijri-switch';
    const as = await signIn(uid);
    await oldRows(uid, 1); // the update arrives yesterday at noon
    const q = `today=${day(1)}&prayerDates=1`;
    await Promise.all([
      debtOf(as, q),
      as(request(app).get(`/api/salat?date=${day(1)}&${q}`)),
      as(request(app).get(`/api/salat/history?days=7&${q}`)),
      as(request(app).get(`/api/salat/analytics?days=7&${q}`)),
    ]);
    // After the update the rest of yesterday is stored on its own date.
    await pray(uid, day(1), ['asr', 'maghrib', 'isha']);
    const res = await debtOf(as, `today=${day(0)}&prayerDates=1`);
    expect(res.status).toBe(200);
    expect(await owed(uid)).toBe(0);
    expect(await KazaUnit.countDocuments({ userId: uid })).toBe(0);
    // Nothing stored is rewritten: the open marks stay open, and the app asks about them.
    expect(await statuses(uid, day(2))).toEqual([
      'completed',
      'completed',
      'pending',
      'completed',
      'completed',
    ]);
    expect(res.body.confirmDates).toEqual([day(2), day(1)]);
  });

  test('a confirmed prayer is kept, a missed one is counted once, and then nothing is asked', async () => {
    const uid = 'hijri-confirm';
    const as = await signIn(uid);
    await oldRows(uid, 1);
    const q = `today=${day(0)}&prayerDates=1`;
    await debtOf(as, `today=${day(1)}&prayerDates=1`);
    await pray(uid, day(1), ['asr', 'maghrib', 'isha']);
    await debtOf(as, q);
    await updatePrayerStatus(uid, 'asr', 'completed', day(2));
    expect((await debtOf(as, q)).body.confirmDates).toEqual([day(1)]);
    await updatePrayerStatus(uid, 'fajr', 'completed', day(1));
    await updatePrayerStatus(uid, 'dhuhr', 'missed', day(1));
    expect((await debtOf(as, q)).body.confirmDates).toEqual([]);
    expect(await owed(uid)).toBe(1);
  });

  test('the dates after the switch are counted as usual', async () => {
    const uid = 'hijri-after';
    const as = await signIn(uid);
    await oldRows(uid, 2);
    await User.updateOne({ uid }, { $set: { prayerDatesFrom: day(2) } });
    await debtOf(as, `today=${day(0)}&prayerDates=1`);
    expect(await owed(uid)).toBe(5); // yesterday only
    expect(await statuses(uid, day(1))).toEqual(FIVE.map(() => 'missed'));
  });

  test('an old tab that still counts by the old day changes nothing that was held', async () => {
    const uid = 'hijri-old-tab';
    const as = await signIn(uid);
    await oldRows(uid, 1);
    await debtOf(as, `today=${day(1)}&prayerDates=1`);
    for (const q of [`today=${day(2)}`, `today=${day(1)}`, `today=${day(0)}`]) await debtOf(as, q);
    expect(await owed(uid)).toBe(0);
  });

  test('the first update is the only switch', async () => {
    const uid = 'hijri-once';
    const as = await signIn(uid);
    await oldRows(uid, 1);
    await debtOf(as, `today=${day(1)}&prayerDates=1`);
    await debtOf(as, `today=${day(0)}&prayerDates=1`);
    expect((await User.findOne({ uid })).prayerDatesFrom).toBe(day(1));
  });

  test('the held dates are not "missed" in the analytics', async () => {
    const uid = 'hijri-analytics';
    const as = await signIn(uid);
    await oldRows(uid, 1);
    await debtOf(as, `today=${day(1)}&prayerDates=1`);
    await pray(uid, day(1), ['asr', 'maghrib', 'isha']);
    const a = await getSalatAnalytics(uid, 4, day(0), undefined, day(3));
    expect(a.missedCount).toBe(0);
  });
});

describe('everyone else is untouched', () => {
  test('an old client in this mode is swept as before', async () => {
    const uid = 'hijri-old-client';
    const as = await signIn(uid);
    await oldRows(uid, 1);
    await debtOf(as, `today=${day(1)}`);
    expect(await owed(uid)).toBe(1);
    expect((await User.findOne({ uid })).prayerDatesFrom).toBeUndefined();
  });

  test.each(['fajr', 'midnight'])('%s mode: no date is held', async (mode) => {
    const uid = `hijri-${mode}`;
    const as = await signIn(uid, mode);
    await SalatDebt.create({ userId: uid, since: day(3), lastAccrualDate: day(2) });
    const res = await debtOf(as, `today=${day(0)}&prayerDates=1`);
    expect(await owed(uid)).toBe(5);
    expect(res.body.confirmDates).toEqual([]);
  });

  test('choosing the Hijri day in the new app has no old rows, so no date is held', async () => {
    const uid = 'hijri-new-choice';
    const as = await signIn(uid, 'fajr');
    await SalatDebt.create({ userId: uid, since: day(3), lastAccrualDate: day(2) });
    const res = await as(request(app).patch('/api/user/me')).send({
      dayStartMode: 'maghrib',
      prayerDatesFrom: day(1),
    });
    expect(res.status).toBe(200);
    expect(res.body.user.prayerDatesFrom).toBeUndefined();
    await debtOf(as, `today=${day(0)}&prayerDates=1`);
    expect(await owed(uid)).toBe(5);
  });

  test('leaving the old mode in Settings is a switch too', async () => {
    const uid = 'hijri-leave';
    const as = await signIn(uid);
    await oldRows(uid, 1);
    await as(request(app).patch('/api/user/me')).send({
      dayStartMode: 'fajr',
      prayerDatesFrom: day(1),
    });
    await pray(uid, day(1), ['asr', 'maghrib', 'isha']);
    const res = await debtOf(as, `today=${day(0)}`);
    expect(await owed(uid)).toBe(0);
    expect(res.body.confirmDates).toEqual([day(2), day(1)]);
  });

  test('an old client may still change the mode without the new field', async () => {
    const uid = 'hijri-old-patch';
    const as = await signIn(uid, 'fajr');
    const res = await as(request(app).patch('/api/user/me')).send({ dayStartMode: 'maghrib' });
    expect(res.status).toBe(200);
    expect((await User.findOne({ uid })).prayerDatesFrom).toBeUndefined();
  });

  test('a prayer queued offline for a held date lands on its date and owes nothing', async () => {
    const uid = 'hijri-offline';
    const as = await signIn(uid);
    await oldRows(uid, 3);
    await debtOf(as, `today=${day(0)}&prayerDates=1`);
    await User.updateOne({ uid }, { $set: { prayerDatesFrom: day(3) } });
    const before = await owed(uid);
    const res = await as(request(app).patch('/api/salat/prayer')).send({
      prayer: 'asr',
      status: 'completed',
      date: day(4),
    });
    expect(res.status).toBe(200);
    expect(await owed(uid)).toBeLessThanOrEqual(before);
  });
});

describe('the zikr streak over the new name of the day', () => {
  const zikr = async (uid, ago) =>
    ZikrDaily.create({
      userId: uid,
      zikrType: 'SubhanAllah',
      date: new Date(`${day(ago)}T00:00:00.000Z`),
      count: 100,
    });
  const streak = async (uid) => (await getStreakStatus(uid, 0, day(0))).currentStreak;

  async function person(uid, from, days) {
    await User.create({ uid, email: `${uid}@test.dev`, dayStartMode: 'maghrib', ...from });
    await ZikrGoal.create({ userId: uid, dailyTarget: 100, graceDays: 0 });
    for (const ago of days) await zikr(uid, ago);
  }

  test('one date skipped at the switch is forgiven once, even with no grace days', async () => {
    await person('z1', { prayerDatesFrom: day(3) }, [0, 1, 2, 4, 5, 6]);
    expect(await streak('z1')).toBe(6);
  });
  test('a second skipped date is not', async () => {
    await person('z2', { prayerDatesFrom: day(3) }, [0, 1, 2, 5, 6]);
    expect(await streak('z2')).toBe(3);
  });
  test('nor a date away from the switch', async () => {
    await person('z3', { prayerDatesFrom: day(5) }, [0, 1, 3, 4, 5]);
    expect(await streak('z3')).toBe(2);
  });
  test('nor anyone who did not switch', async () => {
    await person('z4', {}, [0, 1, 2, 4, 5, 6]);
    await person('z5', { prayerDatesFrom: null }, [0, 1, 2, 4, 5, 6]);
    expect([await streak('z4'), await streak('z5')]).toEqual([3, 3]);
  });
});

describe('zikr of the coming date', () => {
  const add = (as, hours) =>
    as(request(app).post('/api/zikr/increment')).send({
      zikrType: 'SubhanAllah',
      amount: 1,
      ts: Date.now() + hours * 3_600_000,
      timezoneOffset: 0,
    });
  test('near the polar night Maghrib is before noon: the noon of its day is over 24 hours ahead', async () => {
    const as = await signIn('hijri-polar');
    expect((await add(as, 25)).status).toBe(200);
    expect((await add(as, 30)).status).toBe(400);
  });
});

test('the sweep itself still counts a day once (concurrent callers)', async () => {
  const uid = 'hijri-race';
  await signIn(uid);
  await SalatDebt.create({ userId: uid, since: day(4), lastAccrualDate: day(3) });
  await User.updateOne({ uid }, { $set: { prayerDatesFrom: day(1) } });
  await Promise.all(Array.from({ length: 5 }, () => debt.ensureCaughtUp(uid, day(0))));
  expect(await owed(uid)).toBe(0);
});
