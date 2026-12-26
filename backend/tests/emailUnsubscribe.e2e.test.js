import request from 'supertest';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { randomBytes } from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import User from '../src/models/User.js';
import UpdateEmailCampaign from '../src/models/UpdateEmailCampaign.js';
import { withUnsubscribe } from '../src/services/emailUpdates.service.js';
import { countMissingWelcomeEmail } from '../src/services/adminUsers.service.js';
import { readUnsubscribeToken, unsubscribeToken } from '../src/utils/unsubscribeToken.js';
import { stubMail } from './support/stubMail.js';

// Admin audit 2026-12-24, S9: update and re-engagement emails can be turned
// off, and are then never sent. Service emails are not affected.

const jwt = (payload) =>
  `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.`;

const realTransport = nodemailer.createTransport;
const mail = stubMail();
const servant = jwt({ uid: 's-uid', email: 'servant@unsub.dev' });
const asServant = (r) => r.set('X-Admin-Token', servant);
const asUser = (r, uid) => r.set('Authorization', `Bearer ${jwt({ uid, email: `${uid}@t.dev` })}`);
const optedOut = async (uid) => (await User.findOne({ uid }).lean()).emailOptOutAt;

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_unsub' });
  await AdminAccount.create({
    firebaseUid: 's-uid',
    email: 'servant@unsub.dev',
    role: 'servant',
    createdBy: 'seed',
  });
});

beforeEach(async () => {
  mail.sent.length = 0;
  mail.messages.length = 0;
  await Promise.all([User.deleteMany({}), UpdateEmailCampaign.deleteMany({})]);
  await User.create([
    { uid: 'b1', email: 'b1@t.dev', gender: 'male' },
    { uid: 'b2', email: 'b2@t.dev', gender: 'male' },
    { uid: 'off', email: 'Off@t.dev', gender: 'male', emailOptOutAt: new Date('2026-12-01') },
  ]);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  await mongo?.stop();
});

const start = (body) =>
  asServant(request(app).post('/api/admin/update-emails')).send({
    subject: 'Update',
    body: 'Assalamu alaikum.',
    ...body,
  });
