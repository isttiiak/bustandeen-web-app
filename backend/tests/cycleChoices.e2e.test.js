import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { exportBackup, importBackup } from '../src/services/backup.service.js';
import { getExcusedSet } from '../src/services/cycle.service.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import CycleLog from '../src/models/CycleLog.js';
import FastingLog from '../src/models/FastingLog.js';
import FastingProfile from '../src/models/FastingProfile.js';
import KazaUnit from '../src/models/KazaUnit.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatLog from '../src/models/SalatLog.js';
import User from '../src/models/User.js';

// What she chooses on the Rayhanah page: the last excused day once a period passes the longest
// days, her school (asked once, no default), "still going", and the fasts her days took.

setClientDayBoundForTests(false);

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_cycle_choices' });
  await Promise.all(
    [CycleLog, FastingLog, FastingProfile, KazaUnit, SalatDebt, SalatLog, User].map((m) => m.init())
  );
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

let n = 0;
const newUser = async () => {
  const uid = `choice${++n}`;
  await User.create({ uid, email: `${uid}@example.test`, gender: 'female' });
  return uid;
};
const call = async (method, uid, path, query = {}, body, status = 200) => {
  const r = request(app)
    [method](path)
    .set('Authorization', `Bearer ${fakeJwt({ user_id: uid, uid, email: `${uid}@example.test` })}`)
    .query(query);
  const res = await (body ? r.send(body) : r);
  expect({ status: res.status, body: res.body }).toMatchObject({ status });
  return res.body;
};
const summary = (uid, today) => call('get', uid, '/api/cycle/summary', { today });
/** One visit of the Salat page on `today`; answers how many prayers are owed then. */
const visit = async (uid, today) => {
  await call('get', uid, '/api/salat/debt', { today });
  const { owed } = await SalatDebt.findOne({ userId: uid }).lean();
  return ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].reduce((sum, p) => sum + owed[p], 0);
};
const start = (uid, date, more = {}) =>
  call('post', uid, '/api/cycle/start', {}, { date, type: 'hayd', ...more });
const patchLog = async (uid, body, status = 200) => {
  const log = await CycleLog.findOne({ userId: uid }).sort({ startDate: -1 });
  return call('patch', uid, `/api/cycle/logs/${log._id}`, {}, body, status);
};
const datesOf = (s) => s.excusedDays.map((d) => d.date);

