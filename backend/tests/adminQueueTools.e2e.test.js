import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import Announcement from '../src/models/Announcement.js';
import Donation from '../src/models/Donation.js';
import FeedbackMessage from '../src/models/FeedbackMessage.js';
import GlobalZikrLibraryItem from '../src/models/GlobalZikrLibraryItem.js';
import ZikrRequest from '../src/models/ZikrRequest.js';
import { purgeAccountData } from '../src/services/user.service.js';
import { readUnsubscribeToken } from '../src/utils/unsubscribeToken.js';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// Admin audit 2026-12-24, PR 10: finding a donation (E16), the feedback queue
// (E19), saved replies (N4), library and banner editing (E20, E21), the audit
// log's filters (E23) and email previews (N10).

const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${part({ alg: 'none', typ: 'JWT' })}.${part({ uid })}.`;
const call = (method, path, { as = 'servant', search, body } = {}) => {
  const req = request(app)
    [method](`/api/admin${path}`)
    .set('X-Admin-Token', token(`tools-${as}`));
  if (search) req.set('X-Admin-Search', encodeURIComponent(search));
  return body ? req.send(body) : req;
};
const hoursAgo = (h) => new Date(Date.now() - h * 3_600_000);

const mail = stubMail();
let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_queue_tools' });
  await AdminAccount.create(
    [{ role: 'servant' }, { role: 'ansar', ansarDomain: 'general' }].map((a) => ({
      ...a,
      firebaseUid: `tools-${a.role}`,
      email: `${a.role}@tools.dev`,
      createdBy: 's',
    }))
  );
});

beforeEach(async () => {
  mail.sent.length = 0;
  mail.messages.length = 0;
  mail.fails = () => false;
  await AdminAuditLog.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('donations (E16, E17)', () => {
  const donation = (transactionId, extra) => ({
    transactionId,
    email: `${transactionId}@donor.dev`.toLowerCase(),
    phone: '01811111111',
    paymentMethod: 'bkash',
    amount: 100,
    transactionDate: new Date(),
    ...extra,
  });
  let saved;
  const find = async (search, query = '') =>
    (await call('get', `/sadaqah/all${query}`, { search })).body.donations
      .map((d) => d.transactionId)
      .sort();

  beforeAll(async () => {
    saved = await Donation.create([
      donation('AAA111', { donorName: 'Amina Rahman', phone: '01712345678' }),
      donation('BBB222', { donorName: 'Bilal', status: 'verified' }),
      donation('CCC333', { donorName: 'Rahman (shop)' }),
    ]);
    await Donation.collection.updateOne(
      { transactionId: 'CCC333' },
      { $set: { createdAt: hoursAgo(50) } }
    );
  });

  test.each([
    ['part of a transaction ID, any case', 'aaa1', ['AAA111']],
    ['an email address', 'bbb222@donor.dev', ['BBB222']],
    ['names, any order', 'rahman amina', ['AAA111']],
    ['a phone number', '01712345678', ['AAA111']],
    ['a phone number as a message writes it', '+880 1712-345678', ['AAA111']],
    ['typed text is not a pattern', '.*', []],
    ['brackets', '(shop)', ['CCC333']],
  ])('%s', async (_name, search, found) => {
    expect(await find(search)).toEqual(found);
  });

  test('together with a status, by id, and never a deleted one', async () => {
    expect(await find('rahman', '?status=verified')).toEqual([]);
    expect(await find(undefined, `?id=${saved[1]._id}`)).toEqual(['BBB222']);
    const [gone] = await Donation.create([donation('DDD444', { deletedAt: new Date() })]);
    expect(await find('ddd444')).toEqual([]);
    expect(await find(undefined, `?id=${gone._id}`)).toEqual([]);
  });

  test('the queue starts with the one that waits longest', async () => {
    const { body } = await call('get', '/sadaqah/pending');
    expect(body.donations.map((d) => d.transactionId)).toEqual(['CCC333', 'AAA111']);
  });
});

describe('the feedback queue (E19)', () => {
  const names = async (query, search) =>
    (await call('get', `/feedback?${query}`, { as: 'ansar', search })).body.messages
      .map((m) => m.name)
      .sort();
  const message = (name, extra) => ({
    name,
    email: `${name.toLowerCase()}@writer.dev`,
    message: `A question from ${name}`,
    kind: 'feedback',
    category: ['Bug'],
    ...extra,
  });
  let ids;

  beforeAll(async () => {
    const docs = await FeedbackMessage.create([
      message('Amina', { userId: 'person-amina' }),
      message('Bilal', { kind: 'contact', category: [] }),
      message('Lang', { category: ['Language request'], email: '' }),
      message('Cal', { category: ['Calendar request'], email: '' }),
    ]);
    ids = Object.fromEntries(docs.map((d) => [d.name, String(d._id)]));
  });

  test('type, search and one message', async () => {
    expect(await names('type=feedback')).toEqual(['Amina']);
    expect(await names('type=contact')).toEqual(['Bilal']);
    expect(await names('type=language')).toEqual(['Lang']);
    expect(await names('type=calendar')).toEqual(['Cal']);
    expect(await names('type=__proto__')).toHaveLength(4);
    expect(await names('', 'question AMINA')).toEqual(['Amina']);
    expect(await names('', 'bilal@writer.dev')).toEqual(['Bilal']);
    expect(await names(`id=${ids.Cal}`)).toEqual(['Cal']);
    expect(await names('status[$ne]=open')).toHaveLength(4);
  });

  test('a note is kept, found, removed, and never in the audit log', async () => {
    const note = (text) =>
      call('patch', `/feedback/${ids.Bilal}/note`, { as: 'ansar', body: { note: text } });
    expect((await note('  Ask the scholar first ')).body.message.adminNote).toBe(
      'Ask the scholar first'
    );
    expect(await names('', 'scholar')).toEqual(['Bilal']);
    expect((await note('')).body.message.adminNote).toBeNull();
    expect((await note('x'.repeat(2001))).status).toBe(400);
    const log = await AdminAuditLog.find().sort({ createdAt: 1 }).lean();
    expect(log.map((e) => e.action)).toEqual(['feedback.note', 'feedback.noteRemoved']);
    expect(JSON.stringify(log)).not.toContain('scholar');
  });

  test('answers are kept with who and when; a failed one is not', async () => {
    const reply = (body, as = 'ansar') =>
      call('post', `/feedback/${ids.Amina}/reply`, { as, body: { body } });
    mail.fails = () => true;
    expect((await reply('Never arrived')).status).toBe(502);
    expect((await FeedbackMessage.findById(ids.Amina)).replies).toHaveLength(0);

    mail.fails = () => false;
    await reply('First answer');
    // From Compose, in the founder's name: the same conversation.
    await call('post', '/compose-email/send', {
      body: { feedbackId: ids.Amina, body: 'Second answer' },
    });
    const { replies, status } = (await call('get', `/feedback?id=${ids.Amina}`)).body.messages[0];
    expect(status).toBe('replied');
    expect(replies.map((r) => [r.body, r.sentBy])).toEqual([
      ['First answer', 'ansar@tools.dev'],
      ['Second answer', 'servant@tools.dev'],
    ]);
    expect(replies[0].sentAt).toBeTruthy();
    expect(await names('', 'second answer')).toEqual(['Amina']);
  });

  test('deleting the account removes the note and the answers', async () => {
    await call('patch', `/feedback/${ids.Amina}/note`, { body: { note: 'Knows Bilal' } });
    await purgeAccountData('person-amina');
    const kept = await FeedbackMessage.findById(ids.Amina).lean();
    expect(kept).toMatchObject({ email: '', adminNote: null, replies: [] });
    expect(kept.message).toBe('A question from Amina');
  });
});

describe('saved replies (N4)', () => {
  test('written in one language or both, changed, and deleted by the Servant', async () => {
    const make = (body) => call('post', '/reply-templates', { as: 'ansar', body });
    expect((await make({ title: 'Empty', en: ' ', bn: '' })).status).toBe(400);
    const { status, body } = await make({ title: 'Reset', en: 'Salam {{name}}' });
    expect(status).toBe(201);
    const path = `/reply-templates/${body.template._id}`;
    const change = { title: 'Reset', en: 'Salam {{name}}', bn: 'সালাম {{name}}' };
    expect((await call('put', path, { as: 'ansar', body: change })).status).toBe(200);
    const { templates } = (await call('get', '/reply-templates', { as: 'ansar' })).body;
    expect(templates).toMatchObject([{ ...change, updatedBy: 'ansar@tools.dev' }]);

    expect((await call('delete', path, { as: 'ansar' })).status).toBe(403);
    expect((await call('delete', path)).status).toBe(200);
    expect((await call('put', path, { body: change })).status).toBe(404);
    const log = await AdminAuditLog.find().sort({ createdAt: 1 }).lean();
    expect(log.map((e) => e.action)).toEqual([
      'replyTemplate.create',
      'replyTemplate.update',
      'replyTemplate.delete',
    ]);
  });
});

describe('library and banner (E20, E21)', () => {
  test('the edit form can move an entry to another category', async () => {
    const item = await GlobalZikrLibraryItem.create({
      name: 'Item',
      arabic: 'سبحان الله',
      meaning: 'Glory',
      source: 'Book 1',
      sourceUrl: 'https://example.test/1',
      addedBy: 's',
    });
    const path = `/zikr-requests/library/${item._id}`;
    const { body } = await call('patch', path, { body: { name: 'Item 2', category: 'tasbih' } });
    expect(body.item).toMatchObject({ name: 'Item 2', category: 'tasbih' });
    expect((await call('patch', path, { body: { category: 'other' } })).status).toBe(400);
  });

  test('one request can be opened by its id', async () => {
    const [one] = await ZikrRequest.create([
      { userId: 'u', name: 'One' },
      { userId: 'u', name: 'Two' },
    ]);
    const { body } = await call('get', `/zikr-requests?id=${one._id}`);
    expect(body.requests.map((r) => r.name)).toEqual(['One']);
  });

  test('the banner on the site is corrected in place; an old one is not', async () => {
    const text = { title: 'Ramdan hours', body: 'New hours' };
    await call('post', '/announcements', { body: { title: 'Old', body: 'Old' } });
    await call('post', '/announcements', { body: text });
    const [now, old] = await Announcement.find().sort({ createdAt: -1 });
    const end = new Date(Date.now() + 3_600_000).toISOString();
    const edit = (id, body) => call('patch', `/announcements/${id}`, { as: 'ansar', body });

    const fixed = { title: 'Ramadan hours', body: 'New hours', expiresAt: end };
    expect((await edit(now._id, fixed)).body.announcement).toMatchObject({
      ...fixed,
      _id: String(now._id),
      active: true,
      createdAt: now.createdAt.toISOString(),
    });
    // null takes the end away; a missing or past end is refused, never guessed.
    expect((await edit(now._id, { ...fixed, expiresAt: null })).body.announcement.expiresAt).toBe(
      null
    );
    expect((await edit(now._id, text)).status).toBe(400);
    expect((await edit(now._id, { ...fixed, expiresAt: hoursAgo(1) })).status).toBe(400);

    expect((await edit(old._id, fixed)).status).toBe(409);
    expect((await edit('5f0000000000000000000009', fixed)).status).toBe(404);
    expect((await Announcement.findById(old._id)).title).toBe('Old');
  });
});

test('the audit log by action and dates (E23)', async () => {
  const entry = (action, h) => ({
    actorEmail: 'servant@tools.dev',
    actorRole: 'servant',
    action,
    targetType: 'Donation',
    targetId: 'x',
    createdAt: hoursAgo(h),
  });
  await AdminAuditLog.create([
    entry('donation.verify', 1),
    entry('donation.verify', 50),
    entry('donation.reject', 50),
  ]);
  const total = async (query) =>
    (await call('get', `/audit-log?${new URLSearchParams(query)}`)).body.total;
  expect(await total({ action: 'donation.verify' })).toBe(2);
  expect(await total({ action: 'donation.verify', from: hoursAgo(10).toISOString() })).toBe(1);
  expect(await total({ before: hoursAgo(10).toISOString() })).toBe(2);
  expect(await total({ action: 'donation' })).toBe(0);
  expect(await total({ from: 'x' })).toBe(3);
});

describe('email previews and tests (N10)', () => {
  const body = { kind: 'update', subject: 'News', body: 'Hello <b>all</b>\n\nSecond line' };

  test('an update is shown as people get it: closing lines and the way out', async () => {
    const { status, body: shown } = await call('post', '/email-preview', { as: 'ansar', body });
    expect(status).toBe(200);
    expect(shown).toMatchObject({ from: 'ansar@test.invalid', to: 'ansar@tools.dev' });
    expect(shown.html).toContain('Hello &lt;b&gt;all&lt;/b&gt;');
    expect(shown.html).toContain('Nourish Your Deen');
    expect(shown.html).toContain('Stop update emails');
    // The link in it belongs to nobody.
    const link = new URL(shown.html.match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&'));
    expect(readUnsubscribeToken(link.searchParams.get('token'))).toBe('email-preview');
    expect(mail.sent).toEqual([]);
    expect(await AdminAuditLog.countDocuments()).toBe(0);
  });

  test('a test goes to the admin who asks, whatever else is sent', async () => {
    const res = await call('post', '/email-preview/test', {
      as: 'ansar',
      body: { ...body, to: 'someone@else.dev' },
    });
    expect(res.body).toEqual({ ok: true, to: 'ansar@tools.dev' });
    expect(mail.messages).toHaveLength(1);
    expect(mail.messages[0]).toMatchObject({ to: 'ansar@tools.dev', subject: '[Test] News' });
    expect((await AdminAuditLog.findOne()).action).toBe('email.test');
  });

  test("the founder's emails are the Servant's, and a failed test says so", async () => {
    const founder = { ...body, kind: 'founder' };
    for (const path of ['/email-preview', '/email-preview/test'])
      expect((await call('post', path, { as: 'ansar', body: founder })).status).toBe(403);
    const { body: shown } = await call('post', '/email-preview', { body: founder });
    expect(shown.from).toBe('istiak@test.invalid');
    expect(shown.html).not.toContain('Stop update emails');

    mail.fails = () => true;
    const failed = await call('post', '/email-preview/test', { body: founder });
    expect(failed.status).toBe(502);
    expect(await AdminAuditLog.countDocuments()).toBe(0);
  });
});
