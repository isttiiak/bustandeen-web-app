import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import admin from 'firebase-admin';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// Admin audit 2026-12-24, PR 5 (S3 to S8): what the audit log remembers, and
// what it must not. Firebase is replaced, so a token can carry a verified email.
jest.unstable_mockModule('../src/config/firebaseAdmin.js', () => ({
  initFirebaseAdmin: () => {},
  isFirebaseInitialized: () => true,
  verifyFirebaseToken: async (token) => JSON.parse(Buffer.from(token, 'base64url').toString()),
  decodeUnverifiedJwt: () => null,
  getFirebaseProviderData: async () => [],
}));

const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';
const now = Math.floor(Date.now() / 1000);
const mail = stubMail();
const models = {};
let app;
let mongo;

const as = (req, uid, authTime = now, email = `${uid}@records.dev`, verified = true) =>
  req
    .set('User-Agent', CHROME)
    .set(
      'X-Admin-Token',
      Buffer.from(
        JSON.stringify({ uid, email, email_verified: verified, auth_time: authTime })
      ).toString('base64url')
    );
const api = (method, url) => request(app)[method](`/api/admin${url}`);
const entries = (action) => models.AdminAuditLog.find({ action }).lean();

beforeAll(async () => {
  app = (await import('../src/app.js')).default;
  for (const name of [
    'AdminAccount',
    'AdminAuditLog',
    'Donation',
    'GlobalZikrLibraryItem',
    'SadaqahExpense',
    'User',
  ]) {
    models[name] = (await import(`../src/models/${name}.js`)).default;
  }
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_records' });
});

beforeEach(async () => {
  mail.sent.length = 0;
  mail.messages.length = 0;
  mail.fails = () => false;
  await Promise.all(Object.values(models).map((m) => m.deleteMany({})));
  await models.AdminAccount.create([
    { firebaseUid: 'servant', email: 'servant@records.dev', role: 'servant', createdBy: 's' },
    {
      firebaseUid: 'ansar',
      email: 'ansar@records.dev',
      role: 'ansar',
      ansarDomain: 'general',
      createdBy: 's',
    },
  ]);
});
afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('sign-ins (S4)', () => {
  test('one sign-in is one entry, however many requests the panel sends', async () => {
    const open = () => as(api('get', '/auth/session'), 'ansar', now - 60);
    await Promise.all([open(), open(), open(), open()]);
    await open();
    const found = await entries('account.signIn');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      actorEmail: 'ansar@records.dev',
      actorUid: 'ansar',
      actorRole: 'ansar',
      metadata: { browser: 'Chrome', system: 'Windows' },
    });
    expect(found[0].createdAt).toEqual(new Date((now - 60) * 1000));
    expect(found[0].expiresAt - found[0].createdAt).toBe(90 * 24 * 60 * 60 * 1000);
    // Neither the address nor the full browser text is kept. The two random ids
    // are left out: one can contain "142" by chance.
    const kept = { ...found[0], _id: undefined, targetId: undefined };
    expect(JSON.stringify(kept)).not.toMatch(/127\.0\.0\.1|::1|Mozilla|142/);
  });

  test('an older sign-in first used after a newer one is still recorded', async () => {
    await as(api('get', '/auth/session'), 'ansar', now - 60);
    // Straight at the data, never through the page that reports a session.
    await as(api('get', '/feedback'), 'ansar', now - 600);
    expect(await entries('account.signIn')).toHaveLength(2);
  });

  test('a refused session is not a sign-in, and a failed record locks nobody out', async () => {
    const old = await as(api('get', '/auth/session'), 'ansar', now - 13 * 3600);
    expect(old.status).toBe(401);
    expect(await entries('account.signIn')).toHaveLength(0);

    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(models.AdminAccount, 'updateOne').mockRejectedValue(new Error('down'));
    expect((await as(api('get', '/feedback'), 'ansar')).status).toBe(200);
  });

  test('MongoDB removes sign-ins by itself, and only entries with an end', async () => {
    // Mongoose builds the indexes in the background.
    await models.AdminAuditLog.init();
    const indexes = await models.AdminAuditLog.collection.indexes();
    expect(indexes.find((i) => i.key.expiresAt)).toMatchObject({ expireAfterSeconds: 0 });
    await as(api('patch', '/announcements/5f0000000000000000000001/deactivate'), 'ansar');
    await as(api('get', '/users/nobody'), 'servant');
    const kept = await models.AdminAuditLog.find({ action: { $ne: 'account.signIn' } }).lean();
    expect(kept.every((e) => e.expiresAt === undefined)).toBe(true);
  });

  test('the account list says when the panel was last opened', async () => {
    await as(api('get', '/auth/session'), 'ansar');
    const res = await as(api('get', '/accounts'), 'servant');
    const ansar = res.body.accounts.find((a) => a.email === 'ansar@records.dev');
    expect(Date.now() - new Date(ansar.lastActiveAt).getTime()).toBeLessThan(60_000);
    expect(ansar).not.toHaveProperty('recentSignIns');
  });
});

