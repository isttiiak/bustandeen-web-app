import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import CycleLog from '../src/models/CycleLog.js';
import FastingLog from '../src/models/FastingLog.js';
import HifzLog from '../src/models/HifzLog.js';
import QuranLog from '../src/models/QuranLog.js';
import SalatLog from '../src/models/SalatLog.js';
import SocialProfile from '../src/models/SocialProfile.js';
import User from '../src/models/User.js';
import ZikrDaily from '../src/models/ZikrDaily.js';
import * as cycle from '../src/services/cycle.service.js';
import * as fasting from '../src/services/fasting.service.js';
import * as hifz from '../src/services/hifz.service.js';
import * as quran from '../src/services/quran.service.js';
import * as social from '../src/services/social.service.js';
import { getSalatAnalytics } from '../src/services/salat.service.js';
import { getStreakStatus } from '../src/services/streak.service.js';

// Rayhanah and the streaks, over the whole app: an excused day is neither done nor missed.
// It keeps a streak alive and adds nothing to it, however long ago the episode ended and
// whatever window the screen shows. What she logged is never changed.

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const day = (d) => `2026-0${d}`; // day('3-05')
const shift = (d, by) =>
  new Date(Date.parse(`${d}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const range = (from, to) => {
  const out = [];
  for (let d = from; d <= to; d = shift(d, 1)) out.push(d);
  return out;
};
const done = (ids = PRAYERS) => Object.fromEntries(ids.map((p) => [p, { status: 'completed' }]));
const prayAll = (userId, days) =>
  SalatLog.insertMany(days.map((date) => ({ userId, date, prayers: done() })));

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_rayhanah_streaks' });
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('salat streak', () => {
  // All five on 1 to 28 Feb (28 days), a period on 1 to 7 March, all five on 8 to 10 March.
  const U = 'streak-window';
  const TODAY = day('3-10');
  const analytics = (userId, days, until) =>
    getSalatAnalytics(userId, days, TODAY, undefined, day('2-01'), until, TODAY);

  beforeAll(async () => {
    await prayAll(U, [...range(day('2-01'), day('2-28')), ...range(day('3-08'), TODAY)]);
    await CycleLog.create({ userId: U, startDate: day('3-01'), endDate: day('3-07') });
  });

  test('is alive after the period, in every window, and the excused days add nothing', async () => {
    for (const days of [7, 10, 30, 90, 3650]) {
      const a = await analytics(U, days);
      expect(a.currentStreak).toBe(31); // 28 + 3, not 38 and not 3
      expect(a.bestStreak).toBe(31);
      expect(a.perPrayer.fajr.currentStreak).toBe(31);
      expect(a.missedCount).toBe(0);
    }
  });

  test('the answer carries no mark that a day was excused: the client saves it on the device', async () => {
    const text = JSON.stringify(await analytics(U, 30));
    expect(text).not.toMatch(/excus|cycle|rayhanah|hayd/i);
  });

  test('during the period the streak stands still', async () => {
    const a = await getSalatAnalytics(
      U,
      4,
      day('3-04'),
      undefined,
      day('2-01'),
      undefined,
      day('3-04')
    );
    expect(a.currentStreak).toBe(28);
  });

  test('a missed prayer before the period still ends the streak there', async () => {
    const M = 'streak-missed-before';
    await prayAll(M, [...range(day('2-01'), day('2-27')), ...range(day('3-08'), TODAY)]);
    await SalatLog.create({ userId: M, date: day('2-28'), prayers: done(PRAYERS.slice(1)) });
    await CycleLog.create({ userId: M, startDate: day('3-01'), endDate: day('3-07') });
    const a = await analytics(M, 10);
    expect(a.currentStreak).toBe(3);
    expect(a.perPrayer.fajr.currentStreak).toBe(3);
    expect(a.perPrayer.isha.currentStreak).toBe(31);
  });

  test('the same gap with no period is missed and ends the streak', async () => {
    const C = 'streak-control';
    await prayAll(C, [...range(day('2-01'), day('2-28')), ...range(day('3-08'), TODAY)]);
    expect((await analytics(C, 30)).currentStreak).toBe(3);
  });

  test('a start and an end day: owed prayers count, excused ones add nothing to their own streak', async () => {
    const P = 'streak-partial';
    await prayAll(P, range(day('2-25'), day('2-28')));
    // Began in Asr, not prayed, not enough time: Fajr and Dhuhr owed. Ended in Asr: Dhuhr on owed.
    await CycleLog.create({
      userId: P,
      startDate: day('3-01'),
      endDate: day('3-05'),
      startMark: { slot: 'asr', prayed: false, enough: false },
      endMark: { slot: 'asr', enough: true },
    });
    await SalatLog.create({ userId: P, date: day('3-01'), prayers: done(['fajr', 'dhuhr']) });
    await SalatLog.create({ userId: P, date: day('3-05'), prayers: done(PRAYERS.slice(1)) });
    await prayAll(P, range(day('3-06'), TODAY));
    const a = await getSalatAnalytics(P, 30, TODAY, undefined, day('2-25'), undefined, TODAY);
    expect(a.currentStreak).toBe(11); // 4 + start day + end day + 5
    expect(a.perPrayer.fajr.currentStreak).toBe(10); // not the end day
    expect(a.perPrayer.dhuhr.currentStreak).toBe(11);
    expect(a.perPrayer.isha.currentStreak).toBe(10); // not the start day
  });

  test('a fresh start is still the floor, and a streak longer than one read is whole', async () => {
    const L = 'streak-long';
    await prayAll(L, range('2025-08-01', TODAY)); // 222 days, read in chunks of 120
    const open = await getSalatAnalytics(L, 7, TODAY, undefined, '2025-08-01', undefined, TODAY);
    expect(open.currentStreak).toBe(222);
    const reset = await getSalatAnalytics(L, 7, TODAY, day('3-05'), '2025-08-01', undefined, TODAY);
    expect(reset.currentStreak).toBe(6);
  });
});

describe('editing the dates of an episode', () => {
  const START = day('3-01');
  const excusedOn = async (u, d) =>
    (await cycle.getSummary(u, TODAY_E)).excusedDays.find((x) => x.date === d)?.excused ?? [];
  const TODAY_E = day('3-06');
  const open = async (u) =>
    cycle.startCycle(u, START, 'hayd', { slot: 'morning' }).then((r) => {
      expect(r.ok).toBe(true);
      return String(r.log._id);
    });

  test('the answer sent with a new end date decides that day, as in the end dialog', async () => {
    const id = await open('edit-mark');
    const edit = await cycle.editCycleLog('edit-mark', id, {
      endDate: TODAY_E,
      endMark: { slot: 'dhuhr', enough: true },
    });
    expect(edit.ok).toBe(true);
    expect(await excusedOn('edit-mark', TODAY_E)).toEqual(['fajr']); // Dhuhr on is owed

    // Another day needs its own answer; the old one does not move with the date
    await cycle.editCycleLog('edit-mark', id, {
      endDate: day('3-05'),
      endMark: { slot: 'isha', enough: true },
    });
    expect((await CycleLog.findById(id)).endMark.slot).toBe('isha');
    expect(await excusedOn('edit-mark', TODAY_E)).toEqual([]);
    expect(await excusedOn('edit-mark', day('3-05'))).not.toContain('isha');
  });

  test('reopening keeps no end answer, even if one is sent', async () => {
    const id = await open('edit-reopen');
    await cycle.endCycle('edit-reopen', TODAY_E, { slot: 'dhuhr', enough: true });
    await cycle.editCycleLog('edit-reopen', id, {
      endDate: null,
      endMark: { slot: 'dhuhr', enough: true },
    });
    expect((await CycleLog.findById(id)).endMark).toBeFalsy();
  });

  test('the end can be logged several days late', async () => {
    const id = await open('late-end');
    const r = await cycle.endCycle('late-end', day('3-03'), { slot: 'asr', enough: true });
    expect(r.ok).toBe(true);
    expect(String(r.log._id)).toBe(id);
    expect(await excusedOn('late-end', day('3-02'))).toEqual(PRAYERS);
    for (const d of [day('3-04'), day('3-05'), TODAY_E])
      expect(await excusedOn('late-end', d)).toEqual([]);
  });
});

describe('the cycle summary', () => {
  test('names every excused day of a finished episode, not only its start and end', async () => {
    const U = 'summary-finished';
    await CycleLog.create({
      userId: U,
      startDate: day('3-01'),
      endDate: day('3-04'),
      endMark: { slot: 'asr', enough: true },
    });
    const s = await cycle.getSummary(U, day('3-20'));
    expect(s.active).toBeNull();
    const whole = [day('3-01'), day('3-02'), day('3-03')].map((date) => ({
      date,
      excused: PRAYERS,
    }));
    expect(s.excusedDays).toEqual([...whole, { date: day('3-04'), excused: ['fajr'] }]);
    expect(s.partialDays).toEqual([{ date: day('3-04'), excused: ['fajr'] }]);
  });
});

describe('the other streaks', () => {
  const U = 'streak-others';
  const FRIEND = 'streak-friend';
  const TODAY = day('3-10');
  const ACTIVE = [...range(day('2-20'), day('2-28')), ...range(day('3-08'), TODAY)]; // 9 + 3
  const monThu = (days) => days.filter((d) => [1, 4].includes(new Date(`${d}T12:00Z`).getUTCDay()));

  const seed = async (userId) => {
    await QuranLog.insertMany(ACTIVE.map((date) => ({ userId, date, ayat: 10 })));
    await HifzLog.insertMany(ACTIVE.map((date) => ({ userId, date, newCount: 1 })));
    await ZikrDaily.insertMany(
      ACTIVE.map((d) => ({
        userId,
        date: new Date(`${d}T00:00:00Z`),
        zikrType: 'SubhanAllah',
        count: 100,
      }))
    );
    await FastingLog.insertMany(
      monThu(ACTIVE).map((date) => ({
        userId,
        date,
        category: 'voluntary',
        voluntaryKind: 'mon_thu',
        status: 'completed',
      }))
    );
  };

  beforeAll(async () => {
    await seed(U);
    await seed('streak-others-control');
    await CycleLog.create({ userId: U, startDate: day('3-01'), endDate: day('3-07') });
  });

  test('Quran, hifz and Monday/Thursday fasts are carried over the period and gain nothing', async () => {
    expect(await quran.getSummary(U, TODAY)).toMatchObject({ streak: 12, bestStreak: 12 });
    expect(await hifz.getSummary(U, TODAY)).toMatchObject({ streak: 12, bestStreak: 12 });
    const { stats } = await fasting.getSummary(U, TODAY);
    expect(stats.monThuStreak).toBe(monThu(ACTIVE).length);
    expect(stats.bestMonThuStreak).toBe(monThu(ACTIVE).length);
  });

  test('without a period the same gap ends them', async () => {
    const C = 'streak-others-control';
    expect((await quran.getSummary(C, TODAY)).streak).toBe(3);
    expect((await hifz.getSummary(C, TODAY)).streak).toBe(3);
    expect((await fasting.getSummary(C, TODAY)).stats.monThuStreak).toBe(1);
  });

  test('zikr is open to her on those days, so its rule does not change', async () => {
    expect((await getStreakStatus(U, 0, TODAY)).currentStreak).toBe(3);
  });

  test('a friend sees the same streaks with and without a period: nothing gives it away', async () => {
    const C = 'streak-others-control';
    await User.insertMany(
      [U, C, FRIEND].map((uid) => ({ uid, email: `${uid}@example.com`, displayName: uid }))
    );
    await SocialProfile.create({ userId: FRIEND, inviteCode: 'FRIEND01', friends: [U, C] });
    await SocialProfile.create({ userId: U, inviteCode: 'SISTER01', friends: [FRIEND] });
    await SocialProfile.create({ userId: C, inviteCode: 'SISTER02', friends: [FRIEND] });
    const { circle } = await social.getSummary(FRIEND, TODAY, 0, TODAY, 5);
    const row = (uid) => {
      const { quranStreak, zikrStreak } = circle.find((f) => f.uid === uid);
      return { quranStreak, zikrStreak };
    };
    expect(row(U)).toEqual(row(C));
    expect(JSON.stringify(circle)).not.toMatch(/excus|hayd|rayhanah|onCycle/i);
  });
});

describe('an intended fast whose day has passed', () => {
  const U = 'fast-intention';
  const TODAY = day('3-12');
  const intend = (userId, dates) =>
    FastingLog.insertMany(
      dates.map((date) => ({ userId, date, category: 'qada', status: 'intended' }))
    );
  const statuses = async (userId) =>
    Object.fromEntries(
      (await FastingLog.find({ userId }).sort({ date: 1 }).lean()).map((l) => [l.date, l.status])
    );

  test('is counted, but never on her days, their first and last day included', async () => {
    await CycleLog.create({ userId: U, startDate: day('3-03'), endDate: day('3-07') });
    await CycleLog.create({ userId: U, startDate: day('3-10'), endDate: null });
    const days = ['3-02', '3-03', '3-05', '3-07', '3-08', '3-10', '3-11', '3-12'].map(day);
    await intend(U, days);
    const s = await fasting.getSummary(U, TODAY);
    expect(await statuses(U)).toEqual({
      [day('3-02')]: 'completed',
      [day('3-03')]: 'intended',
      [day('3-05')]: 'intended',
      [day('3-07')]: 'intended',
      [day('3-08')]: 'completed',
      [day('3-10')]: 'intended',
      [day('3-11')]: 'intended',
      [day('3-12')]: 'intended', // today: the client counts it after Maghrib
    });
    expect(s.qadaCompleted).toBe(2); // no make-up fast is taken off for a day she did not fast
  });

  test('without an episode every past intention is counted, and one she completed herself stays', async () => {
    const M = 'fast-intention-none';
    await intend(M, [day('3-05'), day('3-07')]);
    await fasting.getSummary(M, TODAY);
    expect(await statuses(M)).toEqual({ [day('3-05')]: 'completed', [day('3-07')]: 'completed' });
    await fasting.upsertLog(U, { date: day('3-07'), category: 'qada', status: 'completed' });
    expect((await fasting.getSummary(U, TODAY)).qadaCompleted).toBe(3);
  });
});