/** The server sends after its answer: the campaign once it has finished. */
const finished = async (id) => {
  for (let i = 0; i < 200; i++) {
    const res = await asServant(request(app).get(`/api/admin/update-emails/${id}`));
    if (res.body.summary.state !== 'sending' && !res.body.summary.working) return res.body.summary;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('Still sending');
};
const send = async (input) => {
  const { status, body } = await start(input);
  return { status, body: { campaign: body.campaign && (await finished(body.campaign._id)) } };
};

describe('the signed link', () => {
  test('names its account, and nothing that was changed is accepted', () => {
    const token = unsubscribeToken('b1');
    expect(readUnsubscribeToken(token)).toBe('b1');
    const [, mac] = token.split('.');
    const forged = `${Buffer.from('b2').toString('base64url')}.${mac}`;
    for (const bad of [forged, `${token}x`, `${token}.x`, token.split('.')[0], '', '.', 'a.b'])
      expect(readUnsubscribeToken(bad)).toBeNull();
  });

  test('still works after the encryption key was changed, while the old key is listed', () => {
    const token = unsubscribeToken('b1');
    const old = process.env.FIELD_ENCRYPTION_KEY;
    try {
      process.env.FIELD_ENCRYPTION_KEY = randomBytes(32).toString('base64');
      expect(readUnsubscribeToken(token)).toBeNull();
      process.env.FIELD_ENCRYPTION_KEY_PREVIOUS = old;
      expect(readUnsubscribeToken(token)).toBe('b1');
    } finally {
      process.env.FIELD_ENCRYPTION_KEY = old;
      delete process.env.FIELD_ENCRYPTION_KEY_PREVIOUS;
    }
  });

  test('a mail app unsubscribes with one POST; opening the address does nothing', async () => {
    const url = `/api/email/unsubscribe?token=${unsubscribeToken('b1')}`;
    expect((await request(app).get(url)).status).toBe(404);
    expect(await optedOut('b1')).toBeNull();

    const oneClick = () => request(app).post(url).type('form').send('List-Unsubscribe=One-Click');
    expect((await oneClick()).status).toBe(200);
    const first = await optedOut('b1');
    expect(first).toBeInstanceOf(Date);
    expect((await oneClick()).status).toBe(200);
    expect(await optedOut('b1')).toEqual(first);
    expect(await optedOut('b2')).toBeNull();
  });

  test('the page turns the emails off and on again, with a valid link only', async () => {
    const post = (body) => request(app).post('/api/email/updates').send(body);
    const token = unsubscribeToken('b1');
    expect((await post({ token, on: false })).body).toEqual({ ok: true, on: false });
    expect(await optedOut('b1')).toBeInstanceOf(Date);
    expect((await post({ token, on: true })).body).toEqual({ ok: true, on: true });
    expect(await optedOut('b1')).toBeNull();

    const bad = await post({ token: 'b1.nope', on: false });
    expect([bad.status, bad.body.error]).toEqual([400, 'link_invalid']);
    expect((await post({ token })).status).toBe(400);
    // Deleted since: nothing to turn off, and no reason to say so.
    expect((await post({ token: unsubscribeToken('gone'), on: false })).status).toBe(200);
  });
});

test('the switch in Settings turns them off and on', async () => {
  const me = () => asUser(request(app).get('/api/user/me'), 'b1');
  const set = (emailUpdates) =>
    asUser(request(app).patch('/api/user/me'), 'b1').send({ emailUpdates });
  expect((await me()).body.user.emailUpdates).toBe(true);
  expect((await set(false)).body.user.emailUpdates).toBe(false);
  expect(await optedOut('b1')).toBeInstanceOf(Date);
  // Another change leaves it alone.
  await asUser(request(app).patch('/api/user/me'), 'b1').send({ city: 'Dhaka' });
  const after = (await me()).body.user;
  expect(after.emailUpdates).toBe(false);
  expect(after).not.toHaveProperty('emailOptOutAt');
  expect((await set(true)).body.user.emailUpdates).toBe(true);
});

describe('update emails', () => {
  test('a group send leaves out who opted out, and says how many', async () => {
    const { body: audience } = await asServant(
      request(app).get('/api/admin/update-emails/audience')
    );
    expect(audience).toMatchObject({ brothers: 2, optedOut: 1 });
    const res = await send({ audience: 'brother', notSetMode: 'skip' });
    expect(res.body.campaign).toMatchObject({ total: 2, sent: 2, skipped: 0 });
    expect([...mail.sent].sort()).toEqual(['b1@t.dev', 'b2@t.dev']);
  });

  test('each email carries its own link, in the text, the HTML and the headers', async () => {
    await send({ audience: 'brother', notSetMode: 'skip' });
    for (const m of mail.messages) {
      const token = unsubscribeToken(m.to.split('@')[0]);
      const page = `https://bustandeen.com/unsubscribe?token=${token}`;
      expect(m.text).toContain(page);
      expect(m.html).toContain(`href="${page}"`);
      expect(m.headers).toEqual({
        'List-Unsubscribe': `<https://bustandeen.com/api/email/unsubscribe?token=${token}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      });
    }
  });

  test('a typed address that opted out is skipped, whatever its letter case', async () => {
    const res = await send({ customEmails: ['off@t.dev', 'friend@else.dev'] });
    expect(res.body.campaign).toMatchObject({ total: 2, sent: 1, skipped: 1, pending: 0 });
    expect(mail.sent).toEqual(['friend@else.dev']);
    // No account behind it, so there is no switch to link to.
    expect(mail.messages[0].headers).toBeUndefined();
    expect(mail.messages[0].text).toContain('reply to this one');

    // A second account with the same address does not undo the first one's choice.
    await User.create({ uid: 'twin', email: 'off@t.dev' });
    const none = await send({ customEmails: ['off@t.dev'] });
    expect(none.status).toBe(400);
  });

  test('someone who opts out or leaves before a stopped send is finished gets nothing', async () => {
    mail.fails = () => true;
    await User.create({ uid: 'b3', email: 'b3@t.dev', gender: 'male' });
    const { body } = await send({ audience: 'brother', notSetMode: 'skip' });
    mail.fails = () => false;
    expect(body.campaign.failed).toBe(3);
    await User.updateOne({ uid: 'b1' }, { $set: { emailOptOutAt: new Date() } });
    await User.updateOne({ uid: 'b2' }, { $set: { disabled: true } });

    const path = `/api/admin/update-emails/${body.campaign._id}`;
    await asServant(request(app).post(`${path}/retry-failed`));
    expect(await finished(body.campaign._id)).toMatchObject({
      sent: 1,
      skipped: 2,
      failed: 0,
      pending: 0,
    });
    expect(mail.sent).toEqual(['b3@t.dev']);
  });
});

test('a re-engagement email has the link, and is refused after opting out', async () => {
  const path = (uid) => `/api/admin/users/${uid}/reengagement-send`;
  const text = { subject: 'Hello', body: 'Assalamu alaikum.' };
  const ok = await asServant(request(app).post(path('b1'))).send(text);
  expect(ok.status).toBe(200);
  expect(mail.messages[0].headers['List-Unsubscribe']).toContain(unsubscribeToken('b1'));

  const refused = await asServant(request(app).post(path('off'))).send(text);
  expect(refused.status).toBe(409);
  expect(mail.sent).toEqual(['b1@t.dev']);
  const detail = await asServant(request(app).get('/api/admin/users/off'));
  expect(detail.body.user.emailOptOutAt).toBeTruthy();
});

test('the welcome catch-up for old accounts leaves out who opted out', async () => {
  await User.collection.updateMany(
    {},
    { $unset: { welcomeEmailSentAt: '' }, $set: { createdAt: new Date('2026-01-01') } }
  );
  expect(await countMissingWelcomeEmail()).toBe(2);
});

test('the headers survive the real mail builder in one piece', async () => {
  const uid = 'a'.repeat(28);
  const { headers, text } = withUnsubscribe('Hi', uid);
  const built = await realTransport({ streamTransport: true, buffer: true }).sendMail({
    from: 'a@t.dev',
    to: 'b@t.dev',
    subject: 'x',
    text,
    headers,
  });
  const raw = built.message.toString().replace(/\r\n[ \t]+/g, ' ');
  expect(raw).toMatch(
    new RegExp(
      `^List-Unsubscribe: <https://bustandeen.com/api/email/unsubscribe\\?token=${unsubscribeToken(uid).replace('.', '\\.')}>`,
      'm'
    )
  );
  expect(raw).toMatch(/^List-Unsubscribe-Post: List-Unsubscribe=One-Click/m);
});
