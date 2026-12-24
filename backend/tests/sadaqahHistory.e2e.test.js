// A signed-in donor's own sadaqah history (v5.210.0): only what they chose to keep,
// only for them, and removable without touching the financial record.
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import Donation from '../src/models/Donation.js';
import User from '../src/models/User.js';

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const bearer = (uid) => `Bearer ${fakeJwt({ uid, email: `${uid}@test.dev` })}`;

let mongo;
let n = 0;
const form = (overrides = {}) => ({
  donorName: 'Amina',
  email: 'amina@test.dev',
  phone: '01712345678',
  paymentMethod: 'bkash',
  transactionId: `HIST${++n}`,
  amount: 300,
  transactionDate: new Date().toISOString().slice(0, 10),
  ...overrides,
});
const submit = (body, auth) => {
  const req = request(app).post('/api/sadaqah/submit');
  if (auth) req.set('Authorization', auth);
  return req.send(body);
};
const mine = (uid) => request(app).get('/api/sadaqah/mine').set('Authorization', bearer(uid));

describe('Sadaqah history', () => {
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_sadaqah_history_test' });
    await Donation.init();
  });
  afterEach(() => Donation.collection.deleteMany({}));
  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  test('a signed-in donor who asks for it sees the donation in their history', async () => {
    const res = await submit(form({ saveToHistory: true }), bearer('amina'));
    expect(res.status).toBe(200);
    expect(res.body.savedToHistory).toBe(true);
    const list = await mine('amina');
    expect(list.body.donations).toHaveLength(1);
    expect(list.body.donations[0]).toMatchObject({ amount: 300, status: 'pending' });
    expect(list.body.totalVerified).toBe(0);
    // Nothing the page does not need.
    for (const key of ['email', 'phone', 'userId', 'verifiedBy', 'ipAddress']) {
      expect(list.body.donations[0]).not.toHaveProperty(key);
    }
  });

  test('a signed-in donor who does not ask is never linked', async () => {
    const res = await submit(form(), bearer('amina'));
    expect(res.body.savedToHistory).toBe(false);
    expect((await Donation.findById(res.body.id)).userId).toBeNull();
    expect((await mine('amina')).body.donations).toEqual([]);
  });

  test.each([
    ['no sign-in', undefined],
    ['a broken token', 'Bearer nonsense'],
  ])('with %s the donation is still saved, only not in a history', async (_name, auth) => {
    const res = await submit(form({ saveToHistory: true }), auth);
    expect(res.status).toBe(200);
    expect(res.body.savedToHistory).toBe(false);
    expect((await Donation.findById(res.body.id)).userId).toBeNull();
  });

  test('a disabled account is not linked either', async () => {
    await User.create({ uid: 'blocked', email: 'blocked@test.dev', disabled: true });
    const res = await submit(form({ saveToHistory: true }), bearer('blocked'));
    expect(res.body.savedToHistory).toBe(false);
  });

  test('the form cannot name an account itself', async () => {
    const res = await submit(form({ userId: 'amina' }));
    expect((await Donation.findById(res.body.id)).userId).toBeNull();
  });

  test('nobody sees, downloads or removes another donor’s records', async () => {
    const { body } = await submit(form({ saveToHistory: true }), bearer('amina'));
    await Donation.updateOne(
      { _id: body.id },
      { $set: { status: 'verified', verifiedAt: new Date() } }
    );
    expect((await mine('other')).body.donations).toEqual([]);
    const receipt = (uid) =>
      request(app).get(`/api/sadaqah/mine/${body.id}/receipt`).set('Authorization', bearer(uid));
    const remove = (uid) =>
      request(app).delete(`/api/sadaqah/mine/${body.id}`).set('Authorization', bearer(uid));
    expect((await receipt('other')).status).toBe(404);
    expect((await remove('other')).status).toBe(404);
    expect((await request(app).get('/api/sadaqah/mine')).status).toBe(401);

    const own = await receipt('amina');
    expect(own.status).toBe(200);
    expect(own.headers['content-type']).toMatch(/application\/pdf/);
    expect((await mine('amina')).body.totalVerified).toBe(300);
  });

  test('a donation still being checked has no receipt', async () => {
    const { body } = await submit(form({ saveToHistory: true }), bearer('amina'));
    const res = await request(app)
      .get(`/api/sadaqah/mine/${body.id}/receipt`)
      .set('Authorization', bearer('amina'));
    expect(res.status).toBe(409);
  });

  test('removing it from the history unlinks it and keeps the record', async () => {
    const { body } = await submit(form({ saveToHistory: true }), bearer('amina'));
    const before = await Donation.findById(body.id).lean();
    const res = await request(app)
      .delete(`/api/sadaqah/mine/${body.id}`)
      .set('Authorization', bearer('amina'));
    expect(res.status).toBe(200);
    expect((await mine('amina')).body.donations).toEqual([]);
    const after = await Donation.findById(body.id).lean();
    expect({ ...after, updatedAt: null }).toEqual({ ...before, userId: null, updatedAt: null });
  });
});
