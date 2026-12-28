import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// NL7: the sealed second Servant, and the email everyone gets when it is used.

const mail = stubMail();
let app, mongo, AdminAccount, AdminAuditLog, createSpareServant;
const EMAIL = 'spare@test.dev';

const notFound = Object.assign(new Error('none'), { code: 'auth/user-not-found' });
const firebase = (existing) => ({
  getUserByEmail: jest.fn(async () => {
    if (existing) return existing;
    throw notFound;
  }),
  createUser: jest.fn(async () => ({ uid: 'spare' })),
  updateUser: jest.fn(),
  revokeRefreshTokens: jest.fn(),
});
const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const open = (uid, authTime) =>
  request(app)
    .get('/api/admin/auth/session')
    .set('X-Admin-Token', `${part({ alg: 'none' })}.${part({ uid, auth_time: authTime })}.`);

beforeAll(async () => {
  app = (await import('../src/app.js')).default;
  AdminAccount = (await import('../src/models/AdminAccount.js')).default;
  AdminAuditLog = (await import('../src/models/AdminAuditLog.js')).default;
  ({ createSpareServant } = await import('../src/services/spareServant.service.js'));
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_spare_servant' });
});
beforeEach(async () => {
  mail.messages.length = 0;
  await Promise.all([AdminAccount.deleteMany({}), AdminAuditLog.deleteMany({})]);
  await AdminAccount.create([
    { firebaseUid: 'servant', email: 'servant@test.dev', role: 'servant', createdBy: 's' },
    {
      firebaseUid: 'ansar',
      email: 'ansar@test.dev',
      role: 'ansar',
      ansarDomain: 'general',
      createdBy: 's',
    },
  ]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

test('makes a quiet Servant with a password for paper, stored nowhere', async () => {
  const auth = firebase();
  const { password } = await createSpareServant(auth, EMAIL);
  expect(password).toMatch(/^([A-HJKMNP-Z2-9]{4}-){5}[A-HJKMNP-Z2-9]{4}$/);
  expect(auth.createUser.mock.calls[0][0]).toMatchObject({ email: EMAIL, password });
  const row = await AdminAccount.findOne({ email: EMAIL }).lean();
  expect(row).toMatchObject({
    role: 'servant',
    active: true,
    spare: true,
    emailChoices: { digest: false, newDonation: false, opsAlerts: false },
  });
  const log = await AdminAuditLog.find().lean();
  expect(log.map((e) => e.action)).toEqual(['account.spareCreated']);
  expect(JSON.stringify([row, log])).not.toContain(password);
});

test('refuses a second one, an admin, and an address with a login of its own', async () => {
  await expect(createSpareServant(firebase(), 'ansar@test.dev')).rejects.toThrow(/admin already/);
  const taken = firebase({ uid: 'u', emailVerified: true });
  await expect(createSpareServant(taken, EMAIL)).rejects.toThrow(/login already/);
  await createSpareServant(firebase(), EMAIL);
  await expect(createSpareServant(firebase(), 'other@test.dev')).rejects.toThrow(/deactivate/i);
  expect(await AdminAccount.countDocuments()).toBe(3);
});

test('using it tells every active admin, once a session', async () => {
  await createSpareServant(firebase(), EMAIL);
  const now = Math.floor(Date.now() / 1000) + 5;
  expect((await open('spare', now)).status).toBe(200);
  expect(mail.messages.map((x) => x.to).sort()).toEqual([
    'ansar@test.dev',
    'servant@test.dev',
    EMAIL,
  ]);
  expect(mail.messages[0].subject).toBe('The spare Servant account was just used');
  // The password again for a protected action, in the same session.
  await open('spare', now + 20);
  expect(mail.messages).toHaveLength(3);
  // The next day it is told again.
  await AdminAccount.updateOne(
    { firebaseUid: 'spare' },
    { $set: { recentSignIns: [new Date((now - 24 * 3600) * 1000)] } }
  );
  await open('spare', now + 40);
  expect(mail.messages).toHaveLength(6);
});

test('it hears nothing about the ordinary sign-ins of others', async () => {
  await createSpareServant(firebase(), EMAIL);
  await open('ansar', Math.floor(Date.now() / 1000));
  expect(mail.messages.map((x) => x.to).sort()).toEqual(['ansar@test.dev', 'servant@test.dev']);
});

test('nor does it get the moon reminder before Ramadan, which nobody can turn off', async () => {
  const { runMoonReminder } = await import('../src/services/moonReminder.service.js');
  await createSpareServant(firebase(), EMAIL);
  await runMoonReminder('evening', new Date('2027-02-08T13:10:00Z'));
  expect(mail.messages.map((x) => x.to).sort()).toEqual(['ansar@test.dev', 'servant@test.dev']);
});
