import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// Admin audit 2026-12-24, N9: the server sends an update email by itself, and
// the team can pause, resume or cancel it. Nobody may get the same email twice.

const mail = stubMail();
const SECRET = 'x'.repeat(24);
/** To people: the admin also gets one about a new sign-in. */
const sent = () => mail.sent.filter((to) => !['s@test.dev', 'a@test.dev'].includes(to));
let app, mongo, service, User, Campaign, AdminAuditLog;

const token = (uid = 's') => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const claims = { uid, auth_time: Math.floor(Date.now() / 1000) };
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(claims)}.`;
};
const call = (method, path, body) =>
  request(app)[method](`/api/admin/update-emails${path}`).set('X-Admin-Token', token()).send(body);
const one = async (id) => (await call('get', `/${id}`)).body.summary;
const until = async (check) => {
  for (let i = 0; i < 300; i++) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('It never happened');
};
const settled = (id) =>
  until(async () => {
    const c = await one(id);
    return c.state !== 'sending' && !c.working;
  });
const create = async (extra = {}) => {
  const res = await call('post', '', {
    subject: 'Update',
    body: 'Assalamu alaikum.',
    audience: 'brother',
    notSetMode: 'skip',
    ...extra,
  });
  expect(res.status).toBe(200);
  return res.body.campaign._id;
};
/** A campaign as it is stored, without anything being sent. */
const stored = async (extra = {}) => {
  const people = await User.find().sort({ uid: 1 }).lean();
  const doc = await Campaign.create({
    subject: 'Stored',
    body: 'Hello',
    audience: 'all',
    createdBy: 's@test.dev',
    recipients: people.map((u) => ({ uid: u.uid, email: u.email, group: 'male' })),
    ...extra,
  });
  return String(doc._id);
};
/** Holds every email until it is called. */
const holdMail = () => {
  let open;
  const gate = new Promise((resolve) => (open = resolve));
  const real = User.find.bind(User);
  // The last look at the accounts comes right before their emails.
  jest.spyOn(User, 'find').mockImplementation((filter, ...rest) => {
    const query = real(filter, ...rest);
    if (!filter?.uid) return query;
    const lean = query.lean.bind(query);
    query.lean = async () => (await gate, lean());
    return query;
  });
  return open;
};

beforeAll(async () => {
  process.env.CRON_SECRET = SECRET;
  app = (await import('../src/app.js')).default;
  service = await import('../src/services/updateEmail.service.js');
  User = (await import('../src/models/User.js')).default;
  Campaign = (await import('../src/models/UpdateEmailCampaign.js')).default;
  AdminAuditLog = (await import('../src/models/AdminAuditLog.js')).default;
  const AdminAccount = (await import('../src/models/AdminAccount.js')).default;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_update_sending' });
  await AdminAccount.create({
    firebaseUid: 's',
    email: 's@test.dev',
    role: 'servant',
    createdBy: 'seed',
  });
  await AdminAccount.create({
    firebaseUid: 'a',
    email: 'a@test.dev',
    role: 'ansar',
    ansarDomain: 'general',
    createdBy: 'seed',
  });
  await User.create(
    Array.from({ length: 45 }, (_, i) => ({
      uid: `u${String(i).padStart(2, '0')}`,
      email: `u${String(i).padStart(2, '0')}@test.dev`,
      displayName: `Person ${i}`,
      gender: 'male',
    }))
  );
});
beforeEach(async () => {
  mail.sent.length = 0;
  mail.fails = () => false;
  await Campaign.deleteMany({});
  await AdminAuditLog.deleteMany({});
});
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  delete process.env.CRON_SECRET;
  await mongoose.disconnect();
  await mongo.stop();
});

test('one request sends to everyone, once, after its answer', async () => {
  const id = await create();
  await settled(id);
  expect(await one(id)).toMatchObject({ state: 'done', sent: 45, pending: 0, working: false });
  expect(new Set(sent()).size).toBe(45);
  expect(sent()).toHaveLength(45);
});

test('several calls at once still send each email once', async () => {
  const id = await stored({ state: 'sending' });
  await Promise.all(Array.from({ length: 6 }, () => call('post', `/${id}/continue`)));
  await settled(id);
  expect(sent()).toHaveLength(45);
  expect(new Set(sent()).size).toBe(45);
});

test('paused, nothing more goes out; resumed, only the rest does', async () => {
  const release = holdMail();
  const id = await create();
  await until(async () => (await one(id)).working);
  const paused = await call('post', `/${id}/pause`);
  expect(paused.body.campaign).toMatchObject({ state: 'paused', pending: 45 });
  release();
  await settled(id);
  jest.restoreAllMocks();
  expect(sent()).toHaveLength(0);
  // Neither the open page nor the daily job starts it again.
  await call('post', `/${id}/continue`);
  expect(await service.sendWaitingCampaigns()).toEqual({ continued: 0, left: 0 });
  expect(sent()).toHaveLength(0);
  expect((await call('post', `/${id}/pause`)).status).toBe(409);

  expect((await call('post', `/${id}/resume`)).body.campaign.state).toBe('sending');
  await settled(id);
  expect(sent()).toHaveLength(45);
  const actions = (await AdminAuditLog.find({ action: /^email/ }).sort({ _id: 1 })).map(
    (a) => a.action
  );
  expect(actions).toEqual(['email.update.send', 'email.update.pause', 'email.update.resume']);
});

test('cancelled is for good', async () => {
  const id = await stored({ state: 'paused' });
  const res = await call('post', `/${id}/cancel`);
  expect(res.body.campaign).toMatchObject({ state: 'cancelled', pending: 45 });
  for (const step of ['resume', 'pause', 'cancel', 'retry-failed'])
    expect([step, (await call('post', `/${id}/${step}`)).status]).toEqual([step, 409]);
  await call('post', `/${id}/continue`);
  expect(await one(id)).toMatchObject({ state: 'cancelled', sent: 0 });
  expect(sent()).toHaveLength(0);
});

test('a mailbox that refuses pauses it, and the rest is kept', async () => {
  mail.fails = () => true;
  const id = await create();
  await settled(id);
  expect(await one(id)).toMatchObject({
    state: 'paused',
    pausedReason: '8 emails in a row were refused.',
    failed: 8,
    pending: 37,
  });
  mail.fails = () => false;
  expect((await call('post', `/${id}/retry-failed`)).body.campaign).toMatchObject({
    state: 'sending',
    pausedReason: null,
    pending: 45,
  });
  await settled(id);
  expect(await one(id)).toMatchObject({ state: 'done', sent: 45, failed: 0 });
});

test('a few wrong addresses do not stop it', async () => {
  mail.fails = (to) => /u.[05]@/.test(to);
  const id = await create();
  await settled(id);
  expect(await one(id)).toMatchObject({ state: 'done', sent: 36, failed: 9 });
});

test('a run out of time leaves the rest for the next one', async () => {
  const id = await stored({ state: 'sending' });
  await service.sendCampaign(id, 0);
  expect(await one(id)).toMatchObject({ state: 'sending', pending: 45, working: false });
  expect(sent()).toHaveLength(0);

  const cron = (secret) =>
    request(app).get('/api/cron/update-emails').set('Authorization', `Bearer ${secret}`);
  expect((await cron('wrong')).status).toBe(401);
  const res = await cron(SECRET);
  expect(res.body.detail).toBe('1 update emails continued, 0 not finished yet');
  expect(await one(id)).toMatchObject({ state: 'done', sent: 45 });
});

test('a send from before the server did it is never started by itself', async () => {
  const id = await stored();
  await Campaign.collection.updateOne(
    { _id: new mongoose.Types.ObjectId(id) },
    { $unset: { state: '', pausedReason: '' } }
  );
  await call('post', `/${id}/continue`);
  await service.sendWaitingCampaigns();
  expect(await one(id)).toMatchObject({ state: 'paused', pending: 45 });
  expect(sent()).toHaveLength(0);
  await call('post', `/${id}/resume`);
  await settled(id);
  expect(sent()).toHaveLength(45);
});

test('while one request sends, no other can; a dead one stops blocking', async () => {
  const id = await stored({ state: 'sending', sendingUntil: new Date(Date.now() + 60_000) });
  await service.sendCampaign(id);
  expect(sent()).toHaveLength(0);
  expect((await call('post', `/${id}/retry-failed`)).status).toBe(409);
  await Campaign.updateOne({ _id: id }, { sendingUntil: new Date(Date.now() - 1000) });
  await service.sendCampaign(id);
  expect(sent()).toHaveLength(45);
  expect((await Campaign.findById(id)).sendingUntil).toBeNull();
});

test('someone who turns the emails off meanwhile is skipped', async () => {
  const id = await stored({ state: 'sending' });
  await User.updateOne({ uid: 'u44' }, { emailOptOutAt: new Date() });
  await service.sendCampaign(id);
  await User.updateOne({ uid: 'u44' }, { emailOptOutAt: null });
  expect(await one(id)).toMatchObject({ state: 'done', sent: 44, skipped: 1 });
  expect(sent()).not.toContain('u44@test.dev');
});

test('what an Ansar writes waits until the Servant sends it (D2)', async () => {
  const asAnsar = (path, body) =>
    request(app)
      .post(`/api/admin/update-emails${path}`)
      .set('X-Admin-Token', token('a'))
      .send(body);
  const text = { subject: 'Prepared', body: 'Salam', audience: 'brother', notSetMode: 'skip' };
  const { body } = await asAnsar('', text);
  expect(body.campaign).toMatchObject({ state: 'prepared', pending: 45, createdBy: 'a@test.dev' });
  const id = body.campaign._id;
  // A typed address is no way around it.
  const typed = await asAnsar('', { subject: 'x', body: 'y', customEmails: ['x@else.dev'] });
  expect(typed.body.campaign.state).toBe('prepared');

  for (const step of ['send', 'resume', 'retry-failed'])
    expect([step, (await asAnsar(`/${id}/${step}`)).status]).toEqual([step, 403]);
  await asAnsar(`/${id}/continue`);
  await service.sendWaitingCampaigns();
  expect((await call('post', `/${id}/resume`)).status).toBe(409);
  expect(await one(id)).toMatchObject({ state: 'prepared', sent: 0 });
  expect(sent()).toHaveLength(0);

  expect((await call('post', `/${id}/send`)).body.campaign.state).toBe('sending');
  await settled(id);
  expect(await one(id)).toMatchObject({ state: 'done', sent: 45 });
  expect((await call('post', `/${id}/send`)).status).toBe(409);
  expect(sent()).toHaveLength(45);
  // Not sent: the Ansar can take back what they prepared.
  expect((await asAnsar(`/${typed.body.campaign._id}/cancel`)).body.campaign.state).toBe(
    'cancelled'
  );
  const actions = (await AdminAuditLog.find({ action: /^email/ }).sort({ _id: 1 })).map((a) => [
    a.actorEmail,
    a.action,
  ]);
  expect(actions).toEqual([
    ['a@test.dev', 'email.update.prepare'],
    ['a@test.dev', 'email.update.prepare'],
    ['s@test.dev', 'email.update.send'],
    ['a@test.dev', 'email.update.cancel'],
  ]);
});
