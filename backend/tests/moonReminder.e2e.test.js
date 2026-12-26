import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { stubMail } from './support/stubMail.js';

// Step 4 of the Hijri date plan: the evening emails that ask an admin for the
// committee's announcement. Records are fixtures, not real decisions. Times are
// Bangladesh's; Vercel calls a job at any minute within its hour.

const mail = stubMail();
const SECRET = 'y'.repeat(24);
let app, runMoonReminder, runAdminMorning, mongo;
const m = {};

/** The jobs as Vercel runs them: 19:xx, 21:xx and 08:xx in Bangladesh. */
const evening = (day) => runMoonReminder('evening', new Date(`${day}T19:40:00+06:00`));
const night = (day) => runMoonReminder('night', new Date(`${day}T21:59:00+06:00`));
const morning = (day) => runAdminMorning(new Date(`${day}T08:20:00+06:00`));
const took = () => {
  const out = mail.messages.map((x) => ({ to: x.to, subject: x.subject, text: x.text }));
  mail.sent.length = 0;
  mail.messages.length = 0;
  return out;
};
const moonMail = () => took().filter((x) => /Moon sighting tonight|Still needed/.test(x.subject));
const record = (hijriMonth, startDate) =>
  m.MoonSighting.create({
    country: 'BD',
    hijriYear: 1448,
    hijriMonth,
    startDate,
    note: 'Fixture',
    createdBy: 's',
  });
const TEAM = ['general@test.dev', 'servant@test.dev'];
const who = (mails) => mails.map((x) => x.to).sort();

beforeAll(async () => {
  app = (await import('../src/app.js')).default;
  ({ runMoonReminder } = await import('../src/services/moonReminder.service.js'));
  ({ runAdminMorning } = await import('../src/services/adminMorning.service.js'));
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_moon_reminder' });
  for (const name of ['AdminAccount', 'CronRun', 'MoonSighting', 'Donation'])
    m[name] = (await import(`../src/models/${name}.js`)).default;
});
beforeEach(async () => {
  took();
  mail.fails = () => false;
  await Promise.all(Object.values(m).map((model) => model.deleteMany({})));
  // Raw: accounts from before the reminder have no field for it.
  await m.AdminAccount.collection.insertMany(
    [
      { firebaseUid: 'servant', role: 'servant', ansarDomain: null, active: true },
      { firebaseUid: 'general', role: 'ansar', ansarDomain: 'general', active: true },
      { firebaseUid: 'sadaqah', role: 'ansar', ansarDomain: 'sadaqah', active: true },
      { firebaseUid: 'gone', role: 'servant', ansarDomain: null, active: false },
    ].map((a) => ({ ...a, email: `${a.firebaseUid}@test.dev`, createdBy: 's' }))
  );
});
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

describe('an ordinary month: one email, on the evening of the 29th', () => {
  beforeEach(() => record(7, '2026-12-11')); // 29 Rajab = 8 January

  test('only that evening, to those who can enter it, with the two dates', async () => {
    for (const day of ['2027-01-06', '2027-01-07', '2027-01-09', '2027-01-10', '2027-01-20'])
      expect(await evening(day)).toEqual({ ok: true, detail: 'No reminder was due' });
    await night('2027-01-08');
    expect(took()).toEqual([]);

    expect(await evening('2027-01-08')).toMatchObject({ ok: true });
    const mails = took();
    expect(who(mails)).toEqual(TEAM);
    expect(mails[0].subject).toBe("Moon sighting tonight: Sha'ban 1448");
    expect(mails[0].text).toContain('Today is 29 Rajab in Bangladesh.');
    expect(mails[0].text).toContain('Saturday 9 January 2027 (Rajab has 29 days)');
    expect(mails[0].text).toContain('Sunday 10 January 2027 (Rajab has 30 days)');
    expect(mails[0].text).toContain('/admin/moon-sighting');
  });

  test('not to an admin who turned the daily email off', async () => {
    await m.AdminAccount.updateOne(
      { firebaseUid: 'servant' },
      { $set: { emailChoices: { digest: false } } }
    );
    await evening('2027-01-08');
    expect(who(took())).toEqual(['general@test.dev']);
  });

  test('not when the month is already entered', async () => {
    await record(8, '2027-01-09');
    await evening('2027-01-08');
    expect(took()).toEqual([]);
  });
});

