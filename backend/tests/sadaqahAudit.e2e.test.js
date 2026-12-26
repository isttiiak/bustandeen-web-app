// Sadaqah audit 2026-12-24: donor emails in any case, deleted donations, quarter order,
// a thank-you email that fails, and reopening a transaction ID that is live again.
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import Donation, { donorEmailIs } from '../src/models/Donation.js';
import DonationStats from '../src/models/DonationStats.js';

const ADMIN_EMAIL = 'audit-admin@test.dev';
const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const token = fakeJwt({ uid: 'audit-admin-uid', email: ADMIN_EMAIL });
const admin = (method, path) =>
  request(app)[method](`/api/admin/sadaqah${path}`).set('X-Admin-Token', token);

let mongo;
let n = 0;
const donate = (overrides = {}) =>
  Donation.create({
    donorName: 'Amina',
    email: 'Amina@Test.dev',
    phone: '01712345678',
    paymentMethod: 'bkash',
    transactionId: `AUDIT${++n}`,
    amount: 100,
    transactionDate: new Date('2026-12-01'),
    status: 'verified',
    verifiedAt: new Date('2026-12-02'),
    ...overrides,
  });

describe('Sadaqah audit fixes', () => {
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_sadaqah_audit_test' });
    await Donation.init();
    await AdminAccount.create({
      firebaseUid: 'audit-admin-uid',
      email: ADMIN_EMAIL,
      role: 'servant',
      createdBy: 'test-seed',
    });
  });
  afterEach(async () => {
    await Donation.collection.deleteMany({});
    await DonationStats.deleteMany({});
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  test('the thank-you draft finds a donor who typed capitals in their email', async () => {
    await donate();
    await donate({ email: 'amina@test.dev', amount: 50 });
    const res = await admin('post', '/donor-email-draft').send({ email: 'amina@test.dev' });
    expect(res.status).toBe(200);
    expect(res.body.body).toMatch(/^Assalamu Alaikum Amina,/);
    expect(res.body.body).toContain('150 BDT across 2 donations');
  });

  test("the donor's address is not taken from the URL", async () => {
    await donate();
    const inUrl = '/donor-email-draft?email=amina@test.dev';
    expect((await admin('post', inUrl).send({})).status).toBe(400);
    expect((await admin('get', inUrl)).status).toBe(404);
  });

  test('an anonymous donor is greeted without a name', async () => {
    await donate({ donorName: null, isAnonymous: true });
    const res = await admin('post', '/donor-email-draft').send({ email: 'amina@test.dev' });
    expect(res.body.body).toMatch(/^Assalamu Alaikum,\n/);
  });

  test('a thank-you email that did not go out is an error, not a success', async () => {
    // No SMTP in tests, so sendMail returns null exactly as after a failed send.
    const res = await admin('post', '/donor-email-send').send({
      email: 'amina@test.dev',
      subject: 'Thank you',
      body: 'JazakAllahu khayran',
    });
    expect(res.status).toBe(502);
    expect(res.body.ok).toBe(false);
  });

  test('contributors: one person once, and never from a deleted donation', async () => {
    await donate();
    await donate({ email: 'amina@test.dev' });
    await donate({ email: 'gone@test.dev', deletedAt: new Date() });
    const res = await request(app).get('/api/sadaqah/stats');
    expect(res.body.totalContributors).toBe(1);
    expect(await Donation.distinct('email')).not.toContain('gone@test.dev');
  });

  test('the public page lists the newest quarter first, whatever the publishing order', async () => {
    const entry = (quarter) => ({ quarter, received: 1, spent: 1, notes: '', published: true });
    await DonationStats.create({
      _id: 'current',
      quarterlyBreakdown: [entry('2026-Q3'), entry('2026-Q1'), entry('2026-Q4')],
    });
    const res = await request(app).get('/api/sadaqah/stats');
    expect(res.body.quarterlyBreakdown.map((q) => q.quarter)).toEqual([
      '2026-Q4',
      '2026-Q3',
      '2026-Q1',
    ]);
  });

  test('a rejected donation whose transaction ID is live again cannot be reopened', async () => {
    const old = await donate({ transactionId: 'SAMEID1', status: 'rejected' });
    await donate({ transactionId: 'SAMEID1', status: 'pending', verifiedAt: null });
    const res = await admin('patch', `/${old._id}/reopen`);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/submitted again/);
    expect((await Donation.findById(old._id)).status).toBe('rejected');
  });

  test('donorEmailIs treats the address as text, not as a query', async () => {
    await donate();
    expect(await Donation.countDocuments(donorEmailIs(' AMINA@test.dev '))).toBe(1);
    expect(await Donation.countDocuments(donorEmailIs('.*'))).toBe(0);
  });
});
