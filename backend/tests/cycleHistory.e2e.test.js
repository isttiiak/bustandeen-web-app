import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import CycleLog from '../src/models/CycleLog.js';
import * as cycle from '../src/services/cycle.service.js';

// GET /api/cycle/history feeds the PDF report and the CSV. "Full history" must mean all of it:
// the summary stops at 24 episodes and 60 days of notes.

const TODAY = '2026-12-14';
const shift = (d, by) =>
  new Date(Date.parse(`${d}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const fakeJwt = (payload) =>
  [{ alg: 'none', typ: 'JWT' }, payload]
    .map((p) => Buffer.from(JSON.stringify(p)).toString('base64url'))
    .join('.') + '.';
const as = (uid) => ['Authorization', `Bearer ${fakeJwt({ uid, email: `${uid}@test.dev` })}`];

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_cycle_history' });
  await CycleLog.insertMany(
    Array.from({ length: 30 }, (_, i) => ({
      userId: 'history-1',
      type: 'hayd',
      startDate: shift(TODAY, -28 * (i + 1)),
      endDate: shift(TODAY, -28 * (i + 1) + 5),
    }))
  );
  await CycleLog.create({ userId: 'history-2', startDate: '2026-12-01', endDate: '2026-12-05' });
  const note = { flow: 'heavy', symptoms: ['cramps'], moods: ['calm'], garden: ['dhikr'] };
  await cycle.upsertDay('history-1', { date: shift(TODAY, -280), ...note });
  await cycle.upsertDay('history-1', { date: shift(TODAY, -10), garden: ['dhikr'] });
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

test('every episode, oldest first, and notes older than the summary keeps', async () => {
  const res = await request(app)
    .get(`/api/cycle/history?today=${TODAY}`)
    .set(...as('history-1'));
  expect(res.status).toBe(200);
  expect(res.headers['cache-control']).toBe('no-store');
  expect(res.body.logs).toHaveLength(30);
  expect(res.body.logs[0].startDate).toBe(shift(TODAY, -840));
  expect(res.body.logs.at(-1)).toEqual({
    type: 'hayd',
    startDate: shift(TODAY, -28),
    endDate: shift(TODAY, -23),
  });
  // The day with only garden ticks has nothing for a doctor, and the garden never goes along.
  expect(res.body.days).toEqual([
    { date: shift(TODAY, -280), flow: 'heavy', symptoms: ['cramps'], moods: ['calm'] },
  ]);
});

test('only her own, and only signed in', async () => {
  const other = await request(app)
    .get(`/api/cycle/history?today=${TODAY}`)
    .set(...as('history-2'));
  expect(other.body.logs).toEqual([
    { type: 'hayd', startDate: '2026-12-01', endDate: '2026-12-05' },
  ]);
  expect(other.body.days).toEqual([]);
  expect((await request(app).get('/api/cycle/history')).status).toBe(401);
});