describe('Shawwal: until it is entered', () => {
  beforeEach(() => record(9, '2027-02-09')); // 29 Ramadan = 9 March

  test('19:00, 21:00, then every morning and evening, also past day 32', async () => {
    await evening('2027-03-09');
    let mails = moonMail();
    expect(who(mails)).toEqual(TEAM);
    expect(mails[0].subject).toBe('Moon sighting tonight: Shawwal 1448');
    await night('2027-03-09');
    mails = moonMail();
    expect(mails[0].subject).toBe('Still needed: the first day of Shawwal 1448');
    expect(mails[0].text).toContain('Wednesday 10 March 2027 (Ramadan has 29 days)');
    expect(mails[0].text).toContain('Thursday 11 March 2027 (Ramadan has 30 days)');
    expect(mails[0].text).toContain('whether tomorrow is Eid or the 30th fast');
    await morning('2027-03-10');
    mails = moonMail();
    expect(who(mails)).toEqual(TEAM);
    expect(mails[0].text).toContain('whether today is Eid or the 30th fast');
    await night('2027-03-10');
    expect(moonMail()).toEqual([]);

    for (const day of ['2027-03-11', '2027-03-12', '2027-03-13', '2027-03-20', '2027-04-02']) {
      await morning(day);
      await evening(day);
      mails = moonMail();
      expect([day, mails.length]).toEqual([day, 4]);
      for (const { text } of mails) expect(text).toContain('only an estimate');
    }
    await record(10, '2027-03-11');
    await evening('2027-04-03');
    await morning('2027-04-04');
    expect(moonMail()).toEqual([]);
  });

  test('the morning of the 29th is still the daily email, and later it does not say it twice', async () => {
    await morning('2027-03-09');
    let mails = took();
    expect(mails.filter((x) => /Still needed/.test(x.subject))).toEqual([]);
    expect(mails.some((x) => /Shawwal 1448 is next/.test(x.text))).toBe(true);
    await m.Donation.collection.insertOne({
      transactionId: 'T1',
      amount: 5,
      status: 'pending',
      createdAt: new Date('2027-03-10T00:00:00Z'),
    });
    await morning('2027-03-10');
    mails = took();
    const waiting = mails.filter((x) => /Waiting for you/.test(x.subject));
    expect(waiting).toHaveLength(2);
    for (const { text } of waiting) expect(text).not.toMatch(/Moon sighting/);
  });

  test('also to an admin who turned the daily email off, never to the others', async () => {
    await m.AdminAccount.updateMany({}, { $set: { emailChoices: { digest: false } } });
    await evening('2027-03-09');
    expect(who(moonMail())).toEqual(TEAM);
    await morning('2027-03-10');
    expect(who(moonMail())).toEqual(TEAM);
  });

  test('one email per admin per slot when Vercel calls twice; a failed one is tried again', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mail.fails = (address) => address === 'general@test.dev';
    expect(await evening('2027-03-09')).toMatchObject({ ok: false });
    mail.fails = () => false;
    await Promise.all([evening('2027-03-09'), evening('2027-03-09')]);
    expect(who(moonMail())).toEqual(TEAM);
    await Promise.all([night('2027-03-09'), night('2027-03-09')]);
    expect(who(moonMail())).toEqual(TEAM);
  });

  test('a record entered between 19:00 and 21:00 stops the second email', async () => {
    await evening('2027-03-09');
    took();
    await record(10, '2027-03-10');
    await night('2027-03-09');
    await morning('2027-03-10');
    expect(moonMail()).toEqual([]);
  });
});

test('the month before was never entered: no dates are guessed', async () => {
  await record(7, '2026-12-11'); // Sha'ban missing; by the estimate 29 Sha'ban = 7 February
  await evening('2027-02-07');
  const [first] = moonMail();
  expect(first.subject).toBe('Moon sighting tonight: Ramadan 1448');
  expect(first.text).toContain("By our estimate, today is 29 Sha'ban in Bangladesh.");
  expect(first.text).toContain("Sha'ban was not entered, so the two possible dates cannot be");
  expect(first.text).not.toMatch(/2027/);
});

test('both jobs need the cron secret and record their run', async () => {
  const env = process.env.CRON_SECRET;
  process.env.CRON_SECRET = SECRET;
  jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    for (const job of ['moon-evening', 'moon-night']) {
      const url = `/api/cron/${job}`;
      expect((await request(app).get(url)).status).toBe(401);
      expect(await m.CronRun.findById(job)).toBeNull();
      const res = await request(app).get(url).set('Authorization', `Bearer ${SECRET}`);
      expect(res.status).toBe(200);
      expect(await m.CronRun.findById(job).lean()).toMatchObject({ ok: true });
    }
  } finally {
    if (env === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = env;
  }
});
