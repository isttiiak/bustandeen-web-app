import { readFileSync } from 'node:fs';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import Donation from '../src/models/Donation.js';
import FeedbackMessage from '../src/models/FeedbackMessage.js';
import SadaqahExpense from '../src/models/SadaqahExpense.js';
import UpdateEmailCampaign from '../src/models/UpdateEmailCampaign.js';
import User from '../src/models/User.js';
import ZikrRequest from '../src/models/ZikrRequest.js';
import { csvTime, toCsv } from '../src/utils/csv.js';

// Admin audit 2026-12-24, PR 13: the search (N3), a person's timeline (N5) and
// the CSV files (N12).

const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) =>
  `${part({ alg: 'none', typ: 'JWT' })}.${part({ uid, auth_time: Math.floor(Date.now() / 1000) })}.`;
const call = (method, path, { as = 'servant', search, body } = {}) => {
  const req = request(app)[method](`/api/admin${path}`).set('X-Admin-Token', token(as));
  if (search) req.set('X-Admin-Search', encodeURIComponent(search));
  return body ? req.send(body) : req;
};
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000);
const donation = (n, over = {}) => ({
  donorName: `Yusuf ${n}`,
  email: `yusuf${n}@find.dev`,
  phone: '01712345678',
  paymentMethod: 'bkash',
  transactionId: `FIND${n}`,
  amount: 100 * n,
  transactionDate: new Date('2026-12-01'),
  createdAt: daysAgo(n),
  ...over,
});

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_timeline' });
  await Donation.init();
  await AdminAccount.create(
    ['servant', 'general', 'sadaqah'].map((uid) => ({
      firebaseUid: uid,
      email: `${uid}@find.dev`,
      role: uid === 'servant' ? 'servant' : 'ansar',
      ansarDomain: uid === 'servant' ? undefined : uid,
      createdBy: 's',
    }))
  );
});
beforeEach(() =>
  Promise.all(
    [AdminAuditLog, Donation, FeedbackMessage, SadaqahExpense, UpdateEmailCampaign, User].map((m) =>
      m.deleteMany({})
    )
  ).then(() => ZikrRequest.deleteMany({}))
);
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('the search (N3)', () => {
  const found = async (search, as) =>
    (await call('get', '/search', { search, as })).body.results.map((r) => [r.kind, r.title]);

  beforeEach(async () => {
    await User.create({ uid: 'u-yusuf', email: 'yusuf@find.dev', displayName: 'Yusuf A' });
    await Donation.create(donation(1));
    await FeedbackMessage.create({
      name: 'Yusuf F',
      email: 'y@find.dev',
      message: 'Salam',
      kind: 'feedback',
    });
    await ZikrRequest.create({ userId: 'u-yusuf', userEmail: 'yusuf@find.dev', name: 'Ya Latif' });
  });

  test('each admin finds only what their own pages show', async () => {
    const donated = ['donation', 'FIND1, ৳100'];
    const general = [
      ['zikr', 'Ya Latif'],
      ['feedback', 'Yusuf F'],
    ];
    expect(await found('yusuf')).toEqual([['user', 'Yusuf A'], donated, ...general]);
    expect(await found('yusuf', 'sadaqah')).toEqual([donated]);
    expect(await found('yusuf', 'general')).toEqual(general);
    expect((await request(app).get('/api/admin/search')).status).toBe(401);
  });

  test('a transaction ID, and never more than a few of a kind', async () => {
    expect(await found('find1')).toEqual([['donation', 'FIND1, ৳100']]);
    await Donation.create([2, 3, 4, 5, 6, 7].map((n) => donation(n)));
    expect(await found('FIND', 'sadaqah')).toHaveLength(5);
  });

  test('one letter, nothing, or a pattern finds nothing', async () => {
    for (const text of ['y', undefined, '.*', '$ne']) expect(await found(text)).toEqual([]);
  });

  test('an anonymous donor is not named', async () => {
    await Donation.updateMany({}, { $set: { isAnonymous: true } });
    const { results } = (await call('get', '/search', { search: 'FIND1' })).body;
    expect(results[0].detail).toBe('pending, anonymous');
  });
});

