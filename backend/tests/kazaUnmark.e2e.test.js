import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import KazaUnit from '../src/models/KazaUnit.js';
import CycleLog from '../src/models/CycleLog.js';
import SalatAutoMark from '../src/models/SalatAutoMark.js';
import * as debt from '../src/services/salatDebt.service.js';
import { updatePrayerStatus } from '../src/services/salat.service.js';

// Un-marking an owed prayer: the mark (Done, Kaza or the person's own Miss) goes, and the prayer
// is "not logged, counted as owed" again, as the daily count left it.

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
});

describe("the person's own Miss, taken back on a day the count has passed: automatic again", () => {
  const events = async (uid, date = PAST) =>
    (await SalatDebtEvent.find({ userId: uid, prayer: 'fajr', date }).lean()).map((e) => e.delta);
  const units = (uid, date = PAST) =>
    KazaUnit.countDocuments({ userId: uid, prayer: 'fajr', missedDate: date });
  /** Automatic and owed once: the count is `owed`, with the one event and the one unit. */
  const isAutomatic = async (uid, owed, date = PAST) => {
    expect(await entry(uid, date)).toEqual(['missed', true]);
    expect(await fajr(uid)).toBe(owed);
    expect(await events(uid, date)).toEqual([1]);
    expect(await units(uid, date)).toBe(1);
    expect(await unit(uid, date)).toMatchObject({ status: 'owed' });
  };
  /** Open, and nothing of the Miss is left in the count. */
  const isOpen = async (uid, owed, date = PAST) => {
    expect(await entry(uid, date)).toEqual(['pending', false]);
    expect(await fajr(uid)).toBe(owed);
    expect((await events(uid, date)).reduce((a, b) => a + b, 0)).toBe(0);
    expect((await unit(uid, date))?.status ?? 'none').not.toBe('owed');
  };
  /** Nothing counted yet; `fields` go on the debt record. */
  const fresh = async (fields = {}) => {
    const uid = `unmark${++n}`;
    await SalatDebt.create({ userId: uid, since: day(4), lastAccrualDate: day(5), ...fields });
    return uid;
  };

  test('Automatic, Miss, Miss again', async () => {
    const uid = await person();
    await isAutomatic(uid, 4);
    await updatePrayerStatus(
      uid,
      'fajr',
      'missed',
      PAST,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'forgot'
    );
    expect(await entry(uid)).toEqual(['missed', false]);
    await mark(uid, 'pending');
    await isAutomatic(uid, 4);
    const e = (await SalatLog.findOne({ userId: uid, date: PAST }).lean()).prayers.fajr;
    expect(e.missedReason).toBeUndefined();
    expect(e.prayedAt).toBeUndefined();
  });

  test('a Miss made while the day was open, taken back after it was counted', async () => {
    const uid = await fresh();
    await mark(uid, 'missed');
    await debt.ensureCaughtUp(uid, TODAY);
    expect(await fajr(uid)).toBe(4);
    await mark(uid, 'pending');
    await isAutomatic(uid, 4);
  });

  test('each request sent twice, then the whole pair again', async () => {
    const uid = await person();
    for (const status of ['missed', 'missed', 'pending', 'pending', 'missed', 'pending'])
      await mark(uid, status);
    await isAutomatic(uid, 4);
    await debt.ensureCaughtUp(uid, TODAY);
    await isAutomatic(uid, 4);
  });

  test('afterwards Done pays it back once', async () => {
    const uid = await person();
    await mark(uid, 'missed');
    await mark(uid, 'pending');
    await mark(uid, 'completed');
    expect(await fajr(uid)).toBe(3);
    expect(await unit(uid)).toMatchObject({ status: 'paid' });
  });

  test('left open by the version before this one: Miss, Miss puts it right', async () => {
    const uid = await person();
    await mark(uid, 'missed');
    // What the old code stored for the second tap.
    await SalatLog.updateOne({ userId: uid, date: PAST }, { 'prayers.fajr.status': 'pending' });
    await debt.adjustDebt(uid, 'fajr', -1, PAST, undefined, true);
    expect(await fajr(uid)).toBe(3);
    await mark(uid, 'missed');
    await mark(uid, 'pending');
    expect(await fajr(uid)).toBe(4);
    expect(await entry(uid)).toEqual(['missed', true]);
  });

  test.each([
    ['today', TODAY, TODAY],
    ['yesterday, not closed yet', day(1), day(1)],
  ])('%s: open again, the debt of the Miss is taken off', async (_name, date, sweepDay) => {
    const uid = await fresh();
    await debt.ensureCaughtUp(uid, sweepDay);
    const before = await fajr(uid);
    await mark(uid, 'missed', date);
    expect(await fajr(uid)).toBe(before + 1);
    await mark(uid, 'pending', date);
    await isOpen(uid, before, date);
    await mark(uid, 'pending', date);
    await isOpen(uid, before, date);
    // Over now: counted once, like any other.
    await debt.ensureCaughtUp(uid, day(-1));
    expect(await entry(uid, date)).toEqual(['missed', true]);
    expect(await units(uid, date)).toBe(1);
  });

  test('a day before the count began', async () => {
    const uid = await person();
    await mark(uid, 'missed', day(6));
    await mark(uid, 'pending', day(6));
    await isOpen(uid, 4, day(6));
  });

  test('a day cleared by a reset, before it and on the day itself', async () => {
    const uid = await person();
    await mark(uid, 'missed');
    await mark(uid, 'missed', day(1));
    await debt.resetDebt(uid, day(1));
    await debt.ensureCaughtUp(uid, TODAY);
    for (const date of [PAST, day(1)]) {
      await mark(uid, 'pending', date);
      expect(await fajr(uid)).toBe(0);
      expect(await entry(uid, date)).toEqual(['pending', false]);
    }
  });

  test('an excused prayer', async () => {
    const uid = await person();
    await mark(uid, 'missed');
    await CycleLog.create({ userId: uid, type: 'hayd', startDate: PAST, endDate: PAST });
    await mark(uid, 'pending');
    await isOpen(uid, 3);
  });

  test('a unit paid back by hand', async () => {
    const uid = await person();
    await mark(uid, 'missed');
    await debt.setDebt(uid, 'fajr', 2, TODAY);
    expect(await unit(uid)).toMatchObject({ status: 'paid' });
    await mark(uid, 'pending');
    expect(await fajr(uid)).toBe(2);
    expect(await entry(uid)).toEqual(['pending', false]);
    expect(await unit(uid)).toMatchObject({ status: 'paid' });
  });

  test.each(['before', 'after'])(
    'a first-day prayer that is not counted, marked %s the day was over',
    async (when) => {
      const uid = await fresh({
        since: PAST,
        lastAccrualDate: day(4),
        firstDay: { date: PAST, begun: 2 },
      });
      if (when === 'before') await mark(uid, 'missed');
      await debt.ensureCaughtUp(uid, TODAY);
      if (when === 'after') await mark(uid, 'missed');
      expect(await fajr(uid)).toBe(3);
      await mark(uid, 'pending');
      await isOpen(uid, 2);
    }
  );

  test('a date that waits for a check-in, and one held after auto-mark was turned off', async () => {
    const uid = await fresh();
    await SalatAutoMark.create({
      userId: uid,
      on: true,
      since: day(4),
      checkFrom: day(4),
      due: PAST,
      through: day(4),
      every: 1,
    });
    await debt.ensureCaughtUp(uid, TODAY);
    const before = await fajr(uid);
    await mark(uid, 'missed');
    await mark(uid, 'pending');
    await isOpen(uid, before); // still open: the count waits for the answer
    await mark(uid, 'missed');
    await SalatAutoMark.updateOne({ userId: uid }, { on: false, held: [PAST, day(2)] });
    await debt.ensureCaughtUp(uid, TODAY);
    const later = await fajr(uid);
    await mark(uid, 'pending'); // marked before the count passed over it
    await isOpen(uid, later - 1);
    await mark(uid, 'missed', day(2)); // and after
    await mark(uid, 'pending', day(2));
    await isOpen(uid, later - 1, day(2));
  });

  test('counting off: a day counted before is automatic again, a later one stays open', async () => {
    const uid = await person();
    await debt.setCounting(uid, false, TODAY);
    await mark(uid, 'missed');
    await mark(uid, 'pending');
    await isAutomatic(uid, 4);
    await mark(uid, 'missed', TODAY);
    await mark(uid, 'pending', TODAY);
    await isOpen(uid, 4, TODAY);
  });

  test('a day while counting was off stays open after it is on again', async () => {
    const uid = await fresh({ counting: false });
    await mark(uid, 'missed'); // while it was off
    await debt.setCounting(uid, true, TODAY);
    expect(await fajr(uid)).toBe(1);
    await mark(uid, 'pending');
    await isOpen(uid, 0);
    for (let round = 0; round < 2; round++) {
      await mark(uid, 'missed', day(2)); // once it is on
      expect(await fajr(uid)).toBe(1);
      await mark(uid, 'pending', day(2));
      await isOpen(uid, 0, day(2));
    }
    // The mark says nothing about days that are counted from now on.
    await mark(uid, 'missed', TODAY);
    await debt.ensureCaughtUp(uid, day(-1));
    await mark(uid, 'pending', TODAY);
    await isAutomatic(uid, 1, TODAY);
  });

  test('a prayer left open when all cycle data was deleted', async () => {
    const uid = await fresh({ leftOpen: [{ date: PAST, prayers: ['fajr'] }] });
    await mark(uid, 'missed');
    await debt.ensureCaughtUp(uid, TODAY);
    expect(await fajr(uid)).toBe(4);
    await mark(uid, 'pending');
    await isOpen(uid, 3);
    await mark(uid, 'missed');
    await mark(uid, 'pending');
    await isOpen(uid, 3);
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
