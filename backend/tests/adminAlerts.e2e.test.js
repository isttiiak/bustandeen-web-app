import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// Admin audit 2026-12-24: the daily emails to the team (N2, N13), the moon
// reminder (N14), the emails each admin chooses, and new sign-ins (N7).

const mail = stubMail();
const SECRET = 'x'.repeat(24);
// 08:20 in Bangladesh, the 10th of Rajab 1448: no moon reminder is due.
const NOW = new Date('2026-12-19T02:20:00Z');
const HOUR = 3_600_000;
const ago = (hours) => new Date(NOW.getTime() - hours * HOUR);

const names = [
  'AdminAccount',
  'AdminAuditLog',
  'ClientErrorDaily',
  'CronRun',
  'Donation',
  'EmailFailureLog',
  'FeedbackMessage',
  'MoonSighting',
  'ServerErrorDaily',
  'ZikrRequest',
];
const m = {};
let app, runAdminMorning, awaitedMonth, mongo;

const token = (uid, authTime = Math.floor(Date.now() / 1000)) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part({ uid, auth_time: authTime })}.`;
};
const as = (req, uid, authTime) => req.set('X-Admin-Token', token(uid, authTime));
const choices = (uid) => as(request(app).get('/api/admin/auth/email-choices'), uid);
const choose = (uid, body) =>
  as(request(app).patch('/api/admin/auth/email-choices'), uid).send(body);
const to = (email) => mail.messages.filter((x) => x.to === email);
const donation = (n, createdAt = ago(50)) => ({
  transactionId: `TRX${n}`,
  amount: 1500,
  donorName: 'Private Person',
  email: 'donor@test.dev',
  status: 'pending',
  createdAt,
});
// Every job ran an hour before `now`.
const healthy = async (now = NOW) => {
  const { JOBS } = await import('../src/services/cron.service.js');
  const at = new Date(now.getTime() - HOUR);
  await m.CronRun.deleteMany({});
  await m.CronRun.collection.insertMany(
    Object.keys(JOBS).map((_id) => ({ _id, ok: true, detail: 'ok', ranAt: at, lastOkAt: at }))
  );
};
const ranJob = (job, set) => m.CronRun.collection.updateOne({ _id: job }, { $set: set });
const moon = (hijriYear, hijriMonth, startDate, extra = {}) =>
  m.MoonSighting.create({
    country: 'BD',
    hijriYear,
    hijriMonth,
    startDate,
    note: 'Committee',
    createdBy: 's',
    ...extra,
  });

beforeAll(async () => {
  app = (await import('../src/app.js')).default;
  ({ runAdminMorning } = await import('../src/services/adminMorning.service.js'));
  ({ awaitedMonth } = await import('../src/services/moonSighting.service.js'));
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_alerts' });
  for (const name of names) {
    m[name] = (await import(`../src/models/${name}.js`)).default;
    await m[name].init();
  }
});

beforeEach(async () => {
  mail.sent.length = 0;
  mail.messages.length = 0;
  mail.fails = () => false;
  await Promise.all(names.map((name) => m[name].deleteMany({})));
  // Raw: accounts from before the choices existed have none stored.
  await m.AdminAccount.collection.insertMany(
    [
      { firebaseUid: 'servant', role: 'servant', ansarDomain: null, active: true },
      { firebaseUid: 'general', role: 'ansar', ansarDomain: 'general', active: true },
      { firebaseUid: 'sadaqah', role: 'ansar', ansarDomain: 'sadaqah', active: true },
      { firebaseUid: 'gone', role: 'servant', ansarDomain: null, active: false },
    ].map((a) => ({ ...a, email: `${a.firebaseUid}@test.dev`, createdBy: 's' }))
  );
  await healthy();
});
afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('the morning digest (N2)', () => {
  test('nothing waits and nothing is broken: no email', async () => {
    expect(await runAdminMorning(NOW)).toMatchObject({ ok: true });
    expect(mail.sent).toEqual([]);
  });

  test('each active admin hears only of their own area, without names', async () => {
    await m.Donation.collection.insertMany([donation(1), donation(2)]);
    await m.ZikrRequest.collection.insertOne({
      name: 'Ya Latif',
      status: 'pending',
      createdAt: ago(3),
    });
    await runAdminMorning(NOW);
    expect([...mail.sent].sort()).toEqual([
      'general@test.dev',
      'sadaqah@test.dev',
      'servant@test.dev',
    ]);
    expect(to('sadaqah@test.dev')[0].subject).toBe('Waiting for you: 2 donations');
    expect(to('sadaqah@test.dev')[0].text).toContain('The oldest has waited 2 days.');
    expect(to('general@test.dev')[0].subject).toBe('Waiting for you: 1 zikr request');
    expect(to('general@test.dev')[0].text).not.toMatch(/donation|oldest/);
    expect(to('servant@test.dev')[0].subject).toBe('Waiting for you: 2 donations, 1 zikr request');
    expect(JSON.stringify(mail.messages)).not.toMatch(/Private Person|donor@/);
  });

  test('once a day, also when the job runs twice at the same time', async () => {
    await m.Donation.collection.insertOne(donation(1));
    await Promise.all([runAdminMorning(NOW), runAdminMorning(NOW)]);
    await runAdminMorning(new Date(NOW.getTime() + HOUR));
    expect(to('sadaqah@test.dev')).toHaveLength(1);
    await runAdminMorning(new Date(NOW.getTime() + 24 * HOUR));
    expect(to('sadaqah@test.dev')).toHaveLength(2);
  });

  test('a failed send is reported and tried again by the next run', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await m.Donation.collection.insertOne(donation(1));
    mail.fails = (address) => address === 'sadaqah@test.dev';
    expect(await runAdminMorning(NOW)).toMatchObject({ ok: false });
    expect(mail.sent).toEqual(['servant@test.dev']);
    mail.fails = () => false;
    await runAdminMorning(NOW);
    expect(to('sadaqah@test.dev')).toHaveLength(1);
    expect(to('servant@test.dev').filter((x) => /Waiting/.test(x.subject))).toHaveLength(1);
  });

  test('not for an admin who turned it off', async () => {
    await m.Donation.collection.insertOne(donation(1));
    expect((await choose('sadaqah', { digest: false })).status).toBe(200);
    mail.sent.length = 0;
    await runAdminMorning(NOW);
    expect(mail.sent).toEqual(['servant@test.dev']);
  });

  test('the job needs the cron secret and records its run', async () => {
    const env = process.env.CRON_SECRET;
    process.env.CRON_SECRET = SECRET;
    try {
      const url = '/api/cron/admin-morning';
      expect((await request(app).get(url)).status).toBe(401);
      expect(await m.CronRun.findById('admin-morning').lean()).toMatchObject({ detail: 'ok' });
      const res = await request(app).get(url).set('Authorization', `Bearer ${SECRET}`);
      expect(res.status).toBe(200);
      const run = await m.CronRun.findById('admin-morning').lean();
      expect(run.detail).toMatch(/digests/);
    } finally {
      if (env === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = env;
    }
  });
});

describe('what is broken (N13)', () => {
  const alerts = () => mail.messages.filter((x) => /needs a look/.test(x.subject));
  const failures = (n, createdAt = ago(2)) =>
    m.EmailFailureLog.insertMany(
      Array.from({ length: n }, () => ({
        sender: 'ansar',
        to: 'person@test.dev',
        subject: 'Hello',
        error: '550',
        createdAt,
      }))
    );

  test('one email with every problem, to the Servant only, once a day', async () => {
    await ranJob('admin-morning', { ranAt: ago(24) });
    await ranJob('rebuild', { ok: false, detail: 'The deploy hook answered 500', ranAt: ago(2) });
    await failures(3);
    await runAdminMorning(NOW);
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0].to).toBe('servant@test.dev');
    expect(alerts()[0].text).toMatch(/"Monthly rebuild .*" failed: The deploy hook answered 500/);
    expect(alerts()[0].text).toContain('3 emails could not be sent');
    expect(alerts()[0].text).not.toContain('person@test.dev');
  });

  test('a failed job is told once, not every morning until it runs again', async () => {
    await ranJob('rebuild', { ok: false, detail: 'no', ranAt: ago(30) });
    await ranJob('admin-morning', { ranAt: ago(24) });
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(0);
  });

  test('two failed emails are normal, and so are old ones', async () => {
    await failures(2);
    await failures(9, ago(30));
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(0);
  });

  test('many more app errors than usual, not a few and not a usual day', async () => {
    const day = (daysAgo) =>
      ago(24 * daysAgo)
        .toISOString()
        .slice(0, 10);
    const errors = (daysAgo, count) =>
      m.ClientErrorDaily.create({
        day: day(daysAgo),
        kind: 'error',
        message: 'boom',
        where: 'main.js:1',
        route: '/',
        version: '1',
        count,
      });
    await errors(1, 19);
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(0);
    await m.ClientErrorDaily.updateOne({ day: day(1) }, { $set: { count: 60 } });
    await errors(3, 210); // 30 a day over the week
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(0);
    await m.ClientErrorDaily.updateOne({ day: day(1) }, { $set: { count: 90 } });
    await runAdminMorning(NOW);
    expect(alerts()[0].text).toContain('90 errors on visitors');
  });

  test('says which jobs stopped, or never started (NL2)', async () => {
    await ranJob('email-check', { ranAt: ago(40) });
    await ranJob('rebuild', { ranAt: ago(31 * 24) });
    await m.CronRun.deleteOne({ _id: 'quran-texts' });
    // On demand only, and this very job: neither can be late.
    await m.CronRun.deleteMany({ _id: ['moon-rebuild', 'admin-morning'] });
    await runAdminMorning(NOW);
    const { text } = alerts()[0];
    expect(text).toMatch(/"Email login check .*" has not run since 2026-12-17/);
    expect(text).toMatch(/"Quran Foundation texts .*" has never run/);
    expect(text).not.toMatch(/rebuild|Emails to the admins/i);
  });

  test('the age of a backup counts from the last good one (NL6)', async () => {
    // It ran last night and failed; the failure itself was told yesterday.
    await ranJob('admin-morning', { ranAt: ago(1) });
    await ranJob('database-backup', { ok: false, ranAt: ago(5), lastOkAt: ago(47) });
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(0);
    await ranJob('admin-morning', { ranAt: ago(1) });
    await ranJob('database-backup', { lastOkAt: ago(53) });
    await runAdminMorning(NOW);
    expect(alerts()[0].text).toContain('The last good database backup is from 2026-12-17.');
  });

  test('server errors: five yesterday, and three times the usual (NL3)', async () => {
    const errors = (daysAgo, count) =>
      m.ServerErrorDaily.create({
        day: ago(24 * daysAgo)
          .toISOString()
          .slice(0, 10),
        kind: 'error',
        method: 'GET',
        route: '/api/x',
        status: 500,
        message: 'boom',
        where: 'x.ts:1',
        version: '1',
        count,
      });
    await errors(1, 4);
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(0);
    await m.ServerErrorDaily.updateMany({}, { $set: { count: 5 } });
    await runAdminMorning(NOW);
    expect(alerts()[0].text).toContain('The server failed 5 times yesterday; 0 a day is usual.');
  });

  test('the spare Servant gets none of the daily emails (NL7)', async () => {
    await m.AdminAccount.updateOne(
      { firebaseUid: 'servant' },
      { $set: { spare: true, emailChoices: { digest: false, opsAlerts: false } } }
    );
    await failures(5);
    await runAdminMorning(NOW);
    expect(to('servant@test.dev')).toHaveLength(0);
  });

  test('not when the Servant turned it off', async () => {
    await failures(5);
    await choose('servant', { opsAlerts: false });
    await runAdminMorning(NOW);
    expect(alerts()).toHaveLength(0);
  });

  test('a check that cannot run is itself a problem', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(m.EmailFailureLog, 'countDocuments').mockRejectedValue(new Error('down'));
    await runAdminMorning(NOW);
    expect(alerts()[0].text).toContain('The sent emails could not be checked.');
  });
});

describe('the moon reminder (N14)', () => {
  test('from the 29th of the announced month until the next one is entered', async () => {
    // Rajab 1448 began a day after Umm al-Qura in Bangladesh.
    await moon(1448, 7, '2026-12-11');
    expect(await awaitedMonth('2027-01-07')).toBeNull();
    const shaban = { hijriYear: 1448, hijriMonth: 8, monthName: "Sha'ban" };
    expect(await awaitedMonth('2027-01-08')).toEqual(shaban);
    expect(await awaitedMonth('2027-01-11')).toEqual(shaban);
    await moon(1448, 8, '2027-01-09');
    expect(await awaitedMonth('2027-01-08')).toBeNull();
    expect(await awaitedMonth('2027-01-10')).toBeNull();
  });

  test('without a recent record it counts from Umm al-Qura, and an Eid month stays due', async () => {
    const { ummAlQura } = await import('../src/utils/hijri.js');
    const day = (n) => new Date(Date.UTC(2027, 2, 1 + n)).toISOString().slice(0, 10);
    for (let n = 0; n < 60; n++) {
      const h = ummAlQura(day(n));
      const due = await awaitedMonth(day(n));
      if (h.day >= 29) expect(due.hijriMonth).toBe((h.month % 12) + 1);
      else if (h.day <= 2 || [9, 10, 12].includes(h.month)) expect(due.hijriMonth).toBe(h.month);
      else expect(due).toBeNull();
    }
  });

  test('another country and a withdrawn record do not count', async () => {
    await moon(1448, 7, '2026-12-11');
    await moon(1448, 8, '2027-01-09', { country: 'IN' });
    await moon(1448, 8, '2027-01-09', { active: false });
    expect(await awaitedMonth('2027-01-08')).toMatchObject({ hijriMonth: 8 });
  });

  test('is in the digest of those who can enter it, also when nothing else waits', async () => {
    await moon(1448, 7, '2026-12-11');
    await healthy(new Date('2027-01-08T02:10:00Z'));
    await runAdminMorning(new Date('2027-01-08T02:10:00Z'));
    expect([...mail.sent].sort()).toEqual(['general@test.dev', 'servant@test.dev']);
    expect(mail.messages[0].subject).toBe('Moon sighting is due');
    expect(mail.messages[0].text).toContain("Sha'ban 1448 is next in Bangladesh");
  });
});

describe('the emails an admin chooses', () => {
  test('only those of their own area are offered', async () => {
    expect((await choices('servant')).body.choices).toEqual({
      digest: true,
      newDonation: false,
      opsAlerts: true,
    });
    expect((await choices('sadaqah')).body.choices).toEqual({ digest: true, newDonation: false });
    expect((await choices('general')).body.choices).toEqual({ digest: true });
    expect((await request(app).get('/api/admin/auth/email-choices')).status).toBe(401);
  });

  test('a change touches one choice of one admin, and is recorded', async () => {
    const res = await choose('servant', { newDonation: true });
    expect(res.body.choices).toEqual({ digest: true, newDonation: true, opsAlerts: true });
    expect((await choices('sadaqah')).body.choices.newDonation).toBe(false);
    const [entry] = await m.AdminAuditLog.find({ action: 'account.emailChoices' }).lean();
    expect(entry).toMatchObject({
      actorEmail: 'servant@test.dev',
      metadata: { newDonation: true },
    });
  });

  test('refuses anything else', async () => {
    for (const body of [{}, { digest: 'no' }, { role: 'servant' }])
      expect((await choose('general', body)).status).toBe(400);
  });

  test('a new donation is told at once to those who asked and may see it', async () => {
    await choose('sadaqah', { newDonation: true });
    // Chosen while in the other area: no longer theirs to hear about.
    await choose('general', { newDonation: true });
    mail.sent.length = 0;
    mail.messages.length = 0;
    const res = await request(app).post('/api/sadaqah/submit').send({
      donorName: 'Private Person',
      email: 'donor@test.dev',
      phone: '01712345678',
      paymentMethod: 'bkash',
      transactionId: 'ABC1234567',
      amount: 1500,
      transactionDate: new Date().toISOString(),
    });
    expect(res.status).toBe(200);
    expect([...mail.sent].sort()).toEqual(['donor@test.dev', 'sadaqah@test.dev']);
    const [alert] = to('sadaqah@test.dev');
    expect(alert.text).toContain('৳1,500');
    expect(JSON.stringify(alert)).not.toMatch(/Private Person|donor@|ABC1234567/);
  });
});

describe('a sign-in with a new browser (N7)', () => {
  const CHROME = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit Chrome/142.0 Safari/537.36';
  const FIREFOX = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0';
  const now = Math.floor(Date.now() / 1000);
  const open = (uid, agent, authTime) =>
    as(request(app).get('/api/admin/auth/session'), uid, authTime).set('User-Agent', agent);

  test('tells the admin and the Servant once per browser', async () => {
    await Promise.all([open('general', CHROME, now - 90), open('general', CHROME, now - 90)]);
    expect([...mail.sent].sort()).toEqual(['general@test.dev', 'servant@test.dev']);
    expect(to('general@test.dev')[0].text).toContain('Chrome on Windows');
    await open('general', CHROME, now - 60);
    expect(mail.sent).toHaveLength(2);
    await open('general', FIREFOX, now - 30);
    expect(mail.sent).toHaveLength(4);
  });

  test('the Servant hears of their own once', async () => {
    await open('servant', CHROME, now);
    expect(mail.sent).toEqual(['servant@test.dev']);
  });

  test('a mail problem keeps nobody out', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mail.fails = () => true;
    expect((await open('general', CHROME, now)).status).toBe(200);
  });
});