describe("a person's timeline (N5)", () => {
  const events = async (uid = 'p1') =>
    (await call('get', `/users/${uid}/timeline`)).body.events.map((e) => [
      e.kind,
      e.email ?? e.action ?? e.title ?? e.amount ?? null,
      e.by,
    ]);
  const log = (action, days, targetId = 'p1') => ({
    actorEmail: 's@find.dev',
    actorRole: 'servant',
    action,
    targetType: 'User',
    targetId,
    createdAt: daysAgo(days),
  });

  beforeEach(() =>
    User.create({
      uid: 'p1',
      email: 'p1@find.dev',
      createdAt: daysAgo(100),
      lastActiveAt: daysAgo(1),
    })
  );

  test('has everything between them and the team, newest first, and only theirs', async () => {
    await User.updateOne({ uid: 'p1' }, { $set: { welcomeEmailSentAt: daysAgo(90) } });
    await AdminAuditLog.create([
      log('user.customEmail', 20),
      log('user.disable', 10),
      log('user.view', 2),
      log('user.disable', 3, 'p2'),
    ]);
    const to = (uid, status, days) => ({
      uid,
      email: `${uid}@find.dev`,
      group: 'custom',
      status,
      sentAt: daysAgo(days),
    });
    const campaign = { body: 'b', audience: 'custom', createdBy: 's@find.dev' };
    await UpdateEmailCampaign.create([
      { ...campaign, subject: 'News', recipients: [to('p2', 'sent', 1), to('p1', 'sent', 30)] },
      {
        ...campaign,
        subject: 'Skipped',
        recipients: [to('p2', 'sent', 1), to('p1', 'skipped', 1)],
      },
    ]);
    const theirs = { userId: 'p1', createdAt: daysAgo(40) };
    await FeedbackMessage.create([
      { ...theirs, name: 'P', message: 'm', kind: 'feedback', category: ['Bug'] },
      { name: 'P', email: 'p1@find.dev', message: 'signed out', kind: 'contact' },
    ]);
    await ZikrRequest.create({ ...theirs, name: 'Ya Karim', createdAt: daysAgo(50) });
    await Donation.create([
      donation(60, { userId: 'p1' }),
      donation(61, { userId: 'p1', isAnonymous: true, donorName: null }),
      // Given with the same address but not kept in the account: not shown.
      donation(5, { email: 'p1@find.dev' }),
    ]);
    expect(await events()).toEqual([
      ['lastActive', null, undefined],
      ['admin', 'user.disable', 's@find.dev'],
      ['email', 'custom', 's@find.dev'],
      ['email', 'update', 's@find.dev'],
      ['feedback', 'feedback, Bug', undefined],
      ['zikr', 'Ya Karim', undefined],
      ['donation', 6000, undefined],
      ['email', 'welcome', null],
      ['joined', null, undefined],
    ]);
  });

  test('a welcome email an admin sent is listed once', async () => {
    await User.updateOne({ uid: 'p1' }, { $set: { welcomeEmailSentAt: daysAgo(4) } });
    await AdminAuditLog.create(log('user.resendWelcome', 4));
    expect((await events()).filter(([kind]) => kind === 'email')).toEqual([
      ['email', 'welcome', 's@find.dev'],
    ]);
  });

  test('nobody there is a 404, and an Ansar gets none of it', async () => {
    expect((await call('get', '/users/nobody/timeline')).status).toBe(404);
    expect((await call('get', '/users/p1/timeline', { as: 'general' })).status).toBe(403);
  });

  test('reads no worship or cycle data', () => {
    const code = readFileSync(
      new URL('../src/services/adminTimeline.service.ts', import.meta.url),
      'utf8'
    );
    expect([...code.matchAll(/models\/(\w+)\.js/g)].map((m) => m[1])).toEqual([
      'AdminAuditLog',
      'Donation',
      'FeedbackMessage',
      'UpdateEmailCampaign',
      'User',
      'ZikrRequest',
    ]);
    expect(code).not.toMatch(/totalCount|salat|cycle(?! data)/i);
  });
});