describe('an admin with a new Firebase login (S3)', () => {
  const relinked = (authTime = now, verified = true) =>
    as(api('get', '/auth/session'), 'ansar-new', authTime, 'ansar@records.dev', verified);

  test('is let in, recorded once, and they and the Servant hear about it once', async () => {
    const all = await Promise.all([relinked(), relinked(), relinked()]);
    expect(all.map((r) => r.status)).toEqual([200, 200, 200]);
    const found = await entries('account.relinked');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ actorUid: 'ansar-new', metadata: { system: 'Windows' } });
    const told = mail.messages.filter((x) => /connected to a new login/.test(x.subject));
    expect(told.map((x) => x.to).sort()).toEqual(['ansar@records.dev', 'servant@records.dev']);
  });

  test('ends every older sign-in, also of the new login', async () => {
    await relinked(now - 100);
    expect((await as(api('get', '/auth/session'), 'ansar', now, 'x@records.dev')).status).toBe(401);
    expect((await relinked(now - 200)).body.error).toBe('admin_session_expired');
    expect((await relinked(now - 100)).status).toBe(200);
  });

  test('needs a verified email', async () => {
    expect((await relinked(now, false)).status).toBe(401);
    expect(await entries('account.relinked')).toHaveLength(0);
  });

  test('works when the email to the Servant fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mail.fails = () => true;
    expect((await relinked()).status).toBe(200);
    expect(await entries('account.relinked')).toHaveLength(1);
  });
});

test('opening a person is recorded once per admin, person and day (S6)', async () => {
  await models.User.create([
    { uid: 'p1', email: 'p1@t.dev' },
    { uid: 'p2', email: 'p2@t.dev' },
  ]);
  const open = (uid) => as(api('get', `/users/${uid}`), 'servant');
  await open('p1');
  await open('p1');
  await open('p2');
  expect((await open('nobody')).status).toBe(404);
  const found = await entries('user.view');
  expect(found.map((e) => e.targetId).sort()).toEqual(['p1', 'p2']);
  expect(found[0]).toMatchObject({ actorUid: 'servant', actorRole: 'servant', targetType: 'User' });

  await models.AdminAuditLog.updateMany(
    { action: 'user.view' },
    { $set: { createdAt: new Date(Date.now() - 25 * 3600 * 1000) } }
  );
  await open('p1');
  expect(await entries('user.view')).toHaveLength(3);
});

describe('deletes leave a record (S5)', () => {
  test('an expense: amount, date and description', async () => {
    const expense = await models.SadaqahExpense.create({
      date: new Date('2026-11-05T00:00:00Z'),
      amount: 900,
      description: 'Hosting',
      addedBy: 's',
    });
    await as(api('delete', `/sadaqah/expenses/${expense._id}`), 'servant');
    expect((await entries('expense.delete'))[0].metadata).toEqual({
      amount: 900,
      date: '2026-11-05',
      description: 'Hosting',
    });
  });

  test('a person: the join date and reason, never the email', async () => {
    await models.User.create({ uid: 'gone', email: 'gone@t.dev', displayName: 'Gone Person' });
    // Older rows can miss the date: the delete must still be recorded.
    await models.User.collection.insertOne({ uid: 'old', email: 'old@t.dev', zikrTypes: [] });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(admin, 'auth').mockReturnValue({ deleteUser: async () => {} });
    await as(api('delete', '/users/gone'), 'servant').send({ reason: 'Asked us to' });
    await as(api('delete', '/users/old'), 'servant');
    const [gone, old] = await entries('user.delete');
    expect(gone.metadata).toEqual({
      joined: new Date().toISOString().slice(0, 10),
      reason: 'Asked us to',
    });
    expect(old.targetId).toBe('old');
    expect(JSON.stringify(await models.AdminAuditLog.find().lean())).not.toMatch(/@t\.dev|Gone P/);
  });
});

test("no donor's or recipient's address is stored (S7)", async () => {
  const text = { subject: 'Salam', body: 'JazakAllahu khayran' };
  const email = 'donor@gifts.dev';
  await as(api('post', '/sadaqah/donor-email-send'), 'servant').send({ email, ...text });
  const { insertedId } = await models.Donation.collection.insertOne({
    email,
    status: 'verified',
    amount: 100,
    transactionId: 'T1',
    transactionDate: new Date(),
  });
  await as(api('post', '/sadaqah/donor-email-send'), 'servant').send({ email, ...text });
  await as(api('post', '/compose-email/send'), 'servant').send({ to: email, ...text });
  // Besides the Servant's own 'new sign-in' email.
  expect(mail.sent.filter((address) => address !== 'servant@records.dev')).toHaveLength(3);
  expect((await entries('donor.email')).map((e) => e.targetId)).toEqual([
    'd***@gifts.dev',
    String(insertedId),
  ]);
  expect((await entries('email.compose.send'))[0].targetId).toBe('d***@gifts.dev');
});

test('every entry says who did it, by uid too (S8)', async () => {
  await models.User.create({ uid: 'p1', email: 'p1@t.dev' });
  await as(api('post', '/users/p1/disable'), 'servant').send({ reason: 'spam' });
  await as(api('post', '/users/p1/enable'), 'servant');
  await as(api('post', '/announcements'), 'ansar').send({ title: 'Hello', body: 'World' });
  const all = await models.AdminAuditLog.find().lean();
  expect(all.map((e) => e.action).sort()).toEqual([
    'account.signIn',
    'account.signIn',
    'announcement.create',
    'user.disable',
    'user.enable',
  ]);
  for (const e of all) expect(e.actorUid).toBe(e.actorRole);
});
