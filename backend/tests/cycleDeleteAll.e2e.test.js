import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { exportBackup } from '../src/services/backup.service.js';
import { getTarawihNights } from '../src/services/fasting.service.js';
import { setCounting } from '../src/services/salatDebt.service.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import CycleLog from '../src/models/CycleLog.js';
import FastingLog from '../src/models/FastingLog.js';
import KazaUnit from '../src/models/KazaUnit.js';
import SalatAutoMark from '../src/models/SalatAutoMark.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import User from '../src/models/User.js';
import ZikrDaily from '../src/models/ZikrDaily.js';

// "Delete all cycle data" removes the record of her days, not what they meant: no prayer of
// theirs becomes missed, and none is marked as done. Removing ONE period (a wrong entry) makes
// its days ordinary again, as before.

setClientDayBoundForTests(false);

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_cycle_delete_all' });
  await Promise.all(
    [
      SalatLog,
      SalatDebt,
      SalatDebtEvent,
      KazaUnit,
      SalatAutoMark,
      CycleLog,
      FastingLog,
      ZikrDaily,
      User,
    ].map((m) => m.init())
  );
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const shift = (day, by) =>
  new Date(Date.parse(`${day}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

let n = 0;
const newUser = async () => {
  const uid = `delall${++n}`;
  await User.create({ uid, email: `${uid}@example.test`, gender: 'female' });
  return uid;
};
const call = async (method, uid, path, query = {}, body) => {
  const r = request(app)
    [method](path)
    .set('Authorization', `Bearer ${fakeJwt({ user_id: uid, uid, email: `${uid}@example.test` })}`)
    .query(query);
  const res = await (body ? r.send(body) : r);
  expect(res.status).toBe(200);
  return res.body;
};
/** One visit of the Salat page on `today`: it settles everything that is over. */
const visit = (uid, today) =>
  call('get', uid, '/api/salat', { date: today, today, openDay: today, begun: '5' });
const deleteAll = (uid, today) => call('delete', uid, '/api/cycle/all', today ? { today } : {});

const statuses = async (uid, date) => {
  const log = await SalatLog.findOne({ userId: uid, date }).lean();
  return PRAYERS.map((p) => {
    const e = log?.prayers?.[p];
    return e && e.status !== 'pending' ? `${e.status}${e.auto ? '*' : ''}` : '-';
  });
};
const NONE = ['-', '-', '-', '-', '-'];
const owed = async (uid) => {
  const d = await SalatDebt.findOne({ userId: uid }).lean();
  return PRAYERS.reduce((s, p) => s + (d?.owed?.[p] ?? 0), 0);
};
const leftOpenDates = async (uid) => {
  const d = await SalatDebt.findOne({ userId: uid }).select('+leftOpen').lean();
  return (d?.leftOpen ?? []).map((x) => x.date);
};
const prayed = (uid, dates) =>
  SalatLog.insertMany(
    dates.map((date) => ({
      userId: uid,
      date,
      prayers: Object.fromEntries(PRAYERS.map((p) => [p, { status: 'completed' }])),
    }))
  );
const range = (from, to) => {
  const out = [];
  for (let d = from; d <= to; d = shift(d, 1)) out.push(d);
  return out;
};
const autoOn = (uid, today) =>
  call(
    'put',
    uid,
    '/api/salat/auto-mark',
    { today, openDay: today, begun: '0' },
    { on: true, place: null, tasbeeh: true, ayatulKursi: false, every: 7 }
  );

/** Six past periods of seven days, everything else prayed, all of it already settled. */
async function sixPeriods(uid) {
  const starts = Array.from({ length: 6 }, (_, i) => shift('2026-01-01', i * 28));
  const today = '2026-06-20';
  await CycleLog.insertMany(
    starts.map((s) => ({ userId: uid, type: 'hayd', startDate: s, endDate: shift(s, 6) }))
  );
  const rest = new Set(starts.flatMap((s) => range(s, shift(s, 6))));
  await prayed(
    uid,
    range('2026-01-01', shift(today, -1)).filter((d) => !rest.has(d))
  );
  await SalatDebt.create({ userId: uid, since: '2026-01-01', lastAccrualDate: '2025-12-31' });
  await visit(uid, today);
  expect(await owed(uid)).toBe(0);
  return { today, starts };
}

describe('"Delete all cycle data" and the prayers of her days', () => {
  test('six past periods: nothing is owed afterwards (it used to be 210)', async () => {
    const uid = await newUser();
    const { today, starts } = await sixPeriods(uid);
    await deleteAll(uid, today);
    await visit(uid, today);
    await visit(uid, shift(today, 1));
    expect(await statuses(uid, starts[2])).toEqual(NONE);
    // Only the ordinary day in between, which she did not log.
    expect(await owed(uid)).toBe(5);
    expect(await statuses(uid, today)).toEqual(PRAYERS.map(() => 'missed*'));
  });

  test('an app that sends no `today` gets the same protection', async () => {
    const uid = await newUser();
    const { today } = await sixPeriods(uid);
    await deleteAll(uid);
    await visit(uid, today);
    expect(await owed(uid)).toBe(0);
  });

  test('automatic marking on: her days are not marked as done, and no zikr is added', async () => {
    const uid = await newUser();
    await autoOn(uid, '2026-03-02');
    await CycleLog.create({ userId: uid, startDate: '2026-03-03', endDate: '2026-03-05' });
    await visit(uid, '2026-03-08');
    expect(await statuses(uid, '2026-03-04')).toEqual(NONE);
    const zikrBefore = await ZikrDaily.find({ userId: uid, count: { $gt: 0 } }).lean();
    await deleteAll(uid, '2026-03-08');
    await visit(uid, '2026-03-08');
    for (const d of ['2026-03-03', '2026-03-04', '2026-03-05']) {
      expect(await statuses(uid, d)).toEqual(NONE);
    }
    expect(await ZikrDaily.find({ userId: uid, count: { $gt: 0 } }).lean()).toEqual(zikrBefore);
    expect(await owed(uid)).toBe(0);
    // An ordinary day afterwards is marked as always.
    await visit(uid, '2026-03-09');
    expect(await statuses(uid, '2026-03-08')).toEqual(PRAYERS.map(() => 'completed*'));
  });

  test.each([
    ['off', false],
    ['on', true],
  ])(
    'a running period, days not settled yet, automatic marking %s: today and the days before stay open',
    async (_label, auto) => {
      const uid = await newUser();
      if (auto) await autoOn(uid, '2026-03-02');
      else {
        await SalatDebt.create({ userId: uid, since: '2026-03-02', lastAccrualDate: '2026-03-01' });
      }
      await prayed(uid, ['2026-03-02']);
      // Began on the 3rd in Asr time, not prayed yet, too little time: Fajr and Dhuhr stay hers.
      await CycleLog.create({
        userId: uid,
        startDate: '2026-03-03',
        endDate: null,
        startMark: { slot: 'asr', prayed: false, enough: false },
      });
      await deleteAll(uid, '2026-03-06'); // the Salat page was not opened since the 2nd
      await visit(uid, '2026-03-06');
      await visit(uid, '2026-03-08');
      const mark = auto ? 'completed*' : 'missed*';
      expect(await statuses(uid, '2026-03-03')).toEqual([mark, mark, '-', '-', '-']);
      for (const d of ['2026-03-04', '2026-03-05', '2026-03-06']) {
        expect(await statuses(uid, d)).toEqual(NONE);
      }
      expect(await statuses(uid, '2026-03-07')).toEqual(PRAYERS.map(() => mark));
      expect(await owed(uid)).toBe(auto ? 0 : 7);
    }
  );

  test('"Count kaza debt" off, turned on again the same day: that day stays open', async () => {
    const uid = await newUser();
    await SalatDebt.create({
      userId: uid,
      since: '2026-01-01',
      lastAccrualDate: '2026-01-31',
      counting: false,
    });
    await CycleLog.create({ userId: uid, startDate: '2026-03-03', endDate: null });
    await deleteAll(uid, '2026-03-06');
    // Only the days that can still be open are kept, not the weeks since counting stopped.
    expect(await leftOpenDates(uid)).toEqual(['2026-03-04', '2026-03-05', '2026-03-06']);
    await setCounting(uid, true, '2026-03-06');
    await visit(uid, '2026-03-08');
    expect(await statuses(uid, '2026-03-06')).toEqual(NONE);
    expect(await owed(uid)).toBe(5); // the 7th
  });

  test('a period added late, deleted before the Salat page was opened: its misses go too', async () => {
    const uid = await newUser();
    await SalatDebt.create({ userId: uid, since: '2026-03-02', lastAccrualDate: '2026-03-01' });
    await visit(uid, '2026-03-05');
    expect(await owed(uid)).toBe(15);
    await CycleLog.create({ userId: uid, startDate: '2026-03-02', endDate: '2026-03-04' });
    await deleteAll(uid, '2026-03-05');
    await visit(uid, '2026-03-05');
    expect(await owed(uid)).toBe(0);
    expect(await statuses(uid, '2026-03-03')).toEqual(NONE);
  });

  test('nothing about her days stays behind once they are over', async () => {
    const uid = await newUser();
    const { today } = await sixPeriods(uid);
    await CycleLog.create({ userId: uid, startDate: shift(today, -1), endDate: null });
    await deleteAll(uid, today);
    await visit(uid, shift(today, 2));
    const debt = await SalatDebt.findOne({ userId: uid }).lean();
    expect(debt.skippedRestDays).toEqual([]);
    expect(await leftOpenDates(uid)).toEqual([]);
  });

  test('a fast only planned on one of her days goes with the record, and never completes itself', async () => {
    const uid = await newUser();
    // Began on the 3rd after Maghrib, when that day's fast was over.
    await CycleLog.create({
      userId: uid,
      startDate: '2026-03-03',
      endDate: '2026-03-06',
      startMark: { slot: 'isha', prayed: true },
    });
    const fast = (date, status, extra = {}) => ({
      userId: uid,
      date,
      category: 'ramadan',
      status,
      ...extra,
    });
    await FastingLog.create([
      fast('2026-03-02', 'intended'),
      fast('2026-03-03', 'intended'),
      fast('2026-03-04', 'intended', { tarawih: true }),
      fast('2026-03-05', 'broken', { note: 'mine' }),
      fast('2026-03-09', 'intended'),
    ]);
    await deleteAll(uid, '2026-03-08');
    await call('get', uid, '/api/fasting/summary', { today: '2026-03-08' });
    const rows = await FastingLog.find({ userId: uid }).sort({ date: 1 }).lean();
    expect(rows.map((r) => [r.date, r.status])).toEqual([
      ['2026-03-02', 'completed'],
      ['2026-03-03', 'completed'],
      ['2026-03-05', 'broken'], // what she logged herself stays
      ['2026-03-09', 'intended'],
    ]);
    // No field says which days were hers.
    const fields = Object.keys(rows[0]).sort();
    expect(Object.keys(rows[1]).sort()).toEqual(fields);
    expect(await getTarawihNights(uid)).toEqual(['2026-03-04']);
  });

  test('what waits for the next visit is in no data export and no answer, and goes when counting is off too', async () => {
    const uid = await newUser();
    await SalatDebt.create({
      userId: uid,
      since: '2026-03-01',
      lastAccrualDate: '2026-03-01',
      counting: false,
    });
    await CycleLog.create({ userId: uid, startDate: '2026-03-05', endDate: null });
    await deleteAll(uid, '2026-03-06');
    expect(await leftOpenDates(uid)).toEqual(['2026-03-05', '2026-03-06']);
    const answers = [
      await exportBackup(uid),
      await call('get', uid, '/api/salat/debt', { today: '2026-03-06', openDay: '2026-03-06' }),
      await visit(uid, '2026-03-06'),
    ];
    for (const a of answers) expect(JSON.stringify(a)).not.toMatch(/leftOpen/);
    await visit(uid, '2026-03-07');
    expect(await leftOpenDates(uid)).toEqual([]);
  });
});

describe('removing ONE period keeps its rule: the days are ordinary again', () => {
  const removeOne = async (uid, startDate) => {
    const log = await CycleLog.findOne({ userId: uid, startDate });
    await call('delete', uid, `/api/cycle/logs/${log._id}`);
  };

  test('automatic marking off: its unlogged prayers are counted', async () => {
    const uid = await newUser();
    const { today, starts } = await sixPeriods(uid);
    await removeOne(uid, starts[1]);
    await visit(uid, today);
    expect(await owed(uid)).toBe(35);
  });

  test('automatic marking on: they are marked as done', async () => {
    const uid = await newUser();
    await autoOn(uid, '2026-03-02');
    await CycleLog.create({ userId: uid, startDate: '2026-03-03', endDate: '2026-03-05' });
    await visit(uid, '2026-03-08');
    await removeOne(uid, '2026-03-03');
    await visit(uid, '2026-03-08');
    expect(await statuses(uid, '2026-03-04')).toEqual(PRAYERS.map(() => 'completed*'));
    expect(await owed(uid)).toBe(0);
  });
});