describe('CSV files (N12)', () => {
  const lines = (res) => res.body.csv.trimEnd().split('\r\n');

  test('text that looks like a formula, commas, quotes and Bangla are safe', () => {
    expect(
      toCsv([
        ['=1+1', '+880', '-5', '@x', '\t=1', ' =1'],
        ['a,b', 'say "hi"', 'two\nlines', 'দান', -5, null],
      ])
    ).toBe(`\uFEFF'=1+1,'+880,'-5,'@x,'\t=1,' =1\r\n"a,b","say ""hi""","two\nlines",দান,-5,\r\n`);
    expect(csvTime(new Date('2026-12-24T20:00:00Z'))).toBe('2026-12-25 02:00:00');
    expect(csvTime(null)).toBe('');
  });

  test('donations: the filter on the screen, no message, and it is recorded', async () => {
    await Donation.create([
      donation(1, { donorName: '=HYPERLINK("x")', message: 'A private dua' }),
      donation(2, { status: 'verified', verifiedBy: 's@find.dev' }),
      donation(3),
    ]);
    const all = await call('post', '/sadaqah/export', { body: {} });
    expect(all.body).toMatchObject({ rows: 3, cut: false });
    expect(all.body.csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(all.body.csv).not.toContain('private dua');
    const some = await call('post', '/sadaqah/export', {
      body: { status: 'pending' },
      search: 'find3',
    });
    expect(lines(some)).toHaveLength(2);
    expect(lines(some)[1]).toContain(',pending,300,bkash,FIND3,2026-12-01,Yusuf 3,');
    const logged = await AdminAuditLog.find({ action: 'donation.export' }).sort({ _id: 1 }).lean();
    expect(logged.map((e) => e.metadata)).toEqual([
      { rows: 3 },
      { rows: 1, status: 'pending', searched: true },
    ]);
    expect((await call('post', '/sadaqah/export', { body: { status: 'x' } })).status).toBe(400);
  });

  test('costs, and the audit log with its filters', async () => {
    await SadaqahExpense.create({ date: new Date('2026-11-05'), amount: 900, description: 'Host' });
    const costs = await call('post', '/sadaqah/expenses/export', { body: {} });
    expect(lines(costs)[1]).toMatch(/^2026-11-05,900,Host,,/);
    const audit = await call('post', '/audit-log/export', { body: { area: 'sadaqah' } });
    expect(audit.body.rows).toBe(1);
    expect(lines(audit)[1]).toContain('servant@find.dev,servant,expense.export,');
    const none = await call('post', '/audit-log/export', { body: { action: 'user.delete' } });
    expect(none.body.rows).toBe(0);
  });

  test('a list too long for one file says so, and has the newest', async () => {
    const entry = { actorEmail: 's@find.dev', actorRole: 'servant', targetType: 'User' };
    await AdminAuditLog.insertMany(
      Array.from({ length: 10_001 }, (_, i) => ({
        ...entry,
        action: 'user.enable',
        targetId: `p${i}`,
        createdAt: new Date(Date.UTC(2026, 0, 1) + i * 1000),
      }))
    );
    const res = await call('post', '/audit-log/export', { body: { action: 'user.enable' } });
    expect(res.body).toMatchObject({ rows: 10_000, cut: true });
    expect(lines(res)[1]).toContain(',p10000,');
    // Vercel refuses an answer above 4.5 MB.
    expect(res.text.length).toBeLessThan(4_000_000);
  });
});
