import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import SalatAutoMark from '../src/models/SalatAutoMark.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import KazaUnit from '../src/models/KazaUnit.js';
import CycleLog from '../src/models/CycleLog.js';
import User from '../src/models/User.js';
import ZikrDaily from '../src/models/ZikrDaily.js';

// "Auto-mark prayers" (owner, 2026-12-14). 2026-03-02 is a Monday, 2026-03-06 a Friday.

setClientDayBoundForTests(false);

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_auto_mark' });
  await Promise.all(
    [SalatLog, SalatDebt, SalatDebtEvent, KazaUnit, SalatAutoMark, ZikrDaily, User].map((m) =>
      m.init()
    )
  );
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const ALL_CLOSED = 'fajr,dhuhr,asr,maghrib';
let n = 0;
const newUser = async (extra = {}) => {
  const uid = `auto${++n}`;
  await User.create({ uid, email: `${uid}@example.test`, ...extra });
  return uid;
};
const call = (method, uid, path, query, body) => {
  const r = request(app)
    [method](`/api/salat${path}`)
    .set('Authorization', `Bearer ${fakeJwt({ user_id: uid, uid, email: `${uid}@example.test` })}`)
    .query(query);
  return body ? r.send(body) : r;
};
const q = (today, closed, extra = {}) => ({
  today,
  begun: '5',
  ...(closed ? { closed } : {}),
  ...extra,
});
const DEFAULTS = { on: true, place: null, tasbeeh: false, ayatulKursi: false, every: 3 };
const set = async (uid, query, body = {}) => {
  const res = await call('put', uid, '/auto-mark', query, { ...DEFAULTS, ...body });
  expect(res.status).toBe(200);
  return res.body.autoMark;
};
const read = async (uid, query) => {
  const res = await call('get', uid, '', { date: query.today, ...query });
  expect(res.status).toBe(200);
  return res.body.log;
};
const state = async (uid, query) => (await call('get', uid, '/auto-mark', query)).body;
const answer = (uid, query, due, changes = []) =>
  call('post', uid, '/auto-mark/check-in', query, { due, changes });
const mark = (uid, body) => call('patch', uid, '/prayer', {}, body);
const statuses = async (uid, date) => {
  const log = await SalatLog.findOne({ userId: uid, date }).lean();
  return PRAYERS.map((p) => {
    const e = log?.prayers?.[p];
    return e && e.status !== 'pending' ? `${e.status}${e.auto ? '*' : ''}` : '-';
  });
};
const owed = async (uid) => {
  const d = await SalatDebt.findOne({ userId: uid }).lean();
  return PRAYERS.reduce((s, p) => s + (d?.owed?.[p] ?? 0), 0);
};
const zikr = async (uid) => {
  const rows = await ZikrDaily.find({ userId: uid, count: { $gt: 0 } }).lean();
  const out = {};
  for (const r of rows) {
    const day = r.date.toISOString().slice(0, 10);
    out[day] = (out[day] ?? 0) + r.count;
  }
  return out;
};
const total = async (uid) => (await User.findOne({ uid }).lean()).totalCount ?? 0;
const DONE5 = Array(5).fill('completed*');

