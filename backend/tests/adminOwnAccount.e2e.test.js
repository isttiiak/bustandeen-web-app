import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import { base32Decode, hotp, totpStep } from '../src/utils/totp.js';

// Admin audit 2026-12-24, N6: "My account". Two-step sign-in is off here, as
// it is by default, so a code is asked for because the action wants one.

const now = Math.floor(Date.now() / 1000);
const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const call = (method, path, { uid = 'me', ago = 10, body } = {}) =>
  request(app)
    [method](`/api/admin/auth${path}`)
    .set('X-Admin-Token', fakeJwt({ uid, auth_time: now - ago }))
    .send(body);
const mine = async () => (await call('get', '/account')).body.account;
const stored = () => AdminAccount.findOne({ firebaseUid: 'me' }).lean();

/** Sets up an authenticator; `code(n)` is the code n steps from now. */
const enrol = async () => {
  const { secret } = (await call('post', '/mfa/enroll/start')).body;
  const code = (n) => hotp(base32Decode(secret), totpStep() + n);
  const done = await call('post', '/mfa/enroll/confirm', { body: { code: code(-1) } });
  return { code, backupCodes: done.body.backupCodes };
};

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_own' });
});
beforeEach(async () => {
  await Promise.all([AdminAccount.deleteMany({}), AdminAuditLog.deleteMany({})]);
  const seed = { role: 'ansar', ansarDomain: 'general', createdBy: 's', totpSecretEnc: null };
  await AdminAccount.create([
    { ...seed, firebaseUid: 'me', email: 'me@own.dev', displayName: 'Aminah' },
    { ...seed, firebaseUid: 'other', email: 'other@own.dev' },
  ]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

test('shows only their own details and sign-ins, newest first', async () => {
  await call('get', '/session', { uid: 'other' });
  await call('get', '/session', { ago: 300 });
  const account = await mine();
  expect(account).toMatchObject({ displayName: 'Aminah', mfaEnabled: false, backupCodesLeft: 0 });
  expect(account.signIns.map((s) => Date.parse(s.at) / 1000)).toEqual([now - 10, now - 300]);
  expect(JSON.stringify(account)).not.toMatch(/other@|totp|Hash|firebaseUid/);
  expect((await request(app).get('/api/admin/auth/account')).status).toBe(401);
});

test('changes their own name and nothing else', async () => {
  const res = await call('patch', '/account', {
    body: { displayName: ' Aminah B ', role: 'servant' },
  });
  expect(res.body.displayName).toBe('Aminah B');
  expect(await stored()).toMatchObject({ displayName: 'Aminah B', role: 'ansar' });
  expect((await AdminAccount.findOne({ firebaseUid: 'other' })).displayName).toBeUndefined();
  expect((await call('patch', '/account', { body: { displayName: '' } })).status).toBe(400);
});

test('signs out everywhere, this sign-in too, and nobody else', async () => {
  expect((await call('post', '/sign-out-everywhere')).status).toBe(200);
  for (const ago of [600, 10])
    expect((await call('get', '/session', { ago })).body.error).toBe('admin_session_expired');
  expect((await call('get', '/session', { uid: 'other' })).status).toBe(200);
  // Signed in again after it, by the clock of this moment and not of the file's start.
  const ago = now - Math.ceil(Date.now() / 1000) - 1;
  const later = await call('get', '/session', { ago });
  expect(later.status).toBe(200);
});

describe('new backup codes', () => {
  const renew = (code, ago) => call('post', '/mfa/backup-codes', { body: { code }, ago });

  test('need an authenticator, a recent password and a right code', async () => {
    expect((await renew('123456')).status).toBe(409);
    const { code } = await enrol();
    expect((await renew(code(0), 3600)).body.error).toBe('admin_reauth_required');
    expect((await renew('AAAAA-AAAAA')).body.error).toBe('mfa_code_invalid');
    expect((await stored()).backupCodeHashes).toHaveLength(8);
  });

  test('replace the old ones, and only hashes are kept', async () => {
    const { code, backupCodes: old } = await enrol();
    const res = await renew(code(0));
    expect(res.status).toBe(200);
    expect(res.body.backupCodes).toHaveLength(8);
    expect((await mine()).backupCodesLeft).toBe(8);
    expect(JSON.stringify(await stored())).not.toContain(res.body.backupCodes[0]);
    const verify = (c) => call('post', '/mfa/verify', { body: { code: c } });
    expect((await verify(old[0])).status).toBe(400);
    expect((await verify(res.body.backupCodes[0])).status).toBe(200);
  });
});

test('removes their own authenticator with a code, and can set up a new one', async () => {
  const { code } = await enrol();
  const remove = (c) => call('post', '/mfa/remove', { body: { code: c } });
  expect((await remove('AAAAA-AAAAA')).status).toBe(400);
  expect((await mine()).mfaEnabled).toBe(true);
  expect((await remove(code(0))).status).toBe(200);
  expect(await mine()).toMatchObject({ mfaEnabled: false, backupCodesLeft: 0 });
  await enrol();
  expect((await mine()).mfaEnabled).toBe(true);
  const actions = (await AdminAuditLog.find().lean()).map((e) => e.action);
  expect(actions).toContain('account.mfaRemoved');
});
