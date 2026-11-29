import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import CycleLog from '../src/models/CycleLog.js';
import SalatDebt from '../src/models/SalatDebt.js';
import SalatLog from '../src/models/SalatLog.js';
import { exportBackup, importBackup } from '../src/services/backup.service.js';
import { getNoorSummary } from '../src/services/noor.service.js';
import { getSalatAnalytics, updatePrayerStatus } from '../src/services/salat.service.js';

// Time audit g: tahajjud is kept by night (named after the daylight that follows it),
// with the moment it was prayed. One night counts once. Older nafl marks stay as they are.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_tahajjud' });
  await SalatLog.init();
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

async function signIn(uid) {
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  await request(app).post('/api/auth/verify').send({ idToken: token });
  const as = (r) => r.set('Authorization', `Bearer ${token}`);
  return {
    as,
    put: (body) =>
      as(
        request(app)
          .put('/api/salat/tahajjud')
          .send({ rakat: 2, ...body })
      ),
    get: async (night = day(0)) =>
      (await as(request(app).get(`/api/salat/tahajjud?night=${night}`))).body,
  };
}

describe('tahajjud by night', () => {
  test('keeps the moment, the real date and the rakat, once per night', async () => {
    const u = await signIn('th1');
    const night = day(0);
    const at = new Date(Date.now() - 4 * 3_600_000).toISOString();
    expect((await u.put({ night, done: true, at, date: day(1) })).status).toBe(200);
    // Again before Fajr: the same night, the first moment is kept.
    await u.put({ night, done: true, rakat: 8, at: new Date().toISOString(), date: day(0) });
    const res = await u.get(night);
    expect(res.entry).toMatchObject({ rakat: 8, at, date: day(1) });
    expect(res).toMatchObject({ nights: 1, currentStreak: 1, bestStreak: 1 });
  });

  test('two taps at once make one row', async () => {
    const u = await signIn('th2');
    await Promise.all([u.put({ night: day(0), done: true }), u.put({ night: day(0), done: true })]);
    expect(await SalatLog.countDocuments({ userId: 'th2' })).toBe(1);
    expect((await u.get()).nights).toBe(1);
  });

  test('the streak counts nights; tonight may still be open', async () => {
    const u = await signIn('th3');
    for (const n of [1, 2, 3, 6, 7]) await u.put({ night: day(n), done: true });
    expect(await u.get()).toMatchObject({ nights: 5, currentStreak: 3, bestStreak: 3 });
    await u.put({ night: day(0), done: true });
    expect((await u.get()).currentStreak).toBe(4);
    await u.put({ night: day(2), done: false });
    expect(await u.get()).toMatchObject({ nights: 5, currentStreak: 2 });
  });

  test('a Rayhanah rest day neither breaks nor extends the streak', async () => {
    const u = await signIn('th4');
    await CycleLog.create({ userId: 'th4', type: 'hayd', startDate: day(3), endDate: day(2) });
    for (const n of [1, 4, 5]) await u.put({ night: day(n), done: true });
    expect((await u.get()).currentStreak).toBe(3);
  });

  test('it never touches the prayers, the nafl entry or the kaza of that date', async () => {
    const u = await signIn('th5');
    const night = day(1);
    await updatePrayerStatus('th5', 'fajr', 'completed', night);
    await u.as(
      request(app)
        .patch('/api/salat/nafl')
        .send({ date: night, completed: true, types: ['duha', 'tahajjud'], rakat: 6 })
    );
    const before = (await SalatLog.findOne({ userId: 'th5' })).toObject();
    await u.put({ night, done: true });
    await u.put({ night, done: false });
    const after = (await SalatLog.findOne({ userId: 'th5' })).toObject();
    expect(after.prayers).toEqual(before.prayers);
    expect(after.nafl).toEqual(before.nafl);
    // An older tahajjud mark stays where it is and is not counted as a night.
    expect((await u.get()).nights).toBe(0);
  });

  test('a night whose date has not begun adds no kaza and no missed prayer', async () => {
    const u = await signIn('th6');
    await u.as(request(app).get(`/api/salat/debt?today=${day(0)}`));
    await u.put({ night: day(-1), done: true });
    await u.as(request(app).get(`/api/salat/debt?today=${day(0)}`));
    const owed = (await SalatDebt.findOne({ userId: 'th6' })).owed.toObject();
    expect(Object.values(owed).every((n) => n === 0)).toBe(true);
    expect((await getSalatAnalytics('th6', 7, day(0), undefined, day(0))).missedCount).toBe(0);
  });

  test('it still counts as a voluntary prayer in Noor and the nafl days', async () => {
    const u = await signIn('th7');
    await u.put({ night: day(0), done: true });
    expect((await getNoorSummary('th7', day(0))).today.score).toBeGreaterThan(0);
    expect((await getSalatAnalytics('th7', 1, day(0), undefined, day(0))).naflDays).toBe(1);
  });

  test('an impossible moment is left out; a future night and bad input are refused', async () => {
    const u = await signIn('th8');
    await u.put({ night: day(0), done: true, at: '2031-01-01T00:00:00.000Z' });
    expect((await u.get()).entry.at).toBeUndefined();
    expect((await u.put({ night: '2031-01-01', done: true })).status).toBe(400);
    expect((await u.put({ night: 'nope', done: true })).status).toBe(400);
    expect((await u.put({ night: day(0), done: true, rakat: 1 })).status).toBe(400);
  });

  test('a write queued offline and synced days later keeps its own night and moment', async () => {
    const u = await signIn('th9');
    const at = new Date(Date.now() - 5 * 86_400_000).toISOString();
    await u.put({ night: day(5), done: true, at, date: day(5) });
    expect((await u.get(day(5))).entry).toMatchObject({ at, date: day(5) });
  });

  test('an old client marking a prayer on that row keeps the night', async () => {
    const u = await signIn('th10');
    await u.put({ night: day(1), done: true });
    await u.as(
      request(app)
        .patch('/api/salat/prayer')
        .send({ prayer: 'fajr', status: 'completed', date: day(1) })
    );
    expect((await u.get()).nights).toBe(1);
  });

  test('a backup carries it', async () => {
    const u = await signIn('th11');
    await u.put({ night: day(1), done: true, rakat: 4 });
    const file = JSON.parse(JSON.stringify(await exportBackup('th11')));
    await u.put({ night: day(1), done: false });
    await importBackup('th11', file);
    expect((await u.get(day(1))).entry.rakat).toBe(4);
  });
});
