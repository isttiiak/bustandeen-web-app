import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import FastingLog from '../src/models/FastingLog.js';
import { exportBackup, importBackup } from '../src/services/backup.service.js';

// Time audit e and M2: tarawih belongs to a night. Marking it never makes, changes or
// removes a fast; the old way of saving it (on a fast's row) still works.

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const today = day(0);
const night = day(3);

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_tarawih' });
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
    mark: (on, n = night) =>
      as(request(app).put('/api/fasting/tarawih').send({ night: n, tarawih: on })),
    nights: async () => (await as(request(app).get('/api/fasting/tarawih'))).body.nights,
    log: (body) => as(request(app).put('/api/fasting/log').send(body)),
    summary: async () => (await as(request(app).get(`/api/fasting/summary?today=${today}`))).body,
  };
}

describe('tarawih by night', () => {
  test('a night with no fast stays without one, also after the day has passed', async () => {
    const u = await signIn('tw1');
    expect((await u.mark(true)).status).toBe(200);
    expect(await u.nights()).toEqual([night]);
    expect((await u.summary()).stats.total).toBe(0);
    expect(await FastingLog.countDocuments({ userId: 'tw1' })).toBe(0);
  });

  test('it is marked once, and un-marked', async () => {
    const u = await signIn('tw2');
    await u.mark(true);
    await u.mark(true);
    expect(await u.nights()).toEqual([night]);
    await u.mark(false);
    expect(await u.nights()).toEqual([]);
  });

  test('a fast of any kind is left exactly as it is', async () => {
    const u = await signIn('tw3');
    for (const [n, body] of [
      [day(3), { category: 'qada', status: 'completed', hijri: '1 Ramadan', note: 'n' }],
      [day(4), { category: 'ramadan', status: 'broken' }],
      [day(5), { category: 'voluntary', voluntaryKind: 'mon_thu', status: 'completed' }],
    ]) {
      await u.log({ date: n, ...body });
      const before = (await FastingLog.findOne({ userId: 'tw3', date: n })).toObject();
      await u.mark(true, n);
      const after = (await FastingLog.findOne({ userId: 'tw3', date: n })).toObject();
      for (const k of ['category', 'status', 'hijri', 'note', 'voluntaryKind'])
        expect(after[k]).toEqual(before[k]);
    }
    expect((await u.summary()).qadaCompleted).toBe(1);
    expect((await u.nights()).sort()).toEqual([day(5), day(4), day(3)]);
  });

  test('an older mark on a fast row is read, and can be un-marked', async () => {
    const u = await signIn('tw4');
    await u.log({ date: night, category: 'ramadan', status: 'completed', tarawih: true });
    expect(await u.nights()).toEqual([night]);
    await u.mark(false);
    expect(await u.nights()).toEqual([]);
    expect((await FastingLog.findOne({ userId: 'tw4' })).status).toBe('completed');
  });

  test('clearing the fast keeps the night', async () => {
    const u = await signIn('tw5');
    await u.log({ date: night, category: 'ramadan', status: 'completed', tarawih: true });
    await u.as(request(app).delete(`/api/fasting/log?date=${night}`));
    expect(await u.nights()).toEqual([night]);
    expect(await FastingLog.countDocuments({ userId: 'tw5' })).toBe(0);
  });

  test('an old tab still marks on the fast row', async () => {
    const u = await signIn('tw6');
    const res = await u.log({
      date: night,
      category: 'ramadan',
      status: 'intended',
      tarawih: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.log).toMatchObject({ category: 'ramadan', status: 'intended', tarawih: true });
  });

  test("an old tab's tap no longer replaces a qada fast", async () => {
    const u = await signIn('tw7');
    await u.log({ date: night, category: 'qada', status: 'completed', note: 'n' });
    const res = await u.log({
      date: night,
      category: 'ramadan',
      status: 'intended',
      tarawih: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.log).toMatchObject({ category: 'qada', status: 'completed', note: 'n' });
    expect((await u.summary()).qadaCompleted).toBe(1);
    expect(await u.nights()).toEqual([night]);
  });

  test('a real change of the day to a Ramadan fast still works', async () => {
    const u = await signIn('tw8');
    await u.log({ date: night, category: 'qada', status: 'completed' });
    const res = await u.log({
      date: night,
      category: 'ramadan',
      status: 'completed',
      tarawih: false,
    });
    expect(res.body.log.category).toBe('ramadan');
  });

  test('a bad night is refused', async () => {
    const u = await signIn('tw9');
    expect((await u.mark(true, 'nope')).status).toBe(400);
  });

  test('the danger-zone delete of Ramadan removes the nights too', async () => {
    const u = await signIn('tw10');
    await u.mark(true);
    await u.as(request(app).delete('/api/fasting/category/ramadan'));
    expect(await u.nights()).toEqual([]);
  });

  test('nights survive a backup, and an older backup does not remove them', async () => {
    const u = await signIn('tw11');
    await u.mark(true, day(3));
    const file = await exportBackup('tw11');
    await u.mark(true, day(4));
    const old = JSON.parse(JSON.stringify(file));
    delete old.fasting.profile.tarawihNights;
    await importBackup('tw11', old);
    expect((await u.nights()).sort()).toEqual([day(4), day(3)]);
    await importBackup('tw11', file);
    expect((await u.nights()).sort()).toEqual([day(4), day(3)]);
  });
});
