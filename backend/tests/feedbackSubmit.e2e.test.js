import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import FeedbackMessage from '../src/models/FeedbackMessage.js';
import { stubMail } from './support/stubMail.js';

// The feedback form through its real route: whose message it is, the language of
// the confirmation, and what stays when the account is deleted.

const fakeJwt = (payload) => {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const tokenOf = (uid) => fakeJwt({ uid, email: `${uid}@test.dev` });

const mail = stubMail();
let mongo;

// Its own address each time: the form allows five messages an hour from one.
let visitor = 0;
const submit = (body = {}, token) => {
  visitor += 1;
  const req = request(app).post('/api/feedback').set('X-Forwarded-For', `10.9.0.${visitor}`);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req.send({
    name: 'Amina',
    email: 'amina@test.dev',
    message: 'Salam, a message long enough',
    category: ['Other'],
    kind: 'feedback',
    ...body,
  });
};
const only = async () => {
  const docs = await FeedbackMessage.find().select('+ipAddress').lean();
  expect(docs).toHaveLength(1);
  return docs[0];
};
const mailTo = (address) => mail.messages.filter((m) => m.to === address);

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_feedback_submit' });
  await AdminAccount.create({
    firebaseUid: 'servant',
    email: 'servant@test.dev',
    role: 'servant',
    createdBy: 'test-seed',
  });
});
beforeEach(async () => {
  await FeedbackMessage.deleteMany({});
  mail.messages.length = 0;
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('Whose message it is', () => {
  test('a signed-in person: saved with their account', async () => {
    expect((await submit({}, tokenOf('fb1'))).status).toBe(200);
    expect((await only()).userId).toBe('fb1');
  });

  test('a guest, or a sign-in that no longer works: saved without one, never refused', async () => {
    expect((await submit()).status).toBe(200);
    expect((await submit({}, 'not-a-token')).status).toBe(200);
    const docs = await FeedbackMessage.find().lean();
    expect(docs.map((d) => d.userId)).toEqual([null, null]);
  });
});

describe('The confirmation email', () => {
  test('in Bangla for someone who uses the app in Bangla, and the answer keeps its subject', async () => {
    expect((await submit({ lang: 'bn' })).status).toBe(200);
    const [received] = mailTo('amina@test.dev');
    expect(received.subject).toMatch(/^Bustandeen-এ আপনার মতামত \[#[0-9A-F]{6}\]$/);
    expect(received.text).toContain('আপনার বার্তা আমরা পেয়েছি।');
    expect(received.text).not.toContain('Assalamu');

    const { _id } = await only();
    const reply = await request(app)
      .post(`/api/admin/feedback/${_id}/reply`)
      .set('X-Admin-Token', fakeJwt({ uid: 'servant', email: 'servant@test.dev' }))
      .send({ body: 'ওয়া আলাইকুমুস সালাম।' });
    expect(reply.status).toBe(200);
    expect(mailTo('amina@test.dev')[1]).toMatchObject({
      subject: `Re: ${received.subject}`,
      inReplyTo: received.messageId,
    });
  });

  test('in English otherwise, also from a page that does not send a language yet', async () => {
    await submit({ lang: 'en' });
    await submit();
    for (const { subject, text } of mailTo('amina@test.dev')) {
      expect(subject).toMatch(/^Your feedback to Bustandeen \[#/);
      expect(text).toContain('Every note is read by a real person');
    }
    expect(mailTo('amina@test.dev')).toHaveLength(2);
    expect((await submit({ lang: 'fr' })).status).toBe(400);
  });
});

describe('Deleting the account', () => {
  const erase = async (uid) => {
    const token = tokenOf(uid);
    await request(app).post('/api/auth/verify').send({ idToken: token });
    const res = await request(app).delete('/api/user/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  };

  test('removes the name and email from what they sent through the form', async () => {
    await submit({ email: 'another-address@test.dev' }, tokenOf('fb2'));
    await erase('fb2');
    expect(await only()).toMatchObject({
      name: 'Deleted account',
      email: '',
      userId: null,
      ipAddress: null,
      message: 'Salam, a message long enough',
    });
  });

  test("also from messages saved without an account, by address, and nobody else's", async () => {
    await submit({ email: 'FB3@Test.dev' });
    await submit({ email: 'xfb3@test.dev', name: 'Someone else' });
    await submit({ email: 'fb3@test.dev', name: 'Other account' }, tokenOf('fb4'));
    await erase('fb3');
    const docs = await FeedbackMessage.find().sort({ _id: 1 }).lean();
    expect(docs.map((d) => [d.name, d.email])).toEqual([
      ['Deleted account', ''],
      ['Someone else', 'xfb3@test.dev'],
      ['Other account', 'fb3@test.dev'],
    ]);
  });
});
