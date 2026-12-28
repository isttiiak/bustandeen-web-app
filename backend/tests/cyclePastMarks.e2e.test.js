import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import CycleLog from '../src/models/CycleLog.js';
import CycleProfile from '../src/models/CycleProfile.js';
import SalatDebt from '../src/models/SalatDebt.js';
import { ensureCaughtUp } from '../src/services/salatDebt.service.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';

// "Log a past period" (WEB-13): she may say before or after which prayer it started and
// stopped, as when she starts, ends or edits one. Without an answer the whole day stays
// excused, which is also what released apps and queued offline requests get.

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  setClientDayBoundForTests(false);
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_cycle_past_marks' });
  await CycleLog.init();
});
afterAll(async () => {
  setClientDayBoundForTests(true);
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

const START = '2026-02-10';
const END = '2026-02-15';
const TODAY = '2026-03-01';
const ALL = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

let n = 0;
const uid = () => `past-marks-${++n}`;
const as = (u, r) =>
  r.set('Authorization', `Bearer ${fakeJwt({ uid: u, email: `${u}@test.dev` })}`);
const add = (u, body = {}) =>
  as(u, request(app).post('/api/cycle/logs')).send({
    startDate: START,
    endDate: END,
    type: 'hayd',
    today: TODAY,
    ...body,
  });
const summary = async (u) =>
  (await as(u, request(app).get(`/api/cycle/summary?today=${TODAY}`))).body;
const excusedOn = async (u, date) =>
  (await summary(u)).excusedDays.find((d) => d.date === date)?.excused ?? [];
const sister = async (school) => {
  const u = uid();
  await CycleProfile.create({ userId: u, madhab: school, madhabChosen: true });
  return u;
};

// Began in Asr time, not prayed, enough time had passed; stopped in Asr time with time left.
const startMark = { slot: 'asr', prayed: false, enough: true };
const endMark = { slot: 'asr', enough: true };

describe('a past period with both answers', () => {
  test('majority: Asr of the first day is owed, and Dhuhr with Asr on the last', async () => {
    const u = await sister('majority');
    const res = await add(u, { startMark, endMark });
    expect(res.status).toBe(200);
    expect(res.body.log.startMark).toEqual(startMark);
    expect(res.body.log.endMark).toEqual(endMark);
    expect(await excusedOn(u, START)).toEqual(['maghrib', 'isha']);
    expect(await excusedOn(u, '2026-02-12')).toEqual(ALL);
    expect(await excusedOn(u, END)).toEqual(['fajr']);
  });

  test('Hanafi: Asr of the first day is not owed, and only Asr onwards on the last', async () => {
    const u = await sister('hanafi');
    // The Hanafi question about the time that passed is never asked.
    const res = await add(u, { startMark: { slot: 'asr', prayed: false }, endMark });
    expect(res.status).toBe(200);
    expect(await excusedOn(u, START)).toEqual(['asr', 'maghrib', 'isha']);
    expect(await excusedOn(u, END)).toEqual(['fajr', 'dhuhr']);
  });

  test('the prayers she owes on those days reach her kaza', async () => {
    const u = await sister('majority');
    await SalatDebt.create({ userId: u, since: '2026-02-09', lastAccrualDate: '2026-02-09' });
    await add(u, { startMark, endMark });
    await ensureCaughtUp(u, '2026-02-16');
    const { owed } = await SalatDebt.findOne({ userId: u });
    // First day: Fajr, Dhuhr and Asr. Last day: all but Fajr. The days between: none.
    expect(ALL.map((p) => owed[p])).toEqual([1, 2, 2, 1, 1]);
  });
});

describe('a past period without an answer', () => {
  test('no marks, as released apps send it: both days stay excused, nothing is owed', async () => {
    const u = await sister('majority');
    await SalatDebt.create({ userId: u, since: '2026-02-09', lastAccrualDate: '2026-02-09' });
    const res = await add(u);
    expect(res.status).toBe(200);
    expect(res.body.log.startMark).toBeNull();
    expect(res.body.log.endMark).toBeNull();
    expect(await excusedOn(u, START)).toEqual(ALL);
    expect(await excusedOn(u, END)).toEqual(ALL);
    expect((await summary(u)).partialDays).toEqual([]);
    await ensureCaughtUp(u, '2026-02-16');
    const debt = await SalatDebt.findOne({ userId: u });
    expect(ALL.map((p) => debt.owed[p])).toEqual([0, 0, 0, 0, 0]);
  });

  test('only the start answered: the last day stays excused', async () => {
    const u = await sister('majority');
    expect((await add(u, { startMark })).body.log.endMark).toBeNull();
    expect(await excusedOn(u, START)).toEqual(['maghrib', 'isha']);
    expect(await excusedOn(u, END)).toEqual(ALL);
  });

  test('only the end answered: the first day stays excused', async () => {
    const u = await sister('hanafi');
    expect((await add(u, { endMark })).body.log.startMark).toBeNull();
    expect(await excusedOn(u, START)).toEqual(ALL);
    expect(await excusedOn(u, END)).toEqual(['fajr', 'dhuhr']);
  });
});

describe('a past period that started and stopped on one day', () => {
  const oneDay = {
    endDate: START,
    startMark: { slot: 'dhuhr', prayed: true },
    endMark: { slot: 'isha', enough: true },
  };
  test.each([
    // Majority: pure in Isha time, so Maghrib is owed with it.
    ['majority', ['asr']],
    ['hanafi', ['asr', 'maghrib']],
  ])('%s: only the prayers both answers excuse', async (school, excused) => {
    const u = await sister(school);
    expect((await add(u, oneDay)).status).toBe(200);
    expect(await excusedOn(u, START)).toEqual(excused);
  });
});

describe('what is refused', () => {
  test.each([
    ['an unknown time of day', { startMark: { slot: 'midnight' } }],
    ['no time of day', { endMark: { enough: true } }],
    ['a word for yes', { startMark: { slot: 'asr', prayed: 'yes' } }],
    ['a field that is not asked', { endMark: { slot: 'asr', prayed: true } }],
    ['"unknown" sent as an answer', { startMark: 'unknown' }],
    ['null instead of leaving it out', { endMark: null }],
    ['an unknown school', { madhab: 'other' }],
  ])('%s: 400, and nothing is saved', async (_name, body) => {
    const u = await sister('majority');
    expect((await add(u, body)).status).toBe(400);
    expect(await CycleLog.countDocuments({ userId: u })).toBe(0);
  });
});

describe('her school', () => {
  test('sent with the period when she had never chosen one: kept, and used for its days', async () => {
    const u = uid();
    expect((await summary(u)).madhabChosen).toBe(false);
    expect((await add(u, { madhab: 'hanafi', endMark })).status).toBe(200);
    expect(await summary(u)).toMatchObject({ madhab: 'hanafi', madhabChosen: true });
    expect(await excusedOn(u, END)).toEqual(['fajr', 'dhuhr']);
  });

  test('not sent: nothing is chosen for her', async () => {
    const u = uid();
    await add(u);
    expect((await summary(u)).madhabChosen).toBe(false);
  });

  test('a period that is refused changes no school', async () => {
    const u = await sister('majority');
    await add(u);
    expect((await add(u, { madhab: 'hanafi' })).status).toBe(400);
    expect((await summary(u)).madhab).toBe('majority');
  });
});
