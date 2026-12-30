import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import FastingLog from '../src/models/FastingLog.js';
import FastingProfile from '../src/models/FastingProfile.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';

// Fixed calendar dates are replayed as "today" (see fasting.e2e.test.js).
setClientDayBoundForTests(false);

// How a kaffarah is counted (issue 590). The 60 days for a Ramadan fast are in a row (Bukhari 1936).
// The schools differ on the 3 days of a broken oath (Quran 5:89): in a row unless the person chooses apart.

const fakeJwt = (payload) =>
  [{ alg: 'none', typ: 'JWT' }, payload]
    .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
    .join('.') + '.';

const day = (from, n) =>
  new Date(Date.parse(`${from}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

let mongo;
let person = 0;

/** A new account for each test, with only what the test needs. */
function newPerson() {
  const uid = `kaffarah${++person}`;
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  const auth = (r) => r.set('Authorization', `Bearer ${token}`);
  return {
    uid,
    auth,
    setKaffarah: (kaffarah) => auth(request(app).patch('/api/fasting/profile')).send({ kaffarah }),
    // Written straight to the collection: these are fasts already saved.
    fasted: (dates) =>
      FastingLog.insertMany(
        dates.map((date) => ({ userId: uid, date, category: 'kaffarah', status: 'completed' }))
      ),
    summary: async (today) =>
      (await auth(request(app).get(`/api/fasting/summary?today=${today}`))).body,
    savedFasts: async () =>
      JSON.stringify(await FastingLog.find({ userId: uid }).sort({ date: 1 }).lean()),
  };
}

describe('Kaffarah count', () => {
  beforeAll(async () => {
    process.env.DEV_AUTH_BYPASS = '1';
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test' });
  });

  afterAll(async () => {
    await mongoose.disconnect().catch(() => {});
    if (mongo) await mongo.stop();
  });

  describe.each([3, 60])('%i days in a row', (target) => {
    const start = '2026-08-01';
    const last = day(start, target - 1);
    const all = Array.from({ length: target }, (_, i) => day(start, i));

    test('with a start date, a finished one stays complete', async () => {
      const p = newPerson();
      await p.setKaffarah({ active: true, targetDays: target, startDate: start });
      await p.fasted(all);
      for (const later of [0, 1, 2, 30]) {
        const { kaffarah } = await p.summary(day(last, later));
        expect(kaffarah).toMatchObject({ currentRun: target, runStale: false });
      }
      // A later kaffarah fast does not undo it.
      await p.fasted([day(last, 10)]);
      const after = await p.summary(day(last, 40));
      expect(after.kaffarah).toMatchObject({
        completed: target + 1,
        currentRun: target,
        runStale: false,
      });
    });

    test('one day short, a gap still begins the count again', async () => {
      const p = newPerson();
      await p.setKaffarah({ active: true, targetDays: target, startDate: start });
      await p.fasted(all.slice(0, -1));
      const { kaffarah } = await p.summary(day(last, 1));
      expect(kaffarah).toMatchObject({ currentRun: 0, runStale: true, runStart: start });
    });

    test('without a start date, the count is what it was', async () => {
      const p = newPerson();
      await p.setKaffarah({ active: true, targetDays: target });
      await p.fasted(all);
      expect((await p.summary(day(last, 1))).kaffarah).toMatchObject({
        completed: target,
        currentRun: target,
        runStale: false,
      });
      expect((await p.summary(day(last, 2))).kaffarah).toMatchObject({
        completed: target,
        currentRun: 0,
        runStale: true,
      });
    });
  });

  test('fasts of an older kaffarah do not count towards a new one', async () => {
    const p = newPerson();
    await p.fasted(['2026-08-01', '2026-08-02', '2026-08-03']);
    await p.setKaffarah({ active: true, targetDays: 3, startDate: '2026-08-04' });
    expect((await p.summary('2026-08-04')).kaffarah).toMatchObject({
      completed: 3,
      currentRun: 0,
      runStale: false,
      runStart: null,
    });
    await p.fasted(['2026-08-04']);
    expect((await p.summary('2026-08-04')).kaffarah.currentRun).toBe(1);
  });

  test('a period does not break the 60 days, with a start date as without', async () => {
    const p = newPerson();
    await p.setKaffarah({ active: true, targetDays: 60, startDate: '2026-08-01' });
    await p.fasted(['2026-08-01', '2026-08-02', '2026-08-03', '2026-08-07']);
    await p
      .auth(request(app).post('/api/cycle/logs'))
      .send({ startDate: '2026-08-04', endDate: '2026-08-06', type: 'hayd', today: '2026-08-07' });
    expect((await p.summary('2026-08-07')).kaffarah).toMatchObject({
      currentRun: 4,
      runStale: false,
      runStart: '2026-08-01',
    });
  });

  test('3 days apart: every kaffarah fast from the start date counts, up to 3', async () => {
    const p = newPerson();
    await p.fasted(['2026-07-20', '2026-08-01']);
    const set = await p.setKaffarah({
      active: true,
      targetDays: 3,
      startDate: '2026-08-01',
      oathCount: 'apart',
    });
    expect(set.status).toBe(200);
    const one = await p.summary('2026-08-10');
    expect(one.profile.kaffarah).toEqual({
      active: true,
      targetDays: 3,
      startDate: '2026-08-01',
      oathCount: 'apart',
    });
    expect(one.kaffarah).toMatchObject({ completed: 2, currentRun: 1, runStale: false });

    await p.fasted(['2026-08-12', '2026-08-25']);
    expect((await p.summary('2026-10-01')).kaffarah).toMatchObject({
      currentRun: 3,
      runStale: false,
    });
    await p.fasted(['2026-09-01']);
    expect((await p.summary('2026-10-01')).kaffarah).toMatchObject({
      completed: 5,
      currentRun: 3,
    });
  });

  test('3 days are in a row unless the person chose apart', async () => {
    const p = newPerson();
    await p.setKaffarah({ active: true, targetDays: 3, startDate: '2026-08-01' });
    await p.fasted(['2026-08-01', '2026-08-03', '2026-08-05']);
    expect((await p.summary('2026-08-05')).kaffarah).toMatchObject({
      currentRun: 1,
      runStart: '2026-08-05',
    });
  });

  test('apart is refused for the 60 days, and without a start date', async () => {
    const p = newPerson();
    const sixty = { active: true, targetDays: 60, startDate: '2026-08-01', oathCount: 'apart' };
    expect((await p.setKaffarah(sixty)).status).toBe(400);
    const undated = { active: true, targetDays: 3, oathCount: 'apart' };
    expect((await p.setKaffarah(undated)).status).toBe(400);
  });

  // Released phone apps send only `active` and `targetDays`.
  test('released apps: stopping keeps the choice, starting again counts as before', async () => {
    const p = newPerson();
    await p.setKaffarah({
      active: true,
      targetDays: 3,
      startDate: '2026-08-01',
      oathCount: 'apart',
    });
    await p.fasted(['2026-08-01', '2026-08-05']);
    const saved = await p.savedFasts();

    expect((await p.setKaffarah({ active: true, targetDays: 3 })).status).toBe(200);
    expect((await p.summary('2026-08-06')).profile.kaffarah.oathCount).toBe('apart');

    await p.setKaffarah({ active: false, targetDays: 3 });
    expect((await p.summary('2026-08-06')).profile.kaffarah).toMatchObject({
      active: false,
      startDate: '2026-08-01',
      oathCount: 'apart',
    });

    await p.setKaffarah({ active: true, targetDays: 3 });
    const again = await p.summary('2026-08-06');
    expect(again.profile.kaffarah).toEqual({ active: true, targetDays: 3 });
    expect(again.kaffarah).toMatchObject({ currentRun: 1, runStale: false });
    expect(await p.savedFasts()).toBe(saved);
  });

  test('released apps: another kaffarah does not take over the start date or the choice', async () => {
    const p = newPerson();
    await p.setKaffarah({
      active: true,
      targetDays: 3,
      startDate: '2026-08-01',
      oathCount: 'apart',
    });
    await p.setKaffarah({ active: true, targetDays: 60 });
    expect((await p.summary('2026-08-06')).profile.kaffarah).toEqual({
      active: true,
      targetDays: 60,
    });
  });

  test('a profile saved before the choice existed reads as before, and is not rewritten', async () => {
    const p = newPerson();
    await FastingProfile.collection.insertOne({
      userId: p.uid,
      qadaOwed: 4,
      kaffarah: { active: true, targetDays: 3 },
      vows: [],
    });
    await p.fasted(['2026-08-01', '2026-08-02']);
    const saved = await p.savedFasts();
    const s = await p.summary('2026-08-03');
    expect(s.profile.kaffarah).toEqual({ active: true, targetDays: 3 });
    expect(s.kaffarah).toMatchObject({ completed: 2, currentRun: 2, runStale: false });
    const stored = await FastingProfile.collection.findOne({ userId: p.uid });
    expect(stored.kaffarah).toEqual({ active: true, targetDays: 3 });

    // Choosing changes the profile only: the qada and the fasts stay as they were.
    await p.setKaffarah({
      active: true,
      targetDays: 3,
      startDate: '2026-08-01',
      oathCount: 'apart',
    });
    expect((await p.summary('2026-08-03')).profile.qadaOwed).toBe(4);
    expect(await p.savedFasts()).toBe(saved);
  });
});
