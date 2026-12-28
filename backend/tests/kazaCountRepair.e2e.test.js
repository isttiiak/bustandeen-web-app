import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { kazaCountRepair } from '../src/migrations/004-kaza-count-repair.js';

// The repair of counts that a mark outside the count changed before v5.248.1. Each person here
// is written as the old code left them. Dates: A before the reset, R its day, C and D after it.
const [A, R, C, D] = ['2026-12-01', '2026-12-10', '2026-12-14', '2026-12-16'];
const at = (date, time = '12:00:00') => new Date(`${date}T${time}Z`);

let mongo;
let db;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_kaza_repair' });
  db = mongoose.connection.db;
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
const COLLECTIONS = [
  'salatdebts',
  'salatdebtevents',
  'kazaunits',
  'salatlogs',
  'users',
  'cyclelogs',
];
beforeEach(() => Promise.all(COLLECTIONS.map((c) => db.collection(c).deleteMany({}))));

const userId = 'u';
const ev = (date, delta, createdAt, kind) => ({
  userId,
  prayer: 'fajr',
  date,
  delta,
  createdAt,
  ...(kind ? { kind } : {}),
});
const RESET = ev(R, -1, at(R), 'reset');
const unit = (missedDate, paidAt, updatedAt = paidAt ?? at(missedDate)) => ({
  userId,
  prayer: 'fajr',
  missedDate,
  status: paidAt ? 'paid' : 'owed',
  ...(paidAt ? { paidAt } : {}),
  updatedAt,
});
async function person({ owed, since = R, events, units = [], logs = {}, createdAt = at(A) }) {
  await db.collection('salatdebts').insertOne({
    userId,
    since,
    createdAt,
    owed: { fajr: owed, dhuhr: 7, asr: 0, maghrib: 0, isha: 0 },
  });
  await db.collection('salatdebtevents').insertMany(events);
  if (units.length) await db.collection('kazaunits').insertMany(units);
  const days = Object.entries(logs);
  if (days.length)
    await db
      .collection('salatlogs')
      .insertMany(days.map(([date, status]) => ({ userId, date, prayers: { fajr: { status } } })));
}
const run = (apply = true) => kazaCountRepair.up({ db, apply });
const debt = () => db.collection('salatdebts').findOne({ userId });
const dump = async () =>
  JSON.stringify(await Promise.all(COLLECTIONS.map((c) => db.collection(c).find().toArray())));

/** Missed A, reset, missed C, then A marked Kaza: 0 shown, 1 owed. */
const TOO_LOW = {
  owed: 0,
  events: [ev(A, 1, at(A)), RESET, ev(C, 1, at(C)), ev(A, -1, at(D))],
  units: [unit(A, at(D)), unit(C)],
  logs: { [A]: 'kaza', [C]: 'missed' },
};

test('too low after a reset: raised once, the other prayers untouched, and it can be undone', async () => {
  await person(TOO_LOW);
  const before = await dump();
  const dry = await run(false);
  expect(await dump()).toBe(before);
  expect(dry).toMatchObject({ people: 1, prayersAdded: 1, prayersTakenOff: 0 });
  expect(await run()).toEqual(dry);
  const d = await debt();
  expect(d.owed).toMatchObject({ fajr: 1, dhuhr: 7 });
  expect(d.countRepair.before.fajr).toBe(0);
  const e = await db.collection('salatdebtevents').findOne({ was: { $exists: true } });
  expect([e.date, e.delta, e.was]).toEqual([A, 0, -1]);
  const after = await dump();
  expect(await run()).toMatchObject({ people: 0, prayersAdded: 0 });
  expect(await dump()).toBe(after);
});

test('stopped after the count was written: a second run does not change it again', async () => {
  await person(TOO_LOW);
  await db
    .collection('salatdebts')
    .updateOne({ userId }, { $set: { 'owed.fajr': 1, countRepair: { before: {} } } });
  await run();
  expect((await debt()).owed.fajr).toBe(1);
  expect(await db.collection('salatdebtevents').countDocuments({ delta: 0 })).toBe(1);
});

test('an old miss that was added is taken off', async () => {
  await person({
    owed: 2,
    events: [RESET, ev(C, 1, at(C)), ev(A, 1, at(D))],
    units: [unit(C), unit(A, undefined, at(D))],
    logs: { [A]: 'missed', [C]: 'missed' },
  });
  expect(await run()).toMatchObject({ people: 1, prayersTakenOff: 1 });
  expect((await debt()).owed.fajr).toBe(1);
});