describe('when a prayer is marked', () => {
  test('starts with the next prayer; each closed one is marked, Isha when its date is over', async () => {
    const u = await newUser();
    await SalatDebt.create({ userId: u, since: '2026-03-01', lastAccrualDate: '2026-03-01' });
    // Turned on in the afternoon, with Fajr and Dhuhr begun.
    const s = await set(u, q('2026-03-02', 'fajr', { begun: '2' }));
    expect(s.handled).toEqual({ date: '2026-03-02', ids: ['fajr', 'dhuhr'] });
    expect(s).toMatchObject({ on: true, due: '2026-03-05', checkInDue: false, place: null });
    await read(u, q('2026-03-02', ALL_CLOSED));
    expect(await statuses(u, '2026-03-02')).toEqual(['-', '-', 'completed*', 'completed*', '-']);
    // After Fajr: Isha goes to its own date, and the day's own rule counts the two before.
    await read(u, q('2026-03-03'));
    expect(await statuses(u, '2026-03-02')).toEqual([
      'missed*',
      'missed*',
      'completed*',
      'completed*',
      'completed*',
    ]);
    expect(await statuses(u, '2026-03-03')).toEqual(Array(5).fill('-'));
    expect(await owed(u)).toBe(2);
  });

  test('no place: nothing of the first day, and a date is marked once it is over', async () => {
    const u = await newUser();
    await set(u, q('2026-03-02', undefined, { begun: 'none' }));
    // The morning after: yesterday is still open without a place.
    await read(u, q('2026-03-04', undefined, { openDay: '2026-03-03' }));
    expect(await statuses(u, '2026-03-03')).toEqual(Array(5).fill('-'));
    await read(u, q('2026-03-04'));
    expect(await statuses(u, '2026-03-03')).toEqual(DONE5);
  });

  test("the person's own mark stands, and an undone one is not marked again", async () => {
    const u = await newUser();
    await set(u, q('2026-03-02'));
    await mark(u, { prayer: 'fajr', status: 'missed', date: '2026-03-03' });
    await read(u, q('2026-03-03', 'fajr,dhuhr'));
    expect(await statuses(u, '2026-03-03')).toEqual(['missed', 'completed*', '-', '-', '-']);
    await mark(u, { prayer: 'dhuhr', status: 'pending', date: '2026-03-03' });
    await read(u, q('2026-03-03', 'fajr,dhuhr,asr'));
    expect(await statuses(u, '2026-03-03')).toEqual(['missed', '-', 'completed*', '-', '-']);
    expect(await owed(u)).toBe(1);
  });

  test('works with "Count kaza debt" off, and counts nothing as missed', async () => {
    const u = await newUser();
    await call('put', u, '/debt/counting', q('2026-03-02'), { on: false });
    await set(u, q('2026-03-02'));
    await read(u, q('2026-03-04'));
    expect(await statuses(u, '2026-03-03')).toEqual(DONE5);
    expect(await owed(u)).toBe(0);
  });

  test('parallel reads mark and count once', async () => {
    const u = await newUser();
    await set(u, q('2026-03-02'), { tasbeeh: true });
    await Promise.all(Array.from({ length: 6 }, () => read(u, q('2026-03-04', 'fajr'))));
    expect(await statuses(u, '2026-03-03')).toEqual(DONE5);
    expect(await zikr(u)).toEqual({ '2026-03-03': 500, '2026-03-04': 100 });
  });
});

describe('someone who does not use it', () => {
  test('nothing changes: the sweep counts as before, and asking for the setting starts no record', async () => {
    const u = await newUser();
    expect((await state(u, q('2026-03-02'))).autoMark.on).toBe(false);
    expect(await SalatDebt.countDocuments({ userId: u })).toBe(0);
    await read(u, q('2026-03-02', undefined, { begun: '0' }));
    await read(u, q('2026-03-03', ALL_CLOSED));
    expect(await statuses(u, '2026-03-02')).toEqual(Array(5).fill('missed*'));
    expect(await statuses(u, '2026-03-03')).toEqual(Array(5).fill('-'));
    expect(await SalatAutoMark.countDocuments({ userId: u })).toBe(0);
  });

  test('turning it on leaves older days and kaza exactly as they were', async () => {
    const u = await newUser();
    await read(u, q('2026-02-27', undefined, { begun: '0' }));
    await mark(u, { prayer: 'asr', status: 'completed', date: '2026-02-28', location: 'home' });
    await read(u, q('2026-03-02'));
    const before = await SalatLog.find({ userId: u }).sort({ date: 1 }).lean();
    const owedBefore = await owed(u);
    await set(u, q('2026-03-02'), { tasbeeh: true });
    await read(u, q('2026-03-03', 'fajr'));
    const after = await SalatLog.find({ userId: u, date: { $lt: '2026-03-02' } })
      .sort({ date: 1 })
      .lean();
    expect(after).toEqual(before);
    expect(await owed(u)).toBe(owedBefore + 5); // 2 March itself had begun: its own rule
  });
});

