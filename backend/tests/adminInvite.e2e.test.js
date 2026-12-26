import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// Admin audit 2026-12-24, N15: an Ansar is invited by a link instead of a
// password the Servant made up, and any admin's name can be changed.

const mail = stubMail();
let app, AdminAccount, AdminAuditLog, AdminInvite, acceptInvite, openInvite, mongo;

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const as = (req, uid = 'servant') =>
  req.set('X-Admin-Token', fakeJwt({ uid, auth_time: Math.floor(Date.now() / 1000) }));
const invite = (over = {}) =>
  as(request(app).post('/api/admin/accounts/invites')).send({
    email: 'New@Invite.dev',
    displayName: 'Aminah',
    ansarDomain: 'general',
    ...over,
  });
const list = async () => (await as(request(app).get('/api/admin/accounts/invites'))).body.invites;
const lastToken = () => mail.messages.at(-1).text.match(/\/admin\/invite#([\w-]{43})/)[1];
const notFound = () => Object.assign(new Error('none'), { code: 'auth/user-not-found' });
const fakeAuth = (existing, over = {}) => ({
  getUserByEmail: jest.fn(async () => {
    if (!existing) throw notFound();
    return existing;
  }),
  createUser: jest.fn(async () => ({ uid: 'made-uid' })),
  updateUser: jest.fn(async () => ({})),
  revokeRefreshTokens: jest.fn(async () => {}),
  ...over,
});
const NEW = { displayName: 'Aminah B', password: 'test-only-value' };

beforeAll(async () => {
  app = (await import('../src/app.js')).default;
  ({ acceptInvite, openInvite } = await import('../src/services/adminInvite.service.js'));
  AdminAccount = (await import('../src/models/AdminAccount.js')).default;
  AdminAuditLog = (await import('../src/models/AdminAuditLog.js')).default;
  AdminInvite = (await import('../src/models/AdminInvite.js')).default;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_invite' });
  await AdminAccount.init();
});

beforeEach(async () => {
  await Promise.all([AdminAccount, AdminAuditLog, AdminInvite].map((m) => m.deleteMany({})));
  await AdminAccount.create({
    firebaseUid: 'servant',
    email: 'servant@invite.dev',
    role: 'servant',
    createdBy: 's',
  });
  // Not about the "new sign-in" email.
  await as(request(app).get('/api/admin/auth/session'));
  mail.messages.length = 0;
  mail.sent.length = 0;
  mail.fails = () => false;
});
afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('inviting', () => {
  test('emails the link, which is stored and shown nowhere', async () => {
    const res = await invite();
    expect(res.status).toBe(201);
    expect(res.body.link).toBeNull();
    expect(mail.sent).toEqual(['new@invite.dev']);
    expect(mail.messages[0].text).toContain('https://admin.bustandeen.com/admin/invite#');
    const token = lastToken();
    const stored = JSON.stringify([
      await AdminInvite.find().lean(),
      await AdminAuditLog.find().lean(),
      await list(),
      res.body,
    ]);
    expect(stored).not.toContain(token);
    expect(stored).not.toMatch(/"link":"http/);
    const [row] = await list();
    expect(row).toMatchObject({ email: 'new@invite.dev', ansarDomain: 'general', expired: false });
    expect(row).not.toHaveProperty('tokenHash');
    expect(new Date(row.expiresAt) - new Date(row.createdAt)).toBe(48 * 3_600_000);
  });

  test('gives the Servant the link when the email did not go out', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mail.fails = () => true;
    const { body } = await invite();
    const token = body.link.split('#')[1];
    expect(await openInvite(token, null)).toMatchObject({ email: 'new@invite.dev' });
  });

  test('inviting again ends the older link', async () => {
    await invite();
    const first = lastToken();
    await invite({ ansarDomain: 'sadaqah' });
    expect(await list()).toHaveLength(1);
    await expect(openInvite(first, null)).rejects.toMatchObject({ status: 410 });
    expect(await openInvite(lastToken(), null)).toMatchObject({ ansarDomain: 'sadaqah' });
  });

  test('not someone who is an admin already', async () => {
    expect((await invite({ email: 'servant@invite.dev' })).status).toBe(409);
    expect((await invite({ email: { $ne: null } })).status).toBe(400);
    expect(mail.sent).toEqual([]);
  });

  test('a cancelled one no longer opens', async () => {
    const { id } = (await invite()).body.invite;
    const token = lastToken();
    const cancel = () => as(request(app).delete(`/api/admin/accounts/invites/${id}`));
    expect((await cancel()).status).toBe(200);
    expect((await cancel()).status).toBe(404);
    const open = await request(app).post('/api/admin/auth/invite/open').send({ token });
    expect(open.status).toBe(410);
    expect(await list()).toEqual([]);
  });
});

describe('accepting', () => {
  test('the page learns who it is for, without a sign-in', async () => {
    await invite();
    const open = (token) => request(app).post('/api/admin/auth/invite/open').send({ token });
    const res = await open(lastToken());
    expect(res.body.invite).toEqual({
      email: 'new@invite.dev',
      displayName: 'Aminah',
      ansarDomain: 'general',
      hasLogin: false,
    });
    expect((await open('x'.repeat(43))).status).toBe(410);
    expect((await open({ $ne: null })).status).toBe(400);
  });

  test('makes one Ansar, also when it is pressed twice', async () => {
    await invite({ ansarDomain: 'sadaqah' });
    const token = lastToken();
    const auth = fakeAuth(null);
    const both = await Promise.allSettled([
      acceptInvite(token, NEW, auth),
      acceptInvite(token, NEW, auth),
    ]);
    expect(both.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(auth.createUser).toHaveBeenCalledTimes(1);
    expect(await AdminAccount.findOne({ email: 'new@invite.dev' }).lean()).toMatchObject({
      firebaseUid: 'made-uid',
      role: 'ansar',
      ansarDomain: 'sadaqah',
      displayName: 'Aminah B',
      active: true,
      createdBy: 'servant@invite.dev',
    });
    expect(await list()).toEqual([]);
  });

  test('a verified Bustandeen account keeps its own password', async () => {
    await invite();
    const auth = fakeAuth({ uid: 'theirs', emailVerified: true });
    expect(await openInvite(lastToken(), auth)).toMatchObject({ hasLogin: true });
    const { link } = await acceptInvite(lastToken(), { displayName: 'A' }, auth);
    expect(link).toBe('linked');
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  test('an expired one does not work, and can be sent again', async () => {
    await invite();
    const token = lastToken();
    await AdminInvite.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1) } });
    await expect(acceptInvite(token, NEW, fakeAuth(null))).rejects.toMatchObject({ status: 410 });
    expect((await list())[0].expired).toBe(true);
  });

  test('when Firebase fails, the same link works at the next try', async () => {
    await invite();
    const token = lastToken();
    const broken = fakeAuth(null, { createUser: async () => Promise.reject(new Error('down')) });
    await expect(acceptInvite(token, NEW, broken)).rejects.toThrow('down');
    await expect(acceptInvite(token, { displayName: 'A' }, fakeAuth(null))).rejects.toMatchObject({
      status: 400,
    });
    await acceptInvite(token, NEW, fakeAuth(null));
    expect(await AdminAccount.countDocuments({ role: 'ansar' })).toBe(1);
  });

  test('the route needs a name and a long enough password', async () => {
    await invite();
    const accept = (body) =>
      request(app)
        .post('/api/admin/auth/invite/accept')
        .send({ token: lastToken(), ...NEW, ...body });
    expect((await accept({ displayName: ' ' })).status).toBe(400);
    expect((await accept({ password: 'short' })).status).toBe(400);
    // No Firebase under test: it says so and keeps the invitation.
    expect((await accept({})).status).toBe(503);
    expect(await list()).toHaveLength(1);
  });
});

test("the Servant changes an admin's name", async () => {
  const ansar = await AdminAccount.create({
    firebaseUid: 'ansar',
    email: 'ansar@invite.dev',
    role: 'ansar',
    ansarDomain: 'general',
    createdBy: 's',
  });
  const rename = (id, displayName, uid) =>
    as(request(app).patch(`/api/admin/accounts/${id}/name`), uid).send({ displayName });
  expect((await rename(ansar._id, ' Bilal ')).status).toBe(200);
  expect((await AdminAccount.findById(ansar._id)).displayName).toBe('Bilal');
  expect((await rename(ansar._id, '')).status).toBe(400);
  expect((await rename(new mongoose.Types.ObjectId(), 'X')).status).toBe(404);
  expect((await rename(ansar._id, 'X', 'ansar')).status).toBe(403);
});
