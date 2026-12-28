import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import KazaUnit from '../src/models/KazaUnit.js';
import CycleLog from '../src/models/CycleLog.js';
import * as debt from '../src/services/salatDebt.service.js';
import { updatePrayerStatus } from '../src/services/salat.service.js';

// Un-marking an owed prayer that was marked Done or Kaza: the mark had lowered the count, so
// taking it back makes the prayer owed again, "not logged, counted as owed" as before the mark.

const day = (back) => new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10);
const [TODAY, PAST] = [day(0), day(3)];

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_kaza_unmark' });
  await Promise.all([SalatLog.init(), SalatDebt.init(), SalatDebtEvent.init(), KazaUnit.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

let n = 0;
/** Four whole days unlogged and counted: 4 Fajr owed. */
async function person() {
  const uid = `unmark${++n}`;
  await SalatDebt.create({ userId: uid, since: day(4), lastAccrualDate: day(5) });
  await debt.ensureCaughtUp(uid, TODAY);
  expect(await fajr(uid)).toBe(4);
  return uid;
}
const mark = (uid, status, date = PAST) => updatePrayerStatus(uid, 'fajr', status, date);
const fajr = async (uid) => (await debt.getDebtReadOnly(uid)).owed.fajr;
const entry = async (uid, date = PAST) => {
  const e = (await SalatLog.findOne({ userId: uid, date }).lean()).prayers.fajr;
  return [e.status, e.auto ?? false];
};
const unit = (uid, date = PAST) =>
  KazaUnit.findOne({ userId: uid, prayer: 'fajr', missedDate: date }).lean();

test.each(['completed', 'kaza'])('%s, then un-marked: owed again', async (status) => {
  const uid = await person();
  await mark(uid, status);
  expect(await fajr(uid)).toBe(3);
  await mark(uid, 'pending');
  expect(await fajr(uid)).toBe(4);
  expect(await entry(uid)).toEqual(['missed', true]);
  expect(await unit(uid)).toMatchObject({ status: 'owed' });
  // The history adds up to the count, and a new mark works as the first did.
  const events = await SalatDebtEvent.find({ userId: uid, prayer: 'fajr' }).lean();
  expect(events.reduce((sum, e) => sum + e.delta, 0)).toBe(4);
  await mark(uid, status);
  expect(await fajr(uid)).toBe(3);
});

test('the same un-mark sent twice changes the count once', async () => {
  const uid = await person();
  await mark(uid, 'kaza');
  await mark(uid, 'pending');
  await mark(uid, 'pending');
  expect(await fajr(uid)).toBe(4);
});

test('un-marked, then Miss: still owed once', async () => {
  const uid = await person();
  await mark(uid, 'kaza');
  await mark(uid, 'pending');
  await mark(uid, 'missed');
  expect(await fajr(uid)).toBe(4);
  expect(await entry(uid)).toEqual(['missed', false]);
});

test('a mark made before this version is taken back too', async () => {
  const uid = await person();
  await mark(uid, 'kaza');
  await KazaUnit.updateMany({ userId: uid }, { $unset: { paidByMark: '' } });
  await mark(uid, 'pending');
  expect(await fajr(uid)).toBe(4);
});

describe('nothing to give back', () => {
  test('a prayer from before a reset', async () => {
    const uid = await person();
    await mark(uid, 'kaza');
    await debt.resetDebt(uid, day(1));
    await mark(uid, 'pending');
    expect(await fajr(uid)).toBe(0);
    expect(await entry(uid)).toEqual(['pending', false]);
  });

  test('a prayer already missed on the day of the reset', async () => {
    const uid = await person();
    await debt.resetDebt(uid, day(1));
    await mark(uid, 'kaza', day(1));
    await debt.ensureCaughtUp(uid, TODAY);
    await mark(uid, 'pending', day(1));
    expect(await fajr(uid)).toBe(0);
  });

  test('an excused day', async () => {
    const uid = await person();
    await mark(uid, 'kaza');
    await CycleLog.create({ userId: uid, type: 'hayd', startDate: PAST, endDate: PAST });
    await mark(uid, 'pending');
    expect(await fajr(uid)).toBe(3);
    expect(await entry(uid)).toEqual(['pending', false]);
  });

  test('a day that has not ended: open again, and counted once when it is over', async () => {
    const uid = await person();
    await mark(uid, 'missed', TODAY);
    expect(await fajr(uid)).toBe(5);
    await mark(uid, 'completed', TODAY);
    await mark(uid, 'pending', TODAY);
    expect(await fajr(uid)).toBe(4);
    expect(await entry(uid, TODAY)).toEqual(['pending', false]);
    await debt.ensureCaughtUp(uid, day(-1));
    expect(await fajr(uid)).toBe(5);
  });

  test('a past prayer that was logged in time and never owed', async () => {
    const uid = `unmark${++n}`;
    await SalatDebt.create({ userId: uid, since: day(4), lastAccrualDate: day(5) });
    await mark(uid, 'completed');
    await debt.ensureCaughtUp(uid, TODAY);
    expect(await fajr(uid)).toBe(3);
    await mark(uid, 'pending');
    expect(await fajr(uid)).toBe(3);
    expect(await entry(uid)).toEqual(['pending', false]);
  });

  test('a prayer paid back by hand: its mark had lowered nothing', async () => {
    const uid = await person();
    await debt.setDebt(uid, 'fajr', 2, TODAY); // settles the two oldest, PAST with them
    expect(await unit(uid)).toMatchObject({ status: 'paid' });
    await mark(uid, 'kaza');
    await mark(uid, 'pending');
    expect(await fajr(uid)).toBe(2);
  });

  test("the person's own Miss, taken back, is lowered as before", async () => {
    const uid = await person();
    await mark(uid, 'missed');
    await mark(uid, 'pending');
    expect(await fajr(uid)).toBe(3);
  });
});

test('counting off: what was counted before comes back, a later day stays open', async () => {
  const uid = await person();
  await debt.setCounting(uid, false, TODAY);
  await mark(uid, 'kaza');
  await mark(uid, 'pending');
  expect(await fajr(uid)).toBe(4);
  await mark(uid, 'missed', TODAY);
  await mark(uid, 'kaza', TODAY);
  await mark(uid, 'pending', TODAY);
  expect(await fajr(uid)).toBe(4);
  expect(await entry(uid, TODAY)).toEqual(['pending', false]);
});

test('only the five prayers can be marked', async () => {
  const uid = await person();
  await expect(updatePrayerStatus(uid, '__proto__', 'completed', PAST)).rejects.toMatchObject({
    statusCode: 400,
  });
  expect({}.status).toBeUndefined();
});