describe('the extras', () => {
  test('place: not recorded unless chosen, and never read as home', async () => {
    const u = await newUser({ gender: 'female' });
    await set(u, q('2026-03-02'));
    await read(u, q('2026-03-03', 'fajr'));
    const log = await SalatLog.findOne({ userId: u, date: '2026-03-03' }).lean();
    expect(log.prayers.fajr.location).toBeUndefined();
    const { body } = await call('get', u, '/analytics', { ...q('2026-03-03', 'fajr'), days: 7 });
    expect([body.completedCount, body.homeCount]).toEqual([1, 0]);
    await set(u, q('2026-03-03', 'fajr'), { place: 'jamat' });
    const later = await read(u, q('2026-03-03', 'fajr,dhuhr'));
    expect(later.prayers.dhuhr.location).toBe('jamat');
    expect(later.prayers.fajr.location).toBeUndefined();
  });

  test("Friday: Jumu'ah at the mosque for a brother, not for a sister or a traveller", async () => {
    const dhuhr = async (extra, query) => {
      const u = await newUser(extra);
      await set(u, q('2026-03-05'), { place: 'home' });
      return (await read(u, q('2026-03-06', 'fajr,dhuhr', query))).prayers.dhuhr.location;
    };
    expect(await dhuhr({ gender: 'male' })).toBe('mosque');
    expect(await dhuhr({ gender: 'female' })).toBe('home');
    expect(await dhuhr({ gender: 'male' }, { travel: '1' })).toBe('home');
  });

  test('zikr is added to the counter, once per prayer, in the chosen style', async () => {
    const u = await newUser({ prefs: { bustandeen_tasbih_breakdown: { v: 'tahlil', t: 1 } } });
    await set(u, q('2026-03-02'), { tasbeeh: true, ayatulKursi: true });
    await read(u, q('2026-03-03', 'fajr'));
    await read(u, q('2026-03-03', 'fajr'));
    const rows = await ZikrDaily.find({ userId: u }).lean();
    expect(Object.fromEntries(rows.map((r) => [r.zikrType, r.count]))).toEqual({
      SubhanAllah: 33,
      Alhamdulillah: 33,
      'Allahu Akbar': 33,
      'La ilaha illallahu wahdahu la sharika lah': 1,
      'Ayatul Kursi': 1,
    });
    expect(await total(u)).toBe(101);
  });

  test('"Auto-count dhikr" off: the tag is marked and nothing is counted', async () => {
    const u = await newUser({ prefs: { bustandeen_salat_auto_count: { v: '0', t: 1 } } });
    await set(u, q('2026-03-02'), { tasbeeh: true });
    const log = await read(u, q('2026-03-03', 'fajr'));
    expect(log.prayers.fajr.tasbeeh).toBe(true);
    expect(await zikr(u)).toEqual({});
  });

  test('the Hijri day: Maghrib and Isha count on the next counter day', async () => {
    const u = await newUser({ dayStartMode: 'maghrib', prayerDatesFrom: null });
    await set(u, q('2026-03-02'), { tasbeeh: true });
    await read(u, q('2026-03-04'));
    expect(await zikr(u)).toEqual({ '2026-03-03': 300, '2026-03-04': 200 });
  });

  test('a mark changed to Miss takes its counts back; Kaza keeps them', async () => {
    const u = await newUser();
    await set(u, q('2026-03-02'), { tasbeeh: true, ayatulKursi: true });
    await read(u, q('2026-03-03', 'fajr,dhuhr,asr'));
    expect(await total(u)).toBe(303);
    const at = { date: '2026-03-03' };
    await mark(u, { ...at, prayer: 'fajr', status: 'missed' });
    expect(await total(u)).toBe(202);
    await mark(u, { ...at, prayer: 'fajr', status: 'pending' });
    expect(await total(u)).toBe(202); // only once
    await mark(u, { ...at, prayer: 'dhuhr', status: 'kaza', tasbeeh: true, ayatulKursi: true });
    expect(await total(u)).toBe(202);
    await mark(u, { ...at, prayer: 'asr', status: 'completed', tasbeeh: false, ayatulKursi: true });
    expect(await total(u)).toBe(102);
    expect(await zikr(u)).toEqual({ '2026-03-03': 102 });
  });
});

