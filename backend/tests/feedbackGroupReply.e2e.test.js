import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import FeedbackMessage from '../src/models/FeedbackMessage.js';
import { stubMail } from './support/stubMail.js';

// One email that answers several messages of the same person.

const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenOf = (uid) =>
  `${part({ alg: 'none', typ: 'JWT' })}.${part({ uid, email: `${uid}@group.dev` })}.`;

const mail = stubMail();
let mongo;
let ids;

const call = (method, path, as = 'general') =>
  request(app)[method](`/api/admin/feedback/${path}`).set('X-Admin-Token', tokenOf(as));
const reply = (id, also, body = 'All three are done.') =>
  call('post', `${id}/reply`).send({ body, ...(also && { also }) });
const statuses = async () =>
  Object.fromEntries((await FeedbackMessage.find().lean()).map((m) => [m.message, m.status]));

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_feedback_group' });
  const account = (uid, rest) =>
    AdminAccount.create({
      firebaseUid: uid,
      email: `${uid}@group.dev`,
      createdBy: 'test-seed',
      ...rest,
    });
  await account('general', { role: 'ansar', ansarDomain: 'general' });
  await account('sadaqah', { role: 'ansar', ansarDomain: 'sadaqah' });
});
beforeEach(async () => {
  await Promise.all([FeedbackMessage.deleteMany({}), AdminAuditLog.deleteMany({})]);
  mail.messages.length = 0;
  mail.fails = () => false;
  ids = {};
  const add = async (message, email, rest = {}) => {
    const n = Object.keys(ids).length;
    const doc = await FeedbackMessage.create({
      name: 'Amina',
      email,
      message,
      kind: 'feedback',
      createdAt: new Date(Date.UTC(2026, 11, 20, n)),
      ...rest,
    });
    ids[message] = doc._id.toString();
  };
  await add('Logo please', 'amina@test.dev');
  await add('Font please', 'Amina@Test.dev');
  await add('I can help', 'amina@test.dev');
  await add('Old one', 'amina@test.dev', { status: 'replied' });
  await add('From Bilal', 'bilal@test.dev');
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

test('the other open messages of the same address are offered, whatever its capitals', async () => {
  const res = await call('get', `${ids['Font please']}/same-sender`);
  expect(res.body.messages.map((m) => m.message)).toEqual(['Logo please', 'I can help']);
  expect(JSON.stringify(res.body)).not.toContain('ipAddress');

  // Messages without an address are not one person.
  await FeedbackMessage.updateMany({ email: /amina/i }, { $set: { email: '' } });
  expect((await call('get', `${ids['Font please']}/same-sender`)).body.messages).toEqual([]);
  expect((await call('get', `${ids['Font please']}/same-sender`, 'sadaqah')).status).toBe(403);
});

test('the list says how many more are open from the same address', async () => {
  const counts = async (query = '') => (await call('get', query)).body.moreOpen;
  expect(await counts()).toEqual({
    [ids['Logo please']]: 2,
    [ids['Font please']]: 2,
    [ids['I can help']]: 2,
    [ids['Old one']]: 3,
  });
  // The others count too when they are on another page.
  expect(await counts('?status=open&sort=oldest&limit=1')).toEqual({ [ids['Logo please']]: 2 });

  await FeedbackMessage.updateMany({}, { $set: { email: '' } });
  expect(await counts()).toEqual({});
});

test('one email answers the chosen ones; the one left out stays open', async () => {
  const res = await reply(ids['Font please'], [ids['Logo please'], ids['Logo please']]);
  expect(res.status).toBe(200);
  expect(mail.messages).toHaveLength(1);
  const [email] = mail.messages;
  expect(email.to).toBe('Amina@Test.dev');
  expect(email.subject).toContain(ids['Font please'].slice(-6).toUpperCase());
  expect(email.text).toBe(
    'All three are done.\n\nYour messages this email answers:\n\n1. Logo please\n\n2. Font please'
  );
  expect(await statuses()).toEqual({
    'Logo please': 'replied',
    'Font please': 'replied',
    'I can help': 'open',
    'Old one': 'replied',
    'From Bilal': 'open',
  });
  const logo = await FeedbackMessage.findById(ids['Logo please']).lean();
  expect(logo.replies).toMatchObject([
    { body: 'All three are done.', sentBy: 'general@group.dev' },
  ]);
  const log = await AdminAuditLog.find({ action: 'feedback.reply' }).lean();
  expect(log.map((e) => e.targetId).sort()).toEqual(
    [ids['Logo please'], ids['Font please']].sort()
  );
  expect(log[0].metadata).toEqual({ answeredTogether: 2 });
});

test('nothing is sent when one was answered meanwhile, or is not from this person', async () => {
  for (const other of ['Old one', 'From Bilal'])
    expect((await reply(ids['Logo please'], [ids['I can help'], ids[other]])).status).toBe(409);
  expect((await reply(ids['Logo please'], ['not-an-id'])).status).toBe(400);
  expect(mail.messages).toHaveLength(0);
  expect((await statuses())['I can help']).toBe('open');
});

test('a failed email leaves every one of them open', async () => {
  mail.fails = () => true;
  expect((await reply(ids['Logo please'], [ids['Font please']])).status).toBe(502);
  expect(await statuses()).toMatchObject({ 'Logo please': 'open', 'Font please': 'open' });
});

test('a reply to one message is sent exactly as written', async () => {
  await reply(ids['I can help'], undefined, 'Thank you for the offer.');
  expect(mail.messages[0].text).toBe('Thank you for the offer.');
});

test('in Bangla the list has a Bangla title and numbers', async () => {
  await FeedbackMessage.updateMany({}, { $set: { lang: 'bn' } });
  await reply(ids['Logo please'], [ids['Font please']], 'হয়েছে।');
  expect(mail.messages[0].text).toBe(
    'হয়েছে।\n\nএই ইমেইলে আপনার যে বার্তাগুলোর উত্তর আছে:\n\n১. Logo please\n\n২. Font please'
  );
});
