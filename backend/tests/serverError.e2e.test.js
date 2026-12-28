import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// NL3: server errors and slow answers are kept, without anything private, and
// many errors at once are told at once.

const mail = stubMail();
const env = { ...process.env };
let app, mongo, AdminAccount, ServerErrorDaily, RateLimitCounter, service, server;
const rows = () => ServerErrorDaily.find().lean();
const until = async (check) => {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error('it did not happen');
};

beforeAll(async () => {
  AdminAccount = (await import('../src/models/AdminAccount.js')).default;
  ServerErrorDaily = (await import('../src/models/ServerErrorDaily.js')).default;
  RateLimitCounter = (await import('../src/models/RateLimitCounter.js')).default;
  service = await import('../src/services/serverError.service.js');
  app = (await import('../src/app.js')).default;
  const { requestLogger } = await import('../src/lib/logger.js');
  const { globalErrorHandler } = await import('../src/middleware/errorHandler.js');
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_server_errors' });
  await Promise.all([ServerErrorDaily.init(), RateLimitCounter.init()]);
  await AdminAccount.create(
    [
      { firebaseUid: 'servant', role: 'servant' },
      { firebaseUid: 'quiet', role: 'servant', emailChoices: { opsAlerts: false } },
      { firebaseUid: 'ansar', role: 'ansar', ansarDomain: 'general' },
    ].map((a) => ({ ...a, email: `${a.firebaseUid}@test.dev`, createdBy: 's' }))
  );

  // The production error path, on routes that fail as asked.
  server = express();
  server.use(requestLogger());
  server.use(express.json());
  server.post('/api/cycle/days/:date', (req) => {
    throw new Error(`Bad value "${req.body.note}" of a.b@mail.com, id ${'a1'.repeat(14)}`);
  });
  server.get(['/api/slow', '/api/cron/slow'], (_req, res) => setTimeout(() => res.end(), 3_100));
  server.use((err, req, res, next) => globalErrorHandler(err, req, res, next));
});

beforeEach(async () => {
  mail.messages.length = 0;
  await Promise.all([ServerErrorDaily.deleteMany({}), RateLimitCounter.deleteMany({})]);
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
  process.env.NODE_ENV = env.NODE_ENV;
  delete process.env.VERCEL_ENV;
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

const fail = () =>
  request(server).post('/api/cycle/days/2026-12-01?token=abc').send({ note: 'a private note' });

test('a failed request is counted once per kind, without anything private', async () => {
  process.env.NODE_ENV = 'production';
  expect((await fail()).status).toBe(500);
  await until(async () => (await rows()).length === 1);
  await fail();
  await until(async () => (await rows())[0].count === 2);
  const [row] = await rows();
  expect(row).toMatchObject({
    kind: 'error',
    method: 'POST',
    route: '/api/cycle/days/:date',
    status: 500,
    message: 'Bad value "…" of <email>, id <id>',
  });
  expect(row.where).toMatch(/^serverError\.e2e\.test\.js:\d+$/);
  // Without the database's own random id: its hex digits can spell "abc" by chance.
  const stored = JSON.stringify({ ...row, _id: undefined });
  expect(stored).toContain('/api/cycle/days/:date');
  expect(stored).not.toMatch(/private|2026-12-01|abc|mail\.com|a1a1/);
});

test('an answer over 3 seconds is counted, but not a scheduled job', async () => {
  await Promise.all(['/api/slow', '/api/cron/slow'].map((path) => request(server).get(path)));
  await until(async () => (await rows()).length > 0);
  await new Promise((r) => setTimeout(r, 100));
  expect(await rows()).toHaveLength(1);
  const report = await service.getServerErrorReport();
  expect(report).toMatchObject({ daily: [], top: [] });
  expect(report.slow).toMatchObject([{ method: 'GET', route: '/api/slow', count: 1, days: 1 }]);
}, 15_000);

describe('many errors at once', () => {
  const problem = (n = 1) => ({
    kind: 'error',
    method: 'GET',
    route: `/api/x${n}`,
    status: 500,
    message: 'boom',
    version: '1.0.0',
  });
  const record = async (count) => {
    for (let i = 0; i < count; i++) await service.recordServerProblem(problem(i % 3));
  };

  test('one email at the tenth, to those who want alerts, and one an hour', async () => {
    await record(9);
    expect(mail.messages).toHaveLength(0);
    await record(15);
    expect(mail.messages.map((x) => x.to)).toEqual(['servant@test.dev']);
    expect(mail.messages[0].text).toMatch(/10 times in the last 10 minutes/);
    await RateLimitCounter.updateMany({}, { $set: { resetAt: new Date(0) } });
    await record(10);
    expect(mail.messages).toHaveLength(2);
  });

  test('a preview deployment only counts', async () => {
    process.env.VERCEL_ENV = 'preview';
    await record(12);
    expect(mail.messages).toHaveLength(0);
    expect((await service.getServerErrorReport()).daily[0].count).toBe(12);
  });

  test('two at the same moment make one counter', async () => {
    await Promise.all(Array.from({ length: 8 }, () => service.recordServerProblem(problem())));
    expect(await rows()).toMatchObject([{ count: 8 }]);
  });
});

test('only the Servant may read them', async () => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const read = (uid) =>
    request(app)
      .get('/api/admin/ops/server-errors')
      .set('X-Admin-Token', `${part({ alg: 'none' })}.${part({ uid })}.`);
  expect((await read('ansar')).status).toBe(403);
  const res = await read('servant');
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ ok: true, daily: [], top: [], slow: [] });
});

test('the place is our own code, never a library', () => {
  expect(
    service.codePlace(
      'Error: x\n at a (/var/task/node_modules/mongoose/lib/q.js:1:2)\n at b (file:///var/task/backend/src/services/salat.service.ts:120:9)'
    )
  ).toBe('salat.service.ts:120');
  expect(service.codePlace('Error: x\n at node:internal/process:1:2')).toBe('unknown');
  expect(service.codePlace(undefined)).toBe('unknown');
});
