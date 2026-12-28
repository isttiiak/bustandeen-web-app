import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// NL8: at most 30 emails an hour from Compose. The limits are off outside
// production, so the app is loaded as production (like zikrRequestLimit).

const mail = stubMail();
let app, mongo;
const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const send = (body = { to: 'someone@test.dev', subject: 'Salam', body: 'Hello' }) =>
  request(app)
    .post('/api/admin/compose-email/send')
    .set('X-Admin-Token', `${part({ alg: 'none' })}.${part({ uid: 'servant' })}.`)
    .send(body);

beforeAll(async () => {
  process.env.NODE_ENV = 'production';
  app = (await import('../src/app.js')).default;
  process.env.NODE_ENV = 'test';
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_compose_limit' });
  const { default: AdminAccount } = await import('../src/models/AdminAccount.js');
  await AdminAccount.create({
    firebaseUid: 'servant',
    email: 'servant@test.dev',
    role: 'servant',
    createdBy: 's',
  });
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

test('the 31st in an hour is not sent, and a mistyped one does not count', async () => {
  expect((await send({ to: 'no address' })).status).toBe(400);
  for (let i = 0; i < 30; i++) expect((await send()).status).toBe(200);
  const refused = await send();
  expect(refused.status).toBe(429);
  expect(refused.body.error).toMatch(/30 emails in an hour/);
  expect(mail.messages).toHaveLength(30);
});
