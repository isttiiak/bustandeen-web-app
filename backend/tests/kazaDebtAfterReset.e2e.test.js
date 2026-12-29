import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import KazaUnit from '../src/models/KazaUnit.js';
import CycleLog from '../src/models/CycleLog.js';
import * as debt from '../src/services/salatDebt.service.js';
import { updatePrayerStatus } from '../src/services/salat.service.js';

// The kaza count covers the prayers from `since` on (the first day, or the last reset).
// A mark on a prayer that is not in the count must not change it, in either direction.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const day = (back) => new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10);
const TODAY = day(0);
// A is missed before the reset on B; C is missed after it.
const [A, B, C] = [day(6), day(4), day(2)];

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_kaza_after_reset' });
  await Promise.all([SalatLog.init(), SalatDebt.init(), SalatDebtEvent.init(), KazaUnit.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

let n = 0;
/** Someone who began on `since`. The cursor is at today, so only marks by hand count here. */
async function person(since = day(10)) {
  const uid = `kazareset${++n}`;
  await SalatDebt.create({ userId: uid, since, lastAccrualDate: day(1) });
  return uid;
}
const mark = (uid, date, status, prayer = 'fajr') => updatePrayerStatus(uid, prayer, status, date);
const fajr = async (uid) => (await debt.getDebtReadOnly(uid)).owed.fajr;
const unit = (uid, date) => KazaUnit.findOne({ userId: uid, prayer: 'fajr', missedDate: date });
const events = (uid) => SalatDebtEvent.countDocuments({ userId: uid });
/** Resets on `date`, with the cursor back at today so that no sweep joins in. */
async function reset(uid, date) {
  await debt.resetDebt(uid, date);
  await SalatDebt.updateOne({ userId: uid }, { $set: { lastAccrualDate: day(1) } });
}
async function missedResetMissed() {
  const uid = await person();
  await mark(uid, A, 'missed');
  await reset(uid, B);
  await mark(uid, C, 'missed');
  expect(await fajr(uid)).toBe(1);
  return uid;
}

describe('a day before the reset', () => {
  test.each(['completed', 'kaza', 'pending'])('missed to %s leaves the count', async (status) => {
    const uid = await missedResetMissed();
    const before = await events(uid);
    await mark(uid, A, status);
    expect(await fajr(uid)).toBe(1);
    expect(await events(uid)).toBe(before);
    expect((await unit(uid, A)).status).toBe('paid'); // the old unit is settled
    expect((await unit(uid, C)).status).toBe('owed'); // the counted one is still due
  });

  test('changed to missed adds nothing, and back again takes nothing', async () => {
    const uid = await missedResetMissed();
    const before = await events(uid);
    const other = day(5); // never marked before
    await mark(uid, other, 'missed');
    expect(await fajr(uid)).toBe(1);
    expect(await unit(uid, other)).toBeNull();
    await mark(uid, other, 'completed');
    expect(await fajr(uid)).toBe(1);
    expect(await events(uid)).toBe(before);
    expect((await unit(uid, C)).status).toBe('owed');
  });

  test('missed, done, missed again: its unit follows the mark, the count does not', async () => {
    const uid = await missedResetMissed();
    await mark(uid, A, 'completed');
    await mark(uid, A, 'missed');
    expect(await fajr(uid)).toBe(1);
    const u = await unit(uid, A);
    expect(u.status).toBe('owed');
    expect(u.paidAt).toBeUndefined();
    const listed = await debt.listOwedKazaUnits(uid);
    expect(listed).toEqual([{ prayer: 'fajr', missedDate: C }]);
  });

  test('over HTTP: the mark, and "made it up" on that exact day', async () => {
    const uid = await missedResetMissed();
    const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
    const as = (r) => r.set('Authorization', `Bearer ${token}`);
    await request(app).post('/api/auth/verify').send({ idToken: token });
    const pay = (missedDate) =>
      as(
        request(app)
          .patch('/api/salat/debt/adjust')
          .send({ prayer: 'fajr', delta: -1, date: TODAY, missedDate })
      );
    const old = await pay(A);
    expect(old.status).toBe(200);
    expect(old.body.owed.fajr).toBe(1);
    const res = await as(
      request(app).patch('/api/salat/prayer').send({ prayer: 'fajr', status: 'kaza', date: A })
    );
    expect(res.status).toBe(200);
    expect(await fajr(uid)).toBe(1);
    expect((await pay(C)).body.owed.fajr).toBe(0);
  });
});

describe('the day of the reset itself', () => {
  test('a new miss counts, and undoing it takes it back', async () => {
    const uid = await person();
    await reset(uid, B);
    await mark(uid, B, 'missed');
    expect(await fajr(uid)).toBe(1);
    await mark(uid, B, 'completed');
    expect(await fajr(uid)).toBe(0);
  });

  test('a prayer already missed at the reset is not in the count, both ways', async () => {
    const uid = await person();
    await mark(uid, B, 'missed');
    await reset(uid, B);
    await mark(uid, C, 'missed');
    expect(await debt.listOwedKazaUnits(uid)).toEqual([{ prayer: 'fajr', missedDate: C }]);
    await mark(uid, B, 'kaza');
    expect(await fajr(uid)).toBe(1);
    await mark(uid, B, 'missed');
    expect(await fajr(uid)).toBe(1);
  });

  test('a prayer done at the reset and missed afterwards counts', async () => {
    const uid = await person();
    await mark(uid, B, 'missed');
    await mark(uid, B, 'completed');
    await reset(uid, B);
    await mark(uid, B, 'missed');
    expect(await fajr(uid)).toBe(1);
  });

  test('a prayer reopened after the reset and left unlogged is counted by the sweep', async () => {
    const uid = await person();
    await mark(uid, day(1), 'missed');
    await debt.resetDebt(uid, day(1));
    await mark(uid, day(1), 'pending');
    await debt.ensureCaughtUp(uid, TODAY);
    expect(await fajr(uid)).toBe(1);
    await mark(uid, day(1), 'completed');
    expect(await fajr(uid)).toBe(0);
  });

  test('excused days added later do not lower a count that never held the prayer', async () => {
    const uid = await person();
    await mark(uid, B, 'missed');
    await reset(uid, B);
    await mark(uid, C, 'missed');
    await CycleLog.create({ userId: uid, type: 'hayd', startDate: day(5), endDate: day(3) });
    await debt.releaseExcusedDebt(uid, TODAY);
    expect(await unit(uid, B)).toBeNull();
    expect(await fajr(uid)).toBe(1);
  });
});

describe('before a person began', () => {
  test('a mark on an earlier day never adds, and undoing it never lowers', async () => {
    const uid = await person(day(3));
    await debt.adjustDebt(uid, 'fajr', 2); // typed in: owed from before the app
    await mark(uid, day(5), 'missed');
    expect(await fajr(uid)).toBe(2);
    await mark(uid, day(5), 'completed');
    expect(await fajr(uid)).toBe(2);
  });

  // 1: also the today of someone west of UTC, where the server's date is a day ahead.
  test.each([0, 1, 3])('no record yet: a miss %i days ago counts and cancels', async (back) => {
    const uid = `kazareset${++n}`;
    await mark(uid, day(back), 'missed');
    expect(await fajr(uid)).toBe(1);
    await debt.ensureCaughtUp(uid, TODAY);
    expect((await debt.getDebtReadOnly(uid)).totalOwed).toBe(1); // nothing else is counted
    await mark(uid, day(back), 'completed');
    expect(await fajr(uid)).toBe(0);
  });
});

test('an old record with no start day counts every mark, as before', async () => {
  const uid = await person();
  await SalatDebt.collection.updateOne({ userId: uid }, { $unset: { since: '' } });
  await mark(uid, day(40), 'missed');
  expect(await fajr(uid)).toBe(1);
  await mark(uid, day(40), 'completed');
  expect(await fajr(uid)).toBe(0);
});

describe('changes by hand', () => {
  test('plus, minus and a typed number work as before after a reset', async () => {
    const uid = await missedResetMissed();
    expect((await debt.adjustDebt(uid, 'fajr', 3, TODAY)).owed.fajr).toBe(4);
    expect((await debt.adjustDebt(uid, 'fajr', -1, TODAY)).owed.fajr).toBe(3);
    expect((await debt.setDebt(uid, 'fajr', 7, TODAY)).owed.fajr).toBe(7);
    expect((await debt.adjustDebt(uid, 'fajr', -9, TODAY)).owed.fajr).toBe(0);
  });

  test('a minus settles a unit that is in the count, not one from before the reset', async () => {
    const uid = await missedResetMissed();
    await debt.adjustDebt(uid, 'fajr', -1, TODAY);
    expect((await unit(uid, A)).status).toBe('owed');
    expect((await unit(uid, C)).status).toBe('paid');
  });
});

describe('paid back by hand, then the same day marked Kaza', () => {
  /** Two misses in the count, D the older one. */
  const D = day(3);
  async function twoMissed() {
    const uid = await person();
    await mark(uid, D, 'missed');
    await mark(uid, C, 'missed');
    expect(await fajr(uid)).toBe(2);
    return uid;
  }
  const LOWER = [
    ['a minus', (uid) => debt.adjustDebt(uid, 'fajr', -1, TODAY)],
    ['a typed number', (uid) => debt.setDebt(uid, 'fajr', 1, TODAY)],
    ['"made it up" on that day', (uid) => debt.adjustDebt(uid, 'fajr', -1, TODAY, D)],
  ];
  test.each(LOWER)('%s, then Kaza: lowered once', async (_name, lower) => {
    const uid = await twoMissed();
    await lower(uid);
    expect(await fajr(uid)).toBe(1);
    const before = await events(uid);
    await mark(uid, D, 'kaza');
    expect(await fajr(uid)).toBe(1); // C is still owed
    expect(await events(uid)).toBe(before);
    expect(await debt.listOwedKazaUnits(uid)).toEqual([{ prayer: 'fajr', missedDate: C }]);
    await mark(uid, C, 'kaza');
    expect(await fajr(uid)).toBe(0);
  });

  test('a minus of two settles two days', async () => {
    const uid = await twoMissed();
    await debt.adjustDebt(uid, 'fajr', 3, TODAY); // three more from before the app
    await debt.adjustDebt(uid, 'fajr', -2, TODAY);
    await mark(uid, D, 'kaza');
    await mark(uid, C, 'kaza');
    expect(await fajr(uid)).toBe(3);
  });

  test('a number typed wrong and put right leaves every day as it was', async () => {
    const uid = await twoMissed();
    await debt.setDebt(uid, 'fajr', 0, TODAY);
    await debt.setDebt(uid, 'fajr', 2, TODAY);
    await mark(uid, D, 'kaza');
    expect(await fajr(uid)).toBe(1);
    await mark(uid, C, 'completed');
    expect(await fajr(uid)).toBe(0);
  });

  test('raising the number does not bring back a day that was prayed', async () => {
    const uid = await twoMissed();
    await mark(uid, D, 'kaza');
    await debt.adjustDebt(uid, 'fajr', 1, TODAY);
    expect((await unit(uid, D)).status).toBe('paid');
  });

  test('"made it up" twice on one day pays it once', async () => {
    const uid = await twoMissed();
    await debt.adjustDebt(uid, 'fajr', -1, TODAY, D);
    await debt.adjustDebt(uid, 'fajr', -1, TODAY, D);
    expect(await fajr(uid)).toBe(1);
  });

  test('marked missed again after that: owed again', async () => {
    const uid = await twoMissed();
    await debt.adjustDebt(uid, 'fajr', -1, TODAY);
    await mark(uid, D, 'completed');
    await mark(uid, D, 'missed');
    expect(await fajr(uid)).toBe(2);
  });

  test('an old miss that has no unit is still lowered by its mark', async () => {
    const uid = await twoMissed();
    await KazaUnit.deleteOne({ userId: uid, missedDate: D });
    await mark(uid, D, 'kaza');
    expect(await fajr(uid)).toBe(1);
    expect((await unit(uid, C)).status).toBe('owed');
  });
});

test('insights name only prayers that are in the count', async () => {
  const uid = await person();
  await mark(uid, A, 'missed');
  await mark(uid, B, 'missed');
  await reset(uid, B);
  expect((await debt.getKazaInsights(uid)).oldestOwed).toBeNull();
  await mark(uid, C, 'missed');
  const i = await debt.getKazaInsights(uid);
  expect(i.oldestOwed).toEqual({ prayer: 'fajr', missedDate: C });
  expect(i.itemizedOwedCount).toBe(1);
  expect(i.perPrayer.fajr).toMatchObject({ owedCount: 1, oldestOwedDate: C });
});