test('added and taken back again: nothing to change', async () => {
  await person({ owed: 0, events: [RESET, ev(A, 1, at(C)), ev(A, -1, at(D))] });
  expect(await run()).toMatchObject({ prayersAdded: 0, prayersTakenOff: 0 });
  expect((await debt()).owed.fajr).toBe(0);
});

test('a prayer made up while the count stood at 0 is not added back', async () => {
  await person({ ...TOO_LOW, logs: { [A]: 'kaza', [C]: 'kaza' } });
  await run();
  expect((await debt()).owed.fajr).toBe(0);
  expect(await db.collection('kazaunits').countDocuments({ status: 'owed' })).toBe(0);
});

test('a number typed in afterwards is kept', async () => {
  await person({ ...TOO_LOW, owed: 4, events: [...TOO_LOW.events, ev(D, 4, at(D, '18:00:00'))] });
  expect(await run()).toMatchObject({ people: 0, typedLater: 1 });
  expect((await debt()).owed.fajr).toBe(4);
});

test('missed before the reset on that day, un-marked after it', async () => {
  await person({
    owed: 0,
    events: [ev(R, 1, at(R, '06:00:00')), RESET, ev(C, 1, at(C)), ev(R, -1, at(D))],
    units: [unit(R, at(D)), unit(C)],
    logs: { [R]: 'kaza', [C]: 'missed' },
  });
  expect(await run()).toMatchObject({ people: 1, prayersAdded: 1 });
  expect((await debt()).owed.fajr).toBe(1);
});

test('missed before the reset and still missed: its unit is set apart, one from after is not', async () => {
  await person({
    owed: 1,
    events: [ev(R, 1, at(R, '06:00:00')), RESET, ev(C, 1, at(C))],
    units: [unit(R, undefined, at(R, '06:00:00')), unit(C)],
    logs: { [R]: 'missed', [C]: 'missed' },
  });
  expect(await run()).toMatchObject({ people: 0, resetDayUnits: 1 });
  const flagged = await db.collection('kazaunits').find({ clearedByReset: true }).toArray();
  expect(flagged.map((u) => u.missedDate)).toEqual([R]);
  expect((await debt()).owed.fajr).toBe(1);
});

test('"made it up", then the same day marked: lowered twice, put right with its unit', async () => {
  const [tap, mark] = [at('2026-12-17'), at('2026-12-18')];
  await person({
    owed: 0,
    events: [RESET, ev(C, 1, at(C)), ev(D, 1, at(D)), ev('2026-12-17', -1, tap), ev(C, -1, mark)],
    units: [unit(C, tap), unit(D, mark)],
    logs: { [C]: 'kaza', [D]: 'missed' },
  });
  expect(await run()).toMatchObject({ people: 1, prayersAdded: 1 });
  expect((await debt()).owed.fajr).toBe(1);
  const owedUnits = await db.collection('kazaunits').find({ status: 'owed' }).toArray();
  expect(owedUnits.map((u) => u.missedDate)).toEqual([D]);
});

test('ordinary use is left alone: missed, prayed late, missed again, paid back', async () => {
  await person({
    owed: 1,
    events: [
      RESET,
      ev(C, 1, at(C)),
      ev(C, -1, at(D)),
      ev(D, 1, at(D, '20:00:00')),
      ev('2026-12-18', 1, at('2026-12-19')),
      ev('2026-12-19', -1, at('2026-12-19', '15:00:00')),
    ],
    units: [unit(C, at(D)), unit(D, at('2026-12-19', '15:00:00')), unit('2026-12-18')],
    logs: { [C]: 'completed', [D]: 'missed', '2026-12-18': 'missed' },
  });
  const before = await dump();
  await run();
  expect(await dump()).toBe(before);
});

test('a restored backup and an unknown start are left alone', async () => {
  // Everything carries the moment of the import; the count began long before it.
  const now = at('2026-12-20');
  await person({
    owed: 3,
    createdAt: now,
    events: [ev(A, 1, now), ev(R, -1, now, 'reset'), ev(C, 1, now)],
    units: [unit(A, undefined, now), unit(C, undefined, now)],
    logs: { [A]: 'missed', [C]: 'missed' },
  });
  const before = await dump();
  expect(await run()).toMatchObject({ checked: 1, people: 0 });
  expect(await dump()).toBe(before);
  await db.collection('salatdebtevents').deleteMany({ kind: 'reset' });
  expect(await run()).toMatchObject({ people: 0, startNotKnown: 1 });
  expect((await debt()).owed.fajr).toBe(3);
});

