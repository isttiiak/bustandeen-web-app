import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import KazaUnit from '../src/models/KazaUnit.js';
import SalatDebt from '../src/models/SalatDebt.js';
import ZikrEvent from '../src/models/ZikrEvent.js';
import * as debt from '../src/services/salatDebt.service.js';
import { updatePrayerStatus } from '../src/services/salat.service.js';

// Time audit M19 (the kaza ledger) and M20 (zikr sessions of the counter day).

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};
const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_kaza_ledger' });
  await Promise.all([KazaUnit.init(), SalatDebt.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

async function signIn(uid) {
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  await request(app).post('/api/auth/verify').send({ idToken: token });
  return (r) => r.set('Authorization', `Bearer ${token}`);
}
const owed = async (u) => (await SalatDebt.findOne({ userId: u }))?.owed.fajr ?? 0;
const units = (u, status = 'owed') =>
  KazaUnit.find({ userId: u, prayer: 'fajr', status })
    .sort('missedDate')
    .then((l) => l.map((x) => x.missedDate));
const adjust = (as, body) =>
  as(request(app).patch('/api/salat/debt/adjust')).send({ prayer: 'fajr', ...body });

describe('the kaza ledger (M19)', () => {
  test('a manual +1 has no date of its own and does not take the unit of a real miss', async () => {
    const as = await signIn('ledger-manual');
    await adjust(as, { delta: 1, date: day(0) });
    expect(await units('ledger-manual')).toEqual([]);
    await updatePrayerStatus('ledger-manual', 'fajr', 'missed', day(0));
    expect([await owed('ledger-manual'), await units('ledger-manual')]).toEqual([2, [day(0)]]);
  });

  test('missed, done, missed again: the unit is owed again', async () => {
    const u = 'ledger-again';
    for (const s of ['missed', 'completed', 'missed'])
      await updatePrayerStatus(u, 'fajr', s, day(1));
    expect([await owed(u), await units(u), await units(u, 'paid')]).toEqual([1, [day(1)], []]);
    expect((await KazaUnit.findOne({ userId: u })).paidAt).toBeUndefined();
  });

  test('the same when the sweep finds it missed again', async () => {
    const u = 'ledger-sweep';
    await updatePrayerStatus(u, 'fajr', 'missed', day(1));
    await updatePrayerStatus(u, 'fajr', 'completed', day(1));
    await updatePrayerStatus(u, 'fajr', 'pending', day(1));
    await SalatDebt.updateOne({ userId: u }, { $set: { since: day(3), lastAccrualDate: day(2) } });
    await debt.ensureCaughtUp(u, day(0));
    expect([await owed(u), await units(u)]).toEqual([1, [day(1)]]);
  });

  test('a "made it up" tap pays the oldest one, also when today was missed too', async () => {
    const as = await signIn('ledger-fifo');
    const u = 'ledger-fifo';
    await updatePrayerStatus(u, 'fajr', 'missed', day(3));
    await updatePrayerStatus(u, 'fajr', 'missed', day(0));
    await adjust(as, { delta: -1, date: day(0) });
    expect([await owed(u), await units(u)]).toEqual([1, [day(0)]]);
  });

  test('and a tap on one listed day pays exactly that day', async () => {
    const as = await signIn('ledger-exact');
    const u = 'ledger-exact';
    await updatePrayerStatus(u, 'fajr', 'missed', day(3));
    await updatePrayerStatus(u, 'fajr', 'missed', day(2));
    await adjust(as, { delta: -1, date: day(0), missedDate: day(2) });
    expect(await units(u)).toEqual([day(3)]);
  });

  test('correcting a miss to done pays its own day', async () => {
    const u = 'ledger-correct';
    await updatePrayerStatus(u, 'fajr', 'missed', day(3));
    await updatePrayerStatus(u, 'fajr', 'missed', day(1));
    await updatePrayerStatus(u, 'fajr', 'completed', day(1));
    expect(await units(u)).toEqual([day(3)]);
  });
});

describe('zikr sessions (M20)', () => {
  const at = (s) => Date.parse(s);
  const sessions = (as, q) => as(request(app).get(`/api/zikr/sessions?${q}`));

  test("the sessions of the person's own day, by its moments", async () => {
    const as = await signIn('sess');
    // Fajr mode: 01:00 on the 5th belongs to the 4th. Dhaka.
    for (const [type, iso] of [
      ['a', '2026-11-04T10:00:00+06:00'],
      ['b', '2026-11-05T01:00:00+06:00'],
      ['c', '2026-11-05T10:00:00+06:00'],
    ])
      await ZikrEvent.create({ userId: 'sess', zikrType: type, amount: 3, ts: new Date(iso) });
    const start = at('2026-11-04T04:50:00+06:00');
    const end = at('2026-11-05T04:51:00+06:00');
    const res = await sessions(as, `date=2026-11-04&timezoneOffset=360&start=${start}&end=${end}`);
    expect(res.status).toBe(200);
    expect(res.body.sessions.map((s) => Object.keys(s.perType)[0])).toEqual(['a', 'b']);
    // An old client: the civil day, as before.
    const old = await sessions(as, 'date=2026-11-05&timezoneOffset=360');
    expect(old.body.sessions.map((s) => Object.keys(s.perType)[0])).toEqual(['b', 'c']);
  });

  test.each([
    ['backwards', 'start=2000&end=1000'],
    ['longer than a day can be', `start=0&end=${4 * 86_400_000}`],
    ['half given', 'start=1000'],
  ])('a range that is %s is refused', async (_l, q) => {
    const as = await signIn('sess-bad');
    expect((await sessions(as, `date=2026-11-04&${q}`)).status).toBe(400);
  });
});