describe('A1: her last excused day', () => {
  /** Hanafi, bleeding from 5 October, the Salat page visited every day until day 11. */
  const dayEleven = async () => {
    const uid = await newUser();
    await visit(uid, '2026-10-04');
    await start(uid, '2026-10-05', { madhab: 'hanafi' });
    for (let d = 5; d <= 15; d++) await visit(uid, `2026-10-${String(d).padStart(2, '0')}`);
    return uid;
  };

  test('until she chooses, every day stays excused and nothing is owed', async () => {
    const uid = await dayEleven();
    const s = await summary(uid, '2026-10-15');
    expect(s.active).toMatchObject({ beyondMax: true, maxDays: 10, lastExcusedDay: null });
    expect(datesOf(s)).toContain('2026-10-15');
    expect(await visit(uid, '2026-10-15')).toBe(5); // 4 October, before it began
  });

  test('the longest length: prayers are open from day 11, the period goes on', async () => {
    const uid = await dayEleven();
    await patchLog(uid, { lastExcusedDay: '2026-10-14' });
    const s = await summary(uid, '2026-10-15');
    expect(s.active).toMatchObject({ dayCount: 11, lastExcusedDay: '2026-10-14' });
    expect(datesOf(s).at(-1)).toBe('2026-10-14');
    expect(s.logs[0]).toMatchObject({ endDate: null, lastExcusedDay: '2026-10-14' });
    expect(await visit(uid, '2026-10-15')).toBe(5);
    expect(await visit(uid, '2026-10-16')).toBe(10); // 15 October was not logged
    expect((await getExcusedSet([uid], '2026-10-14')).has(uid)).toBe(true);
    expect((await getExcusedSet([uid], '2026-10-15')).has(uid)).toBe(false);
  });

  test('her usual length: the four days after it count, and changing her mind takes them back', async () => {
    const uid = await dayEleven();
    await patchLog(uid, { lastExcusedDay: '2026-10-10' });
    expect(await visit(uid, '2026-10-15')).toBe(5 + 4 * 5);
    await patchLog(uid, { lastExcusedDay: '2026-10-14' });
    expect(await visit(uid, '2026-10-15')).toBe(5);
    await patchLog(uid, { lastExcusedDay: null });
    expect((await summary(uid, '2026-10-15')).active.lastExcusedDay).toBeNull();
    expect(await visit(uid, '2026-10-16')).toBe(5);
  });

  test('it cannot lie before the first day', async () => {
    const uid = await dayEleven();
    await patchLog(uid, { lastExcusedDay: '2026-10-04' }, 400);
  });

  test('ending later keeps the choice; ending before it drops it', async () => {
    const uid = await dayEleven();
    await patchLog(uid, { lastExcusedDay: '2026-10-14' });
    await call('post', uid, '/api/cycle/end', {}, { date: '2026-10-18' });
    expect(datesOf(await summary(uid, '2026-10-20')).at(-1)).toBe('2026-10-14');
    await patchLog(uid, { endDate: '2026-10-12' });
    const s = await summary(uid, '2026-10-20');
    expect(datesOf(s).at(-1)).toBe('2026-10-12');
    expect(s.logs[0].lastExcusedDay).toBeNull();
  });

  test('her usual length counts the excused days, not the bleeding after them', async () => {
    const uid = await dayEleven();
    await patchLog(uid, { lastExcusedDay: '2026-10-10' });
    await call('post', uid, '/api/cycle/end', {}, { date: '2026-10-18' });
    expect((await summary(uid, '2026-10-20')).prediction).toMatchObject({ avgPeriodDays: 6 });
  });

  test('it travels in the backup', async () => {
    const uid = await dayEleven();
    await patchLog(uid, { lastExcusedDay: '2026-10-14' });
    const file = JSON.parse(JSON.stringify(await exportBackup(uid)));
    const other = await newUser();
    await importBackup(other, file);
    const s = await summary(other, '2026-10-15');
    expect(s.active.lastExcusedDay).toBe('2026-10-14');
    expect(s.madhabChosen).toBe(true);
  });
});

describe('A5: her school', () => {
  test('nobody chose it until she says so; the start can carry it', async () => {
    const uid = await newUser();
    expect(await summary(uid, '2026-10-05')).toMatchObject({
      madhab: 'majority',
      madhabChosen: false,
    });
    await start(uid, '2026-10-05', { madhab: 'hanafi' });
    expect(await summary(uid, '2026-10-05')).toMatchObject({
      madhab: 'hanafi',
      madhabChosen: true,
    });
  });

  test('the settings count as a choice; a start without it (an older app) does not', async () => {
    const uid = await newUser();
    await start(uid, '2026-10-05');
    expect((await summary(uid, '2026-10-05')).madhabChosen).toBe(false);
    await call('patch', uid, '/api/cycle/profile', {}, { madhab: 'majority' });
    expect((await summary(uid, '2026-10-05')).madhabChosen).toBe(true);
  });

  test('a refused start saves no school', async () => {
    const uid = await newUser();
    await start(uid, '2026-10-05');
    const body = { date: '2026-10-06', type: 'hayd', madhab: 'hanafi' };
    await call('post', uid, '/api/cycle/start', {}, body, 400);
    expect((await summary(uid, '2026-10-06')).madhabChosen).toBe(false);
  });
});

test('A6: "yes, still going" is remembered, and changes no prayer', async () => {
  const uid = await newUser();
  await start(uid, '2026-10-05');
  const before = datesOf(await summary(uid, '2026-10-12'));
  await patchLog(uid, { stillGoingOn: '2026-10-12' });
  const s = await summary(uid, '2026-10-12');
  expect(s.active.stillGoingOn).toBe('2026-10-12');
  expect(datesOf(s)).toEqual(before);
});

