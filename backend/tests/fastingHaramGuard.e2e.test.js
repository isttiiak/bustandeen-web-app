import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

// P7-02 (owner, 2026-12-15): the server refuses a fast on a day that is ḥarām by the person's own CERTAIN Hijri
// date (1 Shawwāl, 10 to 13 Dhul Ḥijjah), with code `fast_day_haram`. A forecast day is never refused (a
// Bangladesh 30 Ramaḍān can fall on Umm al-Qura's 1 Shawwāl), clients that send no Hijri date are not checked, and
// tarawih is never refused.
setClientDayBoundForTests(false);

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};

let mongo;

describe('Fasting: ḥarām days', () => {
  beforeAll(async () => {
    process.env.DEV_AUTH_BYPASS = '1';
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test' });
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase().catch(() => {});
      await mongoose.disconnect().catch(() => {});
    }
    if (mongo) await mongo.stop();
  });

  const token = fakeJwt({ uid: 'h1', email: 'h1@test.dev', name: 'H1' });
  const auth = (r) => r.set('Authorization', `Bearer ${token}`);
  const put = (body) => auth(request(app).put('/api/fasting/log')).send(body);
  const read = (date) => auth(request(app).get(`/api/fasting?date=${date}`));
  const day = (month, d, certain) => ({ year: 1448, month, day: d, certain });

  test.each([
    ['1 Shawwāl', '2027-03-09', day(10, 1, true), 'voluntary'],
    ['10 Dhul Ḥijjah', '2027-05-17', day(12, 10, true), 'qada'],
    ['11 Dhul Ḥijjah', '2027-05-18', day(12, 11, true), 'voluntary'],
    ['12 Dhul Ḥijjah', '2027-05-19', day(12, 12, true), 'voluntary'],
    ['13 Dhul Ḥijjah', '2027-05-20', day(12, 13, true), 'ramadan'],
  ])(
    'refuses a fast on %s when the date is certain, and saves nothing',
    async (_l, date, hijriDay, category) => {
      for (const status of ['intended', 'completed', 'broken']) {
        const res = await put({ date, category, status, hijriDay });
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('fast_day_haram');
      }
      expect((await read(date)).body.log).toBeNull();
    }
  );

  test('accepts a forecast 1 Shawwāl: a Bangladesh 30th Ramaḍān (10 March 2027)', async () => {
    const res = await put({
      date: '2027-03-10',
      category: 'ramadan',
      status: 'completed',
      hijriDay: day(10, 1, false),
    });
    expect(res.status).toBe(200);
    expect((await read('2027-03-10')).body.log.category).toBe('ramadan');
  });

  test('a client that sends no Hijri date is not checked (older website and app versions)', async () => {
    const res = await put({ date: '2027-03-11', category: 'voluntary', status: 'intended' });
    expect(res.status).toBe(200);
  });

  test('disliked and ordinary days are never refused: 30 Shaʿbān, 14 Dhul Ḥijjah, ʿArafah', async () => {
    for (const [date, hijriDay] of [
      ['2027-02-08', day(8, 30, true)],
      ['2027-05-21', day(12, 14, true)],
      ['2027-05-16', day(12, 9, true)],
    ]) {
      const res = await put({ date, category: 'voluntary', status: 'intended', hijriDay });
      expect(res.status).toBe(200);
    }
  });

  test('a malformed Hijri date is refused without the ḥarām code', async () => {
    const res = await put({
      date: '2027-04-01',
      category: 'voluntary',
      status: 'intended',
      hijriDay: { year: 1448, month: 13, day: 1, certain: true },
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBeUndefined();
  });

  test('tarawih is never refused by this check (a night, not a fast)', async () => {
    const res = await auth(request(app).put('/api/fasting/tarawih')).send({
      night: '2027-03-09',
      tarawih: true,
    });
    expect(res.status).toBe(200);
  });

  test('other refusals keep their own shape: a nadhr without a vow has no code', async () => {
    const res = await put({ date: '2027-04-02', category: 'nadhr', status: 'intended' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBeUndefined();
  });

  // Eid announced after the fast was logged (owner, 2026-12-24): the fast stays, and counts towards nothing.
  describe('a fast logged before its day was announced as Eid', () => {
    const EID = '2027-03-11'; // a Thursday
    const other = fakeJwt({ uid: 'h2', email: 'h2@test.dev', name: 'H2' });
    const as = (r) => r.set('Authorization', `Bearer ${other}`);
    const log = (body) => as(request(app).put('/api/fasting/log')).send(body);
    const summary = async (query) =>
      (await as(request(app).get(`/api/fasting/summary?today=2027-03-16&${query}`))).body;
    const statusOn = async (date) =>
      (await as(request(app).get(`/api/fasting?date=${date}`))).body.log?.status;

    test('an intention there is not completed; one on the day before is', async () => {
      await log({ date: '2027-03-10', category: 'qada', status: 'intended' });
      await log({ date: EID, category: 'qada', status: 'intended' });
      const s = await summary(`haram=${EID}`);
      expect(s.qadaCompleted).toBe(1);
      expect(await statusOn('2027-03-10')).toBe('completed');
      expect(await statusOn(EID)).toBe('intended');
    });

    test('a completed one counts in no total, make-up or vow, and is not removed', async () => {
      await log({ date: EID, category: 'qada', status: 'completed' });
      const before = await summary('');
      expect([before.qadaCompleted, before.stats.total, before.stats.thisMonth]).toEqual([2, 2, 2]);
      const s = await summary(`haram=${EID},2027-05-18`);
      expect([s.qadaCompleted, s.stats.total, s.stats.thisMonth, s.stats.last30]).toEqual([
        1, 1, 1, 1,
      ]);
      expect(s.recentLogs.map((l) => l.date)).toContain(EID);
      expect(await statusOn(EID)).toBe('completed');

      const vow = await as(request(app).post('/api/fasting/vows')).send({
        title: 'v',
        targetDays: 3,
      });
      const vowId = vow.body.profile.vows[0]._id;
      await log({ date: EID, category: 'nadhr', vowId, status: 'completed' });
      expect((await summary('')).profile.vows[0].completed).toBe(1);
      expect((await summary(`haram=${EID}`)).profile.vows[0].completed).toBe(0);
    });

    test('the Monday and Thursday streak steps over it', async () => {
      for (const date of ['2027-03-08', EID, '2027-03-15']) {
        await log({ date, category: 'voluntary', voluntaryKind: 'mon_thu', status: 'completed' });
      }
      expect((await summary('')).stats.monThuStreak).toBe(3);
      const { stats } = await summary(`haram=${EID}`);
      expect([stats.monThuStreak, stats.bestMonThuStreak, stats.voluntaryTotal]).toEqual([2, 2, 2]);
    });

    test('a kaffarah run treats a logged Eid as it always treated one with nothing logged', async () => {
      for (const date of ['2027-03-12', EID, '2027-03-13', '2027-03-14', '2027-03-15']) {
        await log({ date, category: 'kaffarah', status: 'completed' });
      }
      const logged = (await summary(`haram=${EID}`)).kaffarah;
      await as(request(app).delete(`/api/fasting/log?date=${EID}`));
      expect((await summary('')).kaffarah).toEqual(logged);
      expect(logged).toEqual({
        completed: 4,
        currentRun: 4,
        runStale: false,
        runStart: '2027-03-12',
      });
    });

    test('a malformed list is refused', async () => {
      const res = await as(request(app).get('/api/fasting/summary?haram=eid'));
      expect(res.status).toBe(400);
    });
  });
});