describe('the check-in', () => {
  const started = async (body) => {
    const u = await newUser();
    await set(u, q('2026-03-01'), body); // due on 4 March
    return u;
  };

  test('nothing is asked before its date; on it the marked prayers are shown', async () => {
    const u = await started();
    expect((await state(u, q('2026-03-03'))).checkIn).toBeNull();
    const { autoMark, checkIn } = await state(u, q('2026-03-04', 'fajr'));
    expect(autoMark.checkInDue).toBe(true);
    expect(checkIn.days.map((d) => d.date)).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
    expect(new Set(Object.values(checkIn.days[1].prayers))).toEqual(new Set(['auto']));
    expect(await statuses(u, '2026-03-04')).toEqual(Array(5).fill('-')); // waits
  });

  test('no answer: later prayers wait, neither done nor missed, and statistics leave them open', async () => {
    const u = await started({ tasbeeh: true });
    await read(u, q('2026-03-10', ALL_CLOSED));
    expect(await statuses(u, '2026-03-03')).toEqual(DONE5);
    for (const d of ['2026-03-04', '2026-03-07', '2026-03-09']) {
      expect(await statuses(u, d)).toEqual(Array(5).fill('-'));
    }
    const before = await owed(u);
    expect(await zikr(u)).toEqual({ '2026-03-02': 500, '2026-03-03': 500 });
    const { body } = await call('get', u, '/analytics', { ...q('2026-03-10'), days: 8 });
    expect(body.missedCount).toBe(0);
    expect(body.currentStreak).toBe(2);
    expect(await owed(u)).toBe(before);
  });

  test('"Yes": the waiting prayers are marked, the next check-in is set, a repeat does nothing', async () => {
    const u = await started({ tasbeeh: true });
    const first = await answer(u, q('2026-03-06', 'fajr'), '2026-03-04');
    expect(first.body.autoMark).toMatchObject({ due: '2026-03-09', checkInDue: false });
    expect(await statuses(u, '2026-03-05')).toEqual(DONE5);
    const counted = await total(u);
    const again = await answer(u, q('2026-03-06', 'fajr'), '2026-03-04', [
      { date: '2026-03-05', prayer: 'asr', status: 'missed' },
    ]);
    expect(again.body.autoMark.due).toBe('2026-03-09');
    expect(await statuses(u, '2026-03-05')).toEqual(DONE5);
    expect(await total(u)).toBe(counted);
    await read(u, q('2026-03-06', 'fajr'));
    expect(await statuses(u, '2026-03-06')).toEqual(['completed*', '-', '-', '-', '-']);
  });

  test('corrections become their own marks: Miss is owed and gives its counts back', async () => {
    const u = await started({ tasbeeh: true });
    await read(u, q('2026-03-06'));
    const before = await owed(u);
    await answer(u, q('2026-03-06'), '2026-03-04', [
      { date: '2026-03-02', prayer: 'fajr', status: 'missed' },
      { date: '2026-03-05', prayer: 'isha', status: 'kaza' },
      { date: '2026-03-06', prayer: 'fajr', status: 'missed' }, // not part of this check-in
    ]);
    expect(await statuses(u, '2026-03-02')).toEqual(['missed', ...DONE5.slice(1)]);
    expect(await statuses(u, '2026-03-05')).toEqual([...DONE5.slice(1), 'kaza']);
    expect(await statuses(u, '2026-03-06')).toEqual(Array(5).fill('-'));
    expect(await owed(u)).toBe(before + 1);
    expect(await zikr(u)).toEqual({
      '2026-03-02': 400,
      '2026-03-03': 500,
      '2026-03-04': 500,
      '2026-03-05': 500,
    });
  });

  test('turned off while waiting: marks stay, the waiting days are asked and never counted', async () => {
    const u = await started();
    await read(u, q('2026-03-06'));
    const before = await owed(u);
    await set(u, q('2026-03-06'), { on: false });
    await read(u, q('2026-03-08'));
    expect(await statuses(u, '2026-03-03')).toEqual(DONE5);
    expect(await statuses(u, '2026-03-04')).toEqual(Array(5).fill('-'));
    expect(await statuses(u, '2026-03-06')).toEqual(Array(5).fill('missed*')); // ordinary again
    expect(await owed(u)).toBe(before + 10);
    const { body } = await call('get', u, '/debt', q('2026-03-08'));
    expect(body.confirmDates).toEqual(['2026-03-04', '2026-03-05']);
    expect(body.autoHeld).toEqual(['2026-03-04', '2026-03-05']);
  });

  test('changing the days moves the next check-in, but never one that waits', async () => {
    const u = await started();
    expect((await set(u, q('2026-03-02'), { every: 7 })).due).toBe('2026-03-08');
    expect((await set(u, q('2026-03-06'), { every: 3 })).due).toBe('2026-03-07'); // not today
    expect((await set(u, q('2026-03-07'), { every: 30 })).due).toBe('2026-03-07');
  });

  test('refuses what is not a setting', async () => {
    const u = await newUser();
    for (const bad of [{ every: 0 }, { every: 31 }, { place: 'office' }, { on: 'yes' }]) {
      const res = await call('put', u, '/auto-mark', q('2026-03-02'), { ...DEFAULTS, ...bad });
      expect(res.status).toBe(400);
    }
    expect((await call('get', u, '', q('2026-03-02', 'isha'))).status).toBe(400);
  });
});