test('never reset: a mark from before the first day is taken off', async () => {
  await person({
    owed: 1,
    createdAt: at(R, '08:00:00'),
    events: [ev(A, 1, at(R))],
    units: [unit(A, undefined, at(R))],
    logs: { [A]: 'missed' },
  });
  expect(await run()).toMatchObject({ people: 1, prayersTakenOff: 1 });
  expect((await debt()).owed.fajr).toBe(0);
});

describe('a Done or Kaza mark that was taken back (before v5.248.2)', () => {
  // C was owed; its Kaza on D lowered the count; un-marked an hour later, and not raised again.
  const marked = at(D);
  const UNMARKED = {
    owed: 1,
    events: [RESET, ev(C, 1, at(C)), ev('2026-12-15', 1, at('2026-12-16')), ev(C, -1, marked)],
    units: [unit(C, marked), unit('2026-12-15')],
    logs: { [C]: 'pending', '2026-12-15': 'missed' },
  };
  async function unmarked(over = {}, { cursor = D, saved = at(D, '13:00:00') } = {}) {
    await person({ ...UNMARKED, ...over });
    await db.collection('salatdebts').updateOne({ userId }, { $set: { lastAccrualDate: cursor } });
    await db.collection('salatlogs').updateMany({}, { $set: { updatedAt: saved } });
  }
  const expectUntouched = async () => {
    const before = await dump();
    const counts = await run();
    expect(counts).toMatchObject({ people: 0, prayersAdded: 0, unmarked: 0 });
    expect(await dump()).toBe(before);
    return counts;
  };

  test('is owed again, reads "not logged, counted as owed", and is put right once', async () => {
    await unmarked();
    const before = await dump();
    const dry = await run(false);
    expect(await dump()).toBe(before);
    expect(dry).toMatchObject({ people: 1, prayersAdded: 1, prayersTakenOff: 0, unmarked: 1 });
    expect(await run()).toEqual(dry);
    expect((await debt()).owed).toMatchObject({ fajr: 2, dhuhr: 7 });
    const log = await db.collection('salatlogs').findOne({ date: C });
    expect(log.prayers.fajr).toEqual({ status: 'missed', auto: true });
    const u = await db.collection('kazaunits').findOne({ missedDate: C });
    expect([u.status, u.paidAt]).toEqual(['owed', undefined]);
    const after = await dump();
    expect(await run()).toMatchObject({ people: 0, unmarked: 0 });
    expect(await dump()).toBe(after);
  });

  test('a mark that stands is left alone', async () => {
    await unmarked({ logs: { [C]: 'kaza', '2026-12-15': 'missed' } });
    await expectUntouched();
  });

  test("the person's own Miss taken back is left alone, and reported", async () => {
    await unmarked({}, { saved: new Date(marked.getTime() + 20) });
    expect(await expectUntouched()).toMatchObject({ missTakenBack: 1 });
  });

  test('a day that had not ended is left to the sweep', async () => {
    await unmarked({}, { cursor: '2026-12-13' });
    await expectUntouched();
  });

  test('a unit of the new version is left alone: un-marking works there', async () => {
    await unmarked({ units: [{ ...unit(C, marked), paidByMark: true }, unit('2026-12-15')] });
    await expectUntouched();
  });

  test('a day from before the count began is left alone', async () => {
    await unmarked({ since: '2026-12-15', events: UNMARKED.events.slice(1), createdAt: at(D) });
    await expectUntouched();
  });

  test('a number typed in afterwards is kept', async () => {
    await unmarked({ events: [...UNMARKED.events, ev(D, 2, at(D, '18:00:00'))] });
    expect(await expectUntouched()).toMatchObject({ typedLater: 1 });
  });

  test.each([
    ['ended', '2026-12-14'],
    ['still open', null],
  ])('a day inside an episode that is %s is left alone', async (_name, endDate) => {
    await unmarked();
    await db.collection('cyclelogs').insertOne({ userId, startDate: '2026-12-13', endDate });
    await expectUntouched();
  });
});
