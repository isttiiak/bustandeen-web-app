import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import UpdateEmailCampaign, { UPDATE_EMAIL_MAX } from '../src/models/UpdateEmailCampaign.js';
import User from '../src/models/User.js';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// Admin audit 2026-12-24, PR 2: an email is "sent" only when it went out (B7),
// a campaign that broke off can be finished a campaign that broke off can be finished without emailing the people it
// had recorded (B5), and a message that is too long is refused with a reason (B14).

const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = `${part({ alg: 'none', typ: 'JWT' })}.${part({ uid: 'truth-servant' })}.`;
const post = (url, body = {}) =>
  request(app).post(`/api/admin${url}`).set('X-Admin-Token', token).send(body);

const mail = stubMail();
let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_email_truth' });
  await AdminAccount.create({
    firebaseUid: 'truth-servant',
    email: 'servant@truth.dev',
    role: 'servant',
    createdBy: 'seed',
  });
});

beforeEach(async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mail.sent.length = 0;
  mail.fails = () => false;
  await Promise.all([User.deleteMany({}), AdminAuditLog.deleteMany({})]);
  // Straight to the collection: no createdAt, so the welcome backfill counts them.
  await User.collection.insertMany(
    ['u1', 'u2'].map((uid) => ({ uid, email: `${uid}@t.dev`, zikrTypes: [] }))
  );
});
afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('emails to one person (B7)', () => {
  const text = { subject: 'Salam', body: 'Hello' };

  test.each(['welcome-send', 'reengagement-send', 'custom-email'])(
    '%s: a failed send is an error, and nothing is stamped or logged',
    async (path) => {
      mail.fails = () => true;
      const res = await post(`/users/u1/${path}`, text);
      expect(res.status).toBe(502);
      expect(res.body.error).toMatch(/not sent/);
      const user = await User.findOne({ uid: 'u1' }).lean();
      expect(user.welcomeEmailSentAt ?? null).toBeNull();
      expect(user.reengagementEmailCount ?? 0).toBe(0);
      expect(await AdminAuditLog.countDocuments()).toBe(0);

      mail.fails = () => false;
      expect((await post(`/users/u1/${path}`, text)).status).toBe(200);
      expect(mail.sent).toEqual(['u1@t.dev']);
      expect(await AdminAuditLog.countDocuments()).toBe(1);
    }
  );

  test('the welcome backfill counts and stamps only what went out', async () => {
    mail.fails = (to) => to === 'u1@t.dev';
    const res = await post('/users/welcome-backfill');
    expect(res.body).toMatchObject({ sent: 1, failed: 1, remaining: 1 });
    expect((await User.findOne({ uid: 'u1' }).lean()).welcomeEmailSentAt).toBeUndefined();
    expect((await User.findOne({ uid: 'u2' }).lean()).welcomeEmailSentAt).toBeTruthy();
  });
});

describe('update emails', () => {
  const emails = Array.from({ length: 10 }, (_, i) => `r${i}@t.dev`);
  const update = (body) =>
    post('/update-emails', { subject: 'Update', body, customEmails: emails });

  /** The server sends after its answer. */
  const until = async (check) => {
    for (let i = 0; i < 300; i++) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error('It never happened');
  };
  const finished = (id) =>
    until(async () => {
      const c = await UpdateEmailCampaign.findById(id).lean();
      return c.state === 'done' && !c.sendingUntil;
    });

  test('a send that breaks off resumes after the last group it recorded (B5)', async () => {
    // The database goes away while the second group of four is being saved.
    const save = UpdateEmailCampaign.prototype.save;
    let saves = 0;
    jest.spyOn(UpdateEmailCampaign.prototype, 'save').mockImplementation(function (...args) {
      saves += 1;
      if (saves > 1) return Promise.reject(new Error('connection closed'));
      return save.apply(this, args);
    });
    expect((await update('Assalamu alaikum')).status).toBe(200);
    // The first group, the second, and giving the lease back.
    await until(() => saves === 3);
    jest.restoreAllMocks();
    expect(await AdminAuditLog.countDocuments({ action: 'email.update.send' })).toBe(1);

    const stored = await UpdateEmailCampaign.findOne().sort({ createdAt: -1 });
    const status = (s) => stored.recipients.filter((r) => r.status === s).map((r) => r.email);
    expect(status('sent')).toEqual(emails.slice(0, 4));
    // Only the group in progress went out unrecorded, not the whole chunk.
    expect(mail.sent).toHaveLength(8);

    // The dead request's lease runs out, then the open page or the daily job goes on.
    await UpdateEmailCampaign.updateOne({ _id: stored._id }, { $set: { sendingUntil: null } });
    mail.sent.length = 0;
    await post(`/update-emails/${stored._id}/continue`);
    await finished(stored._id);
    const after = await UpdateEmailCampaign.findById(stored._id);
    expect(after.recipients.every((r) => r.status === 'sent')).toBe(true);
    expect([...mail.sent].sort()).toEqual(emails.slice(4));
  });

  test('the length limit counts the closing lines (B14)', async () => {
    const audience = await request(app)
      .get('/api/admin/update-emails/audience')
      .set('X-Admin-Token', token);
    expect(audience.body.maxLength).toBe(UPDATE_EMAIL_MAX);
    const room = UPDATE_EMAIL_MAX - audience.body.trailer.length - 2;

    const over = await update('x'.repeat(room + 1));
    expect(over.status).toBe(400);
    expect(over.body.error).toMatch(/1 characters too long/);
    expect(mail.sent).toEqual([]);
    const fits = await update('x'.repeat(room));
    expect(fits.status).toBe(200);
    await finished(fits.body.campaign._id);
  });
});
