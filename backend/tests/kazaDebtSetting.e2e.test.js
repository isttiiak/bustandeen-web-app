import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import KazaUnit from '../src/models/KazaUnit.js';
import CycleLog from '../src/models/CycleLog.js';
import CycleProfile from '../src/models/CycleProfile.js';
import * as debtService from '../src/services/salatDebt.service.js';
import { updatePrayerStatus } from '../src/services/salat.service.js';

// WEB-04 "Count kaza debt" (owner, 2026-12-06): on = an unlogged prayer whose prayer date is
// over is marked missed by the sweep, visibly automatic, and owed; off = nothing is counted
// automatically, the person's own Miss still counts. Off keeps what was counted; on again
// counts from that day, never back-dated. Records from before the setting are on.

setClientDayBoundForTests(false);

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_kaza_setting' });
  await Promise.all([SalatLog.init(), SalatDebt.init(), SalatDebtEvent.init(), KazaUnit.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
let n = 0;
const newUser = () => `kazaset${++n}`;
/** A record from before the setting: no `counting` field at all. */
const seed = (userId, cursor) =>
  SalatDebt.create({ userId, since: cursor, lastAccrualDate: cursor });
const owed = async (userId) => {
  const debt = await SalatDebt.findOne({ userId }).lean();
  return PRAYERS.reduce((sum, p) => sum + (debt?.owed?.[p] ?? 0), 0);
};
const cursor = async (userId) => (await SalatDebt.findOne({ userId }).lean())?.lastAccrualDate;
const statusOf = async (userId, date, prayer) => {
  const log = await SalatLog.findOne({ userId, date }).lean();
  const e = log?.prayers?.[prayer];
  return e ? { status: e.status, auto: e.auto ?? false } : null;
};

describe('on (and every record from before the setting)', () => {
  test('an old record has no field and is on: the sweep counts as before, marks are automatic', async () => {
    const u = newUser();
    await seed(u, '2026-03-01');
    expect((await debtService.getDebtReadOnly(u)).counting).toBe(true);
    await debtService.ensureCaughtUp(u, '2026-03-04'); // 2 and 3 March
    expect(await owed(u)).toBe(10);
    expect(await statusOf(u, '2026-03-02', 'fajr')).toEqual({ status: 'missed', auto: true });
    expect((await SalatDebt.findOne({ userId: u }).lean()).counting).toBeUndefined();
  });

  test('never marked kaza: the person taps it themselves, which pays one back and clears auto', async () => {
    const u = newUser();
    await seed(u, '2026-03-01');
    await debtService.ensureCaughtUp(u, '2026-03-03');
    expect(await owed(u)).toBe(5);
    await updatePrayerStatus(u, 'asr', 'kaza', '2026-03-02');
    expect(await statusOf(u, '2026-03-02', 'asr')).toEqual({ status: 'kaza', auto: false });
    expect(await owed(u)).toBe(4);
    expect(await KazaUnit.countDocuments({ userId: u, status: 'owed' })).toBe(4);
  });

  test('the person confirming Miss keeps the unit and makes the mark their own', async () => {
    const u = newUser();
    await seed(u, '2026-03-01');
    await debtService.ensureCaughtUp(u, '2026-03-03');
    await updatePrayerStatus(u, 'isha', 'missed', '2026-03-02');
    expect(await statusOf(u, '2026-03-02', 'isha')).toEqual({ status: 'missed', auto: false });
    expect(await owed(u)).toBe(5);
  });

  test('an entry the person made before the sweep is never overwritten or counted', async () => {
    const u = newUser();
    await seed(u, '2026-03-01');
    await updatePrayerStatus(u, 'fajr', 'completed', '2026-03-02');
    await updatePrayerStatus(u, 'dhuhr', 'kaza', '2026-03-02');
    await updatePrayerStatus(u, 'asr', 'missed', '2026-03-02');
    expect(await owed(u)).toBe(1); // the person's own Miss
    await debtService.ensureCaughtUp(u, '2026-03-03');
    expect(await statusOf(u, '2026-03-02', 'fajr')).toEqual({ status: 'completed', auto: false });
    expect(await statusOf(u, '2026-03-02', 'dhuhr')).toEqual({ status: 'kaza', auto: false });
    expect(await statusOf(u, '2026-03-02', 'asr')).toEqual({ status: 'missed', auto: false });
    expect(await statusOf(u, '2026-03-02', 'maghrib')).toEqual({ status: 'missed', auto: true });
    expect(await owed(u)).toBe(3); // Asr (by hand), Maghrib and Isha (sweep)
  });

  test('turning it on while already on moves nothing: days not yet swept are still counted', async () => {
    const u = newUser();
    await seed(u, '2026-03-01');
    await debtService.setCounting(u, true, '2026-03-04');
    expect(await owed(u)).toBe(10);
    expect(await cursor(u)).toBe('2026-03-03');
  });
});

describe('off', () => {
  test('counts the days already over first, then nothing more; prayers stay open', async () => {
    const u = newUser();
    await seed(u, '2026-04-01');
    const res = await debtService.setCounting(u, false, '2026-04-03'); // 2 April was over
    expect(res.counting).toBe(false);
    expect(res.totalOwed).toBe(5);
    await debtService.ensureCaughtUp(u, '2026-04-10');
    expect(await owed(u)).toBe(5); // kept, nothing added
    expect(await cursor(u)).toBe('2026-04-02'); // left where it was
    expect(await SalatLog.countDocuments({ userId: u, date: { $gte: '2026-04-03' } })).toBe(0);
  });

  test("the person's own Miss still counts, and undoing it pays it back", async () => {
    const u = newUser();
    await seed(u, '2026-04-01');
    await debtService.setCounting(u, false, '2026-04-02');
    await updatePrayerStatus(u, 'maghrib', 'missed', '2026-04-05');
    expect(await owed(u)).toBe(1);
    await updatePrayerStatus(u, 'maghrib', 'kaza', '2026-04-05');
    expect(await owed(u)).toBe(0);
  });

  test('reset stays available and keeps it off', async () => {
    const u = newUser();
    await seed(u, '2026-04-01');
    await debtService.setCounting(u, false, '2026-04-04');
    expect(await owed(u)).toBe(10);
    const after = await debtService.resetDebt(u, '2026-04-04');
    expect(after).toMatchObject({ totalOwed: 0, counting: false });
    await debtService.ensureCaughtUp(u, '2026-04-08');
    expect(await owed(u)).toBe(0);
  });

  test('a first choice made before any record exists (onboarding) starts the record off', async () => {
    const u = newUser();
    const res = await debtService.setCounting(u, false, '2026-04-10');
    expect(res).toMatchObject({ counting: false, totalOwed: 0, since: '2026-04-10' });
    await debtService.ensureCaughtUp(u, '2026-04-20');
    expect(await owed(u)).toBe(0);
  });
});

describe('off, then on again', () => {
  test('counts from the day it is turned on, never back-dated', async () => {
    const u = newUser();
    await seed(u, '2026-05-01');
    await debtService.setCounting(u, false, '2026-05-03'); // 2 May counted: 5
    // 3 to 9 May: off, the person opens nothing
    await debtService.setCounting(u, true, '2026-05-10');
    expect(await owed(u)).toBe(5);
    expect(await cursor(u)).toBe('2026-05-09');
    await debtService.ensureCaughtUp(u, '2026-05-12'); // 10 and 11 May
    expect(await owed(u)).toBe(15);
    expect(
      await SalatLog.countDocuments({ userId: u, date: { $gte: '2026-05-03', $lte: '2026-05-09' } })
    ).toBe(0);
  });

  test('mid-day, off then on: that day is counted once it is over, the days before are not', async () => {
    const u = newUser();
    await seed(u, '2026-05-01');
    await debtService.ensureCaughtUp(u, '2026-05-02'); // 1 May is the cursor, nothing yet
    await debtService.setCounting(u, false, '2026-05-02');
    await debtService.setCounting(u, true, '2026-05-02');
    await debtService.ensureCaughtUp(u, '2026-05-03');
    expect(await owed(u)).toBe(5); // 2 May
  });

  test('mid-day, on then off: that day is not counted', async () => {
    const u = newUser();
    await seed(u, '2026-05-01');
    await debtService.setCounting(u, false, '2026-05-02');
    await debtService.setCounting(u, true, '2026-05-02');
    await debtService.setCounting(u, false, '2026-05-02');
    await debtService.ensureCaughtUp(u, '2026-05-05');
    expect(await owed(u)).toBe(0);
  });

  test('a mark the person made while it was off is kept when it is turned on', async () => {
    const u = newUser();
    await seed(u, '2026-05-01');
    await debtService.setCounting(u, false, '2026-05-02');
    await updatePrayerStatus(u, 'fajr', 'completed', '2026-05-04');
    await debtService.setCounting(u, true, '2026-05-04');
    await debtService.ensureCaughtUp(u, '2026-05-05');
    expect(await statusOf(u, '2026-05-04', 'fajr')).toEqual({ status: 'completed', auto: false });
    expect(await owed(u)).toBe(4); // 4 May without Fajr
  });
});

describe('rest days (Rayhanah) never create debt', () => {
  // 10 Feb: starts in Asr time ... 12 Feb: ends in Asr time; 11 Feb is a whole rest day.
  const setUp = async (userId) => {
    await CycleProfile.create({ userId, madhab: 'hanafi' });
    await CycleLog.create({
      userId,
      startDate: '2026-02-10',
      endDate: '2026-02-12',
      startMark: { slot: 'asr', prayed: false, enough: false },
      endMark: { slot: 'asr', enough: true },
    });
    await seed(userId, '2026-02-10');
  };

  test('on: the rest day owes nothing and has no automatic mark', async () => {
    const u = newUser();
    await setUp(u);
    await debtService.ensureCaughtUp(u, '2026-02-12');
    expect(await owed(u)).toBe(0);
    expect(await statusOf(u, '2026-02-11', 'fajr')).toBeNull();
  });

  test('off, then on across the rest day: still nothing', async () => {
    const u = newUser();
    await setUp(u);
    await debtService.setCounting(u, false, '2026-02-11');
    await debtService.setCounting(u, true, '2026-02-11');
    await debtService.ensureCaughtUp(u, '2026-02-12');
    expect(await owed(u)).toBe(0);
  });

  test('a rest day that stops being one: not counted while off, counted once on again', async () => {
    const u = newUser();
    await setUp(u);
    await debtService.ensureCaughtUp(u, '2026-02-12'); // 11 Feb remembered as a rest day
    await debtService.setCounting(u, false, '2026-02-12');
    await CycleLog.deleteMany({ userId: u });
    const before = await owed(u);
    await debtService.ensureCaughtUp(u, '2026-02-13');
    expect(await owed(u)).toBe(before);
    // It was remembered while counting was on, so it counts once it is on again: 11 Feb,
    // then 13 Feb from the new start. 12 Feb, while it was off, never does.
    await debtService.setCounting(u, true, '2026-02-13');
    await debtService.ensureCaughtUp(u, '2026-02-14');
    expect(await owed(u)).toBe(before + 10);
    expect(await statusOf(u, '2026-02-12', 'isha')).toBeNull();
  });
});

describe('concurrent sweeps', () => {
  test('many reads at once count each day exactly once (compare-and-swap kept)', async () => {
    const u = newUser();
    await seed(u, '2026-06-01');
    await Promise.all(Array.from({ length: 8 }, () => debtService.ensureCaughtUp(u, '2026-06-05')));
    expect(await owed(u)).toBe(15);
    expect(await KazaUnit.countDocuments({ userId: u })).toBe(15);
  });

  test('reads racing the switch to off count the days that were over once, and nothing after', async () => {
    const u = newUser();
    await seed(u, '2026-06-01');
    await Promise.all([
      ...Array.from({ length: 6 }, () => debtService.ensureCaughtUp(u, '2026-06-05')),
      debtService.setCounting(u, false, '2026-06-05'),
    ]);
    expect(await owed(u)).toBe(15);
    expect(await SalatDebtEvent.countDocuments({ userId: u })).toBe(15);
    await debtService.ensureCaughtUp(u, '2026-06-09');
    expect(await owed(u)).toBe(15);
  });
});

describe('over HTTP, and an old client that does not know the setting', () => {
  async function signIn(uid) {
    const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
    await request(app).post('/api/auth/verify').send({ idToken: token });
    return (r) => r.set('Authorization', `Bearer ${token}`);
  }

  test('every debt reply says whether it counts; PUT switches it', async () => {
    const uid = newUser();
    const auth = await signIn(uid);
    const first = await auth(request(app).get('/api/salat/debt?today=2026-07-01'));
    expect(first.status).toBe(200);
    expect(first.body.counting).toBe(true);

    const off = await auth(
      request(app).put('/api/salat/debt/counting?today=2026-07-02').send({ on: false })
    );
    expect(off.status).toBe(200);
    expect(off.body).toMatchObject({ ok: true, counting: false, totalOwed: 5 });

    const on = await auth(
      request(app).put('/api/salat/debt/counting?today=2026-07-05').send({ on: true })
    );
    expect(on.body).toMatchObject({ counting: true, totalOwed: 5 });
  });

  test('PUT without `on` is refused', async () => {
    const auth = await signIn(newUser());
    const res = await auth(request(app).put('/api/salat/debt/counting').send({}));
    expect(res.status).toBe(400);
  });

  test("an old client's reads (only `today`) never count while the person has it off", async () => {
    const uid = newUser();
    const auth = await signIn(uid);
    await auth(request(app).put('/api/salat/debt/counting?today=2026-07-01').send({ on: false }));
    const res = await auth(request(app).get('/api/salat?today=2026-07-08&date=2026-07-03'));
    expect(res.status).toBe(200);
    expect(res.body.log.prayers.fajr.status).toBe('pending');
    const debt = await auth(request(app).get('/api/salat/debt?today=2026-07-08'));
    expect(debt.body.totalOwed).toBe(0);
  });

  test("an old client's own marks still work, and replace an automatic one", async () => {
    const uid = newUser();
    const auth = await signIn(uid);
    await auth(request(app).get('/api/salat/debt?today=2026-07-01'));
    await auth(request(app).get('/api/salat/debt?today=2026-07-02')); // 1 July swept: 5
    const log = await auth(request(app).get('/api/salat?today=2026-07-02&date=2026-07-01'));
    expect(log.body.log.prayers.dhuhr).toMatchObject({ status: 'missed', auto: true });
    const res = await auth(
      request(app)
        .patch('/api/salat/prayer')
        .send({ date: '2026-07-01', prayer: 'dhuhr', status: 'kaza' })
    );
    expect(res.status).toBe(200);
    const debt = await auth(request(app).get('/api/salat/debt?today=2026-07-02'));
    expect(debt.body.totalOwed).toBe(4);
    const after = await auth(request(app).get('/api/salat?today=2026-07-02&date=2026-07-01'));
    expect(after.body.log.prayers.dhuhr.auto).toBeUndefined();
  });
});
