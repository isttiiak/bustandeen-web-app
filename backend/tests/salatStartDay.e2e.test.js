import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import KazaUnit from '../src/models/KazaUnit.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatDebtEvent from '../src/models/SalatDebtEvent.js';
import SalatLog from '../src/models/SalatLog.js';
import * as debt from '../src/services/salatDebt.service.js';
import {
  getBounceBack,
  getSalatAnalytics,
  updatePrayerStatus,
} from '../src/services/salat.service.js';

// A new person's first day (owner, 2026-11-30): the app counts as missed only the prayers
// that begin after they start. Clients send how many of the prayer date's five have begun
// (`begun`), or `none` when no place is known. Clients without it are counted as before.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const today = day(0);
const first = day(1);
const ALL = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_start_day' });
  await Promise.all([SalatDebt.init(), SalatLog.init(), KazaUnit.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

async function person(uid) {
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  await request(app).post('/api/auth/verify').send({ idToken: token });
  const as = (r) => r.set('Authorization', `Bearer ${token}`);
  return (q) => as(request(app).get(`/api/salat/debt?${q}`));
}
const owedOf = async (uid) => {
  const d = await SalatDebt.findOne({ userId: uid });
  return ALL.filter((p) => d.owed[p] === 1);
};

const READS = [
  ['log', (q) => `/api/salat?date=${today}&${q}`],
  ['history', (q) => `/api/salat/history?days=7&${q}`],
  ['analytics', (q) => `/api/salat/analytics?days=7&${q}`],
  ['debt', (q) => `/api/salat/debt?${q}`],
];

describe('the first day counts from the next prayer', () => {
  test.each([
    [0, ALL],
    [1, ['dhuhr', 'asr', 'maghrib', 'isha']],
    [2, ['asr', 'maghrib', 'isha']],
    [3, ['maghrib', 'isha']],
    [4, ['isha']],
    [5, []],
  ])('%i begun at the start', async (begun, owed) => {
    const uid = `begun-${begun}`;
    const get = await person(uid);
    await get(`today=${first}&begun=${begun}`);
    await get(`today=${today}&begun=0`);
    expect(await owedOf(uid)).toEqual(owed);
    expect(await KazaUnit.countDocuments({ userId: uid })).toBe(owed.length);
    expect(await SalatDebtEvent.countDocuments({ userId: uid })).toBe(owed.length);
    const log = await SalatLog.findOne({ userId: uid, date: first });
    for (const p of ALL)
      expect(log?.prayers[p].status ?? 'pending').toBe(owed.includes(p) ? 'missed' : 'pending');
  });

  test.each(READS)('%s as the first read', async (name, url) => {
    const uid = `read-${name}`;
    const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
    await request(app).post('/api/auth/verify').send({ idToken: token });
    const get = (q) => request(app).get(url(q)).set('Authorization', `Bearer ${token}`);
    expect((await get(`today=${first}&begun=3`)).status).toBe(200);
    await get(`today=${today}&begun=1`);
    expect(await owedOf(uid)).toEqual(['maghrib', 'isha']);
  });

  test('the next day is a whole day', async () => {
    const uid = 'second-day';
    const get = await person(uid);
    await get(`today=${day(2)}&begun=5`);
    await get(`today=${today}&begun=0`);
    expect(await owedOf(uid)).toEqual(ALL);
    expect(await KazaUnit.distinct('missedDate', { userId: uid })).toEqual([day(1)]);
  });

  test('a later read of the same day does not move the start', async () => {
    const uid = 'later-read';
    const get = await person(uid);
    await get(`today=${first}&begun=1`);
    await get(`today=${first}&begun=4`);
    await get(`today=${first}&begun=none`);
    await get(`today=${today}&begun=0`);
    expect(await owedOf(uid)).toEqual(['dhuhr', 'asr', 'maghrib', 'isha']);
  });

  test('several first reads at once agree', async () => {
    const uid = 'parallel';
    const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
    await request(app).post('/api/auth/verify').send({ idToken: token });
    const get = (url, q) => request(app).get(url(q)).set('Authorization', `Bearer ${token}`);
    await Promise.all(READS.map(([, url]) => get(url, `today=${first}&begun=3`)));
    await Promise.all(READS.map(([, url]) => get(url, `today=${today}&begun=0`)));
    expect(await owedOf(uid)).toEqual(['maghrib', 'isha']);
  });
});

describe('no place: what had begun is not known', () => {
  test('nothing of that day is counted', async () => {
    const uid = 'none';
    const get = await person(uid);
    await get(`today=${first}&begun=none`);
    await get(`today=${today}&begun=none`);
    expect(await owedOf(uid)).toEqual([]);
  });

  test('a place saved later that day: counted from then', async () => {
    const uid = 'none-then-place';
    const get = await person(uid);
    await get(`today=${first}&begun=none`);
    await get(`today=${first}&begun=3`);
    await get(`today=${today}&begun=0`);
    expect(await owedOf(uid)).toEqual(['maghrib', 'isha']);
  });

  test('a place saved the next day does not fill in the first', async () => {
    const uid = 'none-next-day';
    const get = await person(uid);
    await get(`today=${first}&begun=none`);
    await get(`today=${today}&begun=0`);
    await get(`today=${today}&begun=1`);
    expect(await owedOf(uid)).toEqual([]);
  });

  test('before noon, yesterday still open: the first day is today', async () => {
    const uid = 'none-morning';
    const get = await person(uid);
    await get(`today=${first}&openDay=${day(2)}&begun=none`);
    const d = await SalatDebt.findOne({ userId: uid }).lean();
    expect(d.since).toBe(first);
    expect(d.firstDay).toMatchObject({ date: first, begun: null });
    await get(`today=${today}&openDay=${first}&begun=none`);
    await get(`today=${today}&begun=none`);
    expect(await owedOf(uid)).toEqual([]);
  });
});

describe('what stays as it was', () => {
  test('an old client (no begun): the whole first day, also with a new tab later', async () => {
    const uid = 'old-client';
    const get = await person(uid);
    await get(`today=${first}`);
    await get(`today=${first}&begun=4`);
    await get(`today=${today}&begun=0`);
    expect(await owedOf(uid)).toEqual(ALL);
  });

  test('an old tab beside a new one does not count the rest', async () => {
    const uid = 'old-tab';
    const get = await person(uid);
    await get(`today=${first}&begun=3`);
    await get(`today=${first}`);
    await get(`today=${today}`);
    await get(`today=${today}&begun=0`);
    expect(await owedOf(uid)).toEqual(['maghrib', 'isha']);
  });

  test('someone who already has a record is counted as before', async () => {
    const uid = 'existing';
    const get = await person(uid);
    await SalatDebt.create({ userId: uid, since: day(9), lastAccrualDate: day(2) });
    await get(`today=${today}&begun=5`);
    expect(await owedOf(uid)).toEqual(ALL);
    expect((await SalatDebt.findOne({ userId: uid }).lean()).firstDay).toBeUndefined();
  });

  test.each(['6', '-1', 'x', '1.5', ''])('begun=%s is refused', async (bad) => {
    const get = await person('bad');
    expect((await get(`today=${today}&begun=${bad}`)).status).toBe(400);
  });
});

describe('marks by hand on the first day', () => {
  test('Missed is owed, Done is done, also when synced days later', async () => {
    const uid = 'by-hand';
    const get = await person(uid);
    await get(`today=${day(2)}&begun=3`);
    await get(`today=${today}&begun=0`);
    await updatePrayerStatus(uid, 'fajr', 'missed', day(2));
    await updatePrayerStatus(uid, 'dhuhr', 'completed', day(2));
    await updatePrayerStatus(uid, 'isha', 'completed', day(2)); // counted, then paid back
    const units = await KazaUnit.find({ userId: uid, missedDate: day(2), status: 'owed' });
    expect(units.map((u) => u.prayer).sort()).toEqual(['fajr', 'maghrib']);
    await get(`today=${today}&begun=0`);
    expect(await KazaUnit.countDocuments({ userId: uid, missedDate: day(2), status: 'owed' })).toBe(
      2
    );
  });

  test('a fresh start on the first day keeps it', async () => {
    const uid = 'reset';
    const get = await person(uid);
    await get(`today=${first}&begun=3`);
    await debt.resetDebt(uid, first);
    await get(`today=${today}&begun=0`);
    expect(await owedOf(uid)).toEqual(['maghrib', 'isha']);
  });

  test('a rest day that is taken back counts only what was counted that day', async () => {
    const uid = 'rest';
    await SalatDebt.create({
      userId: uid,
      since: first,
      lastAccrualDate: first,
      skippedRestDays: [first],
      restDaysSeeded: true,
      firstDay: { date: first, begun: 3 },
    });
    await debt.restoreUncoveredDays(uid, today);
    expect(await owedOf(uid)).toEqual(['maghrib', 'isha']);
  });
});

describe('what the app is told, and the statistics', () => {
  test('the debt reply names the prayers that are not counted', async () => {
    const get = await person('reply');
    const res = await get(`today=${first}&begun=2`);
    expect(res.body.firstDay).toEqual({ date: first, notCounted: ['fajr', 'dhuhr'] });
    const old = await (await person('reply-old'))(`today=${first}`);
    expect(old.body.firstDay).toBeNull();
    const unknown = await (await person('reply-none'))(`today=${first}&begun=none`);
    expect(unknown.body.firstDay).toEqual({ date: first, notCounted: ALL });
  });

  test('analytics: not missed, not in the total; a mark by hand counts', async () => {
    const uid = 'stats';
    const get = await person(uid);
    await get(`today=${first}&begun=3`);
    const read = () => getSalatAnalytics(uid, 2, today, undefined, first);
    let a = await read();
    expect(a.missedCount).toBe(2); // maghrib and isha
    expect(a.perPrayer.fajr.missed).toBe(0);
    expect(a.totalPossiblePrayers).toBe(7); // two of the first day, five of today
    await updatePrayerStatus(uid, 'fajr', 'completed', first);
    a = await read();
    expect([a.completedCount, a.missedCount, a.totalPossiblePrayers]).toEqual([1, 2, 8]);
    await updatePrayerStatus(uid, 'dhuhr', 'missed', first);
    a = await read();
    expect([a.missedCount, a.totalPossiblePrayers]).toEqual([3, 9]);
  });

  test('analytics: a window without the first day is unchanged', async () => {
    const uid = 'stats-later';
    await SalatDebt.create({
      userId: uid,
      since: day(9),
      lastAccrualDate: day(1),
      firstDay: { date: day(9), begun: 5 },
    });
    const a = await getSalatAnalytics(uid, 2, today, undefined, first);
    expect([a.missedCount, a.totalPossiblePrayers]).toEqual([5, 10]);
  });

  test('bounce back: a part of a day is no slip', async () => {
    const uid = 'bounce';
    await SalatDebt.create({
      userId: uid,
      since: day(4),
      lastAccrualDate: day(1),
      firstDay: { date: day(4), begun: 3 },
    });
    await updatePrayerStatus(uid, 'isha', 'completed', day(4));
    for (const n of [3, 2])
      for (const p of ALL) await updatePrayerStatus(uid, p, 'completed', day(n));
    const b = await getBounceBack(uid, today);
    expect(b.afterSlipDays).toBe(0);
    expect(b.afterFullDays).toBe(2);
  });
});