describe('Rayhanah', () => {
  test('excused prayers are never marked, nor counted', async () => {
    const u = await newUser({ gender: 'female' });
    await set(u, q('2026-03-02'), { tasbeeh: true, every: 7 });
    await CycleLog.create({ userId: u, startDate: '2026-03-03', endDate: null });
    await read(u, q('2026-03-05', 'fajr'));
    for (const d of ['2026-03-03', '2026-03-04', '2026-03-05']) {
      expect(await statuses(u, d)).toEqual(Array(5).fill('-'));
    }
    expect(await zikr(u)).toEqual({});
    // The check-in does not say it either: salat answers may be kept on the device.
    const { checkIn } = await state(u, q('2026-03-10'));
    expect(JSON.stringify(checkIn)).not.toContain('excused');
    await answer(u, q('2026-03-10'), '2026-03-09');
    expect(await statuses(u, '2026-03-09')).toEqual(Array(5).fill('-'));
  });

  test('a period logged late takes its automatic marks and counts back, not her own; removed, they return', async () => {
    const u = await newUser({ gender: 'female' });
    await set(u, q('2026-03-02'), { tasbeeh: true, every: 7 });
    await mark(u, { prayer: 'fajr', status: 'completed', date: '2026-03-04', location: 'home' });
    await read(u, q('2026-03-06'));
    const before = await owed(u);
    expect(await total(u)).toBe(1400);
    const log = await CycleLog.create({
      userId: u,
      startDate: '2026-03-03',
      endDate: '2026-03-05',
    });
    await read(u, q('2026-03-06'));
    expect(await statuses(u, '2026-03-03')).toEqual(Array(5).fill('-'));
    expect(await statuses(u, '2026-03-04')).toEqual(['completed', '-', '-', '-', '-']);
    expect(await total(u)).toBe(0);
    expect(await owed(u)).toBe(before);
    await CycleLog.deleteOne({ _id: log._id });
    await read(u, q('2026-03-06'));
    expect(await statuses(u, '2026-03-03')).toEqual(DONE5);
    expect(await statuses(u, '2026-03-04')).toEqual(['completed', ...DONE5.slice(1)]);
    expect(await total(u)).toBe(1400);
    expect(await owed(u)).toBe(before);
  });
});

test('deleting the account removes the setting', async () => {
  const u = await newUser();
  await set(u, q('2026-03-02'));
  const { purgeAccountData } = await import('../src/services/user.service.js');
  await purgeAccountData(u);
  expect(await SalatAutoMark.countDocuments({ userId: u })).toBe(0);
});