describe('A4 and B5: the fasts her days took', () => {
  const late = { startMark: { slot: 'isha', prayed: true } };

  test('every period, however many there are (the history list stops at 24)', async () => {
    const uid = await newUser();
    const row = (startDate, endDate) => ({ userId: uid, type: 'hayd', startDate, endDate });
    await CycleLog.create([
      row('2026-10-01', '2026-10-06'),
      row('2027-02-15', '2027-02-21'),
      ...Array.from({ length: 30 }, (_, i) => {
        const day = new Date(Date.UTC(2027, 3, 1 + i * 28)).toISOString().slice(0, 10);
        return row(day, day);
      }),
    ]);
    const { fastEpisodes } = await summary(uid, '2029-12-01');
    expect(fastEpisodes[1]).toEqual({ from: '2027-02-15', to: '2027-02-21' });
    expect(fastEpisodes).toHaveLength(32);
  });

  test('a period that began after Maghrib took no fast that day, unless she says it was not kept', async () => {
    const uid = await newUser();
    await start(uid, '2027-02-15', late);
    const from = async () => (await summary(uid, '2027-02-16')).fastEpisodes[0].from;
    expect(await from()).toBe('2027-02-16');
    await FastingLog.create({
      userId: uid,
      date: '2027-02-15',
      category: 'ramadan',
      status: 'broken',
    });
    expect(await from()).toBe('2027-02-15');
  });

  test('her last excused day also ends the fasts', async () => {
    const uid = await newUser();
    await start(uid, '2027-02-15');
    await patchLog(uid, { lastExcusedDay: '2027-02-24' });
    expect((await summary(uid, '2027-02-26')).fastEpisodes).toEqual([
      { from: '2027-02-15', to: '2027-02-24' },
    ]);
  });

  test('the planned fast of that day completes like any other; one on a day of hers does not', async () => {
    const uid = await newUser();
    const plan = (date) => ({ userId: uid, date, category: 'ramadan', status: 'intended' });
    await FastingLog.create([plan('2027-02-15'), plan('2027-02-16')]);
    await start(uid, '2027-02-15', late);
    await call('get', uid, '/api/fasting/summary', { today: '2027-02-18' });
    const rows = await FastingLog.find({ userId: uid }).sort({ date: 1 }).lean();
    expect(rows.map((r) => r.status)).toEqual(['completed', 'intended']);
  });

  test('the dates of the fasts made up come with the fasting summary', async () => {
    const uid = await newUser();
    const made = (date, status = 'completed') => ({ userId: uid, date, category: 'qada', status });
    await FastingLog.create([made('2026-12-01'), made('2027-04-02'), made('2027-04-05', 'broken')]);
    const s = await call('get', uid, '/api/fasting/summary', { today: '2027-04-10' });
    expect(s.qadaCompleted).toBe(2);
    expect(s.qadaDates).toEqual(['2027-04-02']);
  });

  test('delete all keeps how many fasts are left, as a number without dates', async () => {
    const uid = await newUser();
    await call('patch', uid, '/api/fasting/profile', {}, { qadaOwed: 3 });
    await FastingLog.create({
      userId: uid,
      date: '2027-04-02',
      category: 'qada',
      status: 'completed',
    });
    await start(uid, '2027-02-15');
    // 3 entered and 7 of her days, one made up: 9 left
    await call('delete', uid, '/api/cycle/all', { today: '2027-04-10' }, { fastsLeft: 9 });
    const s = await call('get', uid, '/api/fasting/summary', { today: '2027-04-10' });
    expect(s.profile.qadaOwed - s.qadaCompleted).toBe(9);
    // An older app sends nothing: the number stays as it was.
    await call('delete', uid, '/api/cycle/all', { today: '2027-04-10' });
    expect((await FastingProfile.findOne({ userId: uid })).qadaOwed).toBe(10);
  });
});
