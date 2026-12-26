import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import MoonSighting from '../src/models/MoonSighting.js';
import User from '../src/models/User.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

// T4.1 (FEAT-03, FIQH-02): national month-start moon-sighting records
// (general admins, audit-logged, public read; validated against Umm al-Qura
// and the neighbouring months) and the user's own Hijri offset winning over
// them: legacy accounts keep a non-zero offset as their own choice.
// Umm al-Qura 1448: 1 Ramadan = 8 Feb 2027, 1 Shawwal = 9 Mar 2027.

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};

const SERVANT = 'servant@moon-test.dev';
const ANSAR = 'ansar@moon-test.dev';
let mongo;
let servantToken;
let ansarToken;

const asServant = (r) => r.set('x-admin-token', servantToken);
const asAnsar = (r) => r.set('x-admin-token', ansarToken);
const sadaqahAnsarToken = (() => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ uid: 'sadaqah-ansar-uid' })).toString('base64url');
  return `${header}.${body}.`;
})();
const asSadaqahAnsar = (r) => r.set('x-admin-token', sadaqahAnsarToken);
const userTok = (uid) => fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
const asUser = (uid) => (r) => r.set('Authorization', `Bearer ${userTok(uid)}`);

const BD = {
  country: 'BD',
  hijriYear: 1448,
  hijriMonth: 9,
  startDate: '2027-02-09',
  note: 'National Moon Sighting Committee: Ramadan begins one day after Saudi Arabia.',
};

describe('Moon-sighting overrides (T4.1)', () => {
  beforeAll(async () => {
    process.env.DEV_AUTH_BYPASS = '1';
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_moon' });
    await AdminAccount.create({
      firebaseUid: 'servant-uid',
      email: SERVANT,
      role: 'servant',
      createdBy: 'test-seed',
    });
    await AdminAccount.create({
      firebaseUid: 'ansar-uid',
      email: ANSAR,
      role: 'ansar',
      ansarDomain: 'general',
      createdBy: 'test-seed',
    });
    await AdminAccount.create({
      firebaseUid: 'sadaqah-ansar-uid',
      email: 'sadaqah@moon-test.dev',
      role: 'ansar',
      ansarDomain: 'sadaqah',
      createdBy: 'test-seed',
    });
    servantToken = fakeJwt({ uid: 'servant-uid', email: SERVANT });
    ansarToken = fakeJwt({ uid: 'ansar-uid', email: ANSAR });
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase().catch(() => {});
      await mongoose.disconnect().catch(() => {});
    }
    if (mongo) await mongo.stop();
  });

  test('the public list starts empty and needs no sign-in', async () => {
    const res = await request(app).get('/api/calendar/moon-sighting');
    expect(res.status).toBe(200);
    expect(res.body.records).toEqual([]);
    expect(res.headers['cache-control']).toBe('public, max-age=240');
  });

  test('the sadaqah Ansar cannot add a record, and nobody signed out can', async () => {
    expect((await request(app).post('/api/admin/moon-sighting').send(BD)).status).toBe(401);
    const sadaqah = await asSadaqahAnsar(request(app).post('/api/admin/moon-sighting')).send(BD);
    expect(sadaqah.status).toBe(403);
    const list = await asSadaqahAnsar(request(app).get('/api/admin/moon-sighting'));
    expect(list.status).toBe(403);
    expect(await AdminAuditLog.countDocuments({ action: /moonSighting/ })).toBe(0);
  });

  test('input is validated: code, date, month, https source, no extra fields', async () => {
    for (const bad of [
      { ...BD, country: 'Bangladesh' },
      { ...BD, startDate: '9 Feb 2027' },
      { ...BD, hijriMonth: 13 },
      { ...BD, hijriMonth: 8.5 },
      { ...BD, offset: -1 },
      // 3 days from Umm al-Qura's 1 Ramadan, or the wrong month for the date
      { ...BD, startDate: '2027-02-11' },
      { ...BD, hijriMonth: 10 },
      { ...BD, note: '' },
      { ...BD, sourceUrl: 'http://example.com' },
      { ...BD, createdBy: 'someone' },
    ]) {
      const res = await asServant(request(app).post('/api/admin/moon-sighting')).send(bad);
      expect(res.status).toBe(400);
    }
  });

  let recordId;
  test('a Servant adds a record: audit-logged and public', async () => {
    const res = await asServant(request(app).post('/api/admin/moon-sighting')).send({
      ...BD,
      sourceUrl: 'https://example.com/announcement',
    });
    expect(res.status).toBe(201);
    recordId = res.body.record._id;
    expect(res.body.record.createdBy).toBe(SERVANT);

    const log = await AdminAuditLog.findOne({ action: 'moonSighting.create' });
    expect(log.actorEmail).toBe(SERVANT);
    expect(log.targetId).toBe(recordId);
    expect(log.metadata).toEqual({
      country: 'BD',
      hijriYear: 1448,
      hijriMonth: 9,
      startDate: '2027-02-09',
    });

    const pub = await request(app).get('/api/calendar/moon-sighting');
    expect(pub.body.records).toEqual([
      {
        id: recordId,
        country: 'BD',
        hijriYear: 1448,
        hijriMonth: 9,
        startDate: '2027-02-09',
        // For older app builds: the shift from the day before the late start
        effectiveFrom: '2027-02-08',
        offset: -1,
        note: BD.note,
        sourceUrl: 'https://example.com/announcement',
      },
    ]);
    // Who added it stays in the admin view only
    expect(JSON.stringify(pub.body)).not.toContain(SERVANT);
  });

  test('one record per month, and months of 29 or 30 days only', async () => {
    const dup = await asServant(request(app).post('/api/admin/moon-sighting')).send(BD);
    expect(dup.status).toBe(409);
    // Shawwal two days after Umm al-Qura's: Ramadan of 30 days is fine...
    const shawwal = { ...BD, hijriMonth: 10, startDate: '2027-03-11', note: 'Eid on 11 March.' };
    // ...but 28 days is not (31 would start 12 Mar, 3 days from Umm al-Qura)
    for (const startDate of ['2027-03-09']) {
      const bad = await asServant(request(app).post('/api/admin/moon-sighting')).send({
        ...shawwal,
        startDate,
      });
      expect(bad.status).toBe(400);
      expect(bad.body.error).toMatch(/29 or 30 days/);
    }
    const ok = await asServant(request(app).post('/api/admin/moon-sighting')).send(shawwal);
    expect(ok.status).toBe(201);
    const pub = await request(app).get('/api/calendar/moon-sighting');
    const eid = pub.body.records.find((r) => r.hijriMonth === 10);
    // Two days late: older builds can only shift one day
    expect(eid).toMatchObject({ startDate: '2027-03-11', effectiveFrom: '2027-03-10', offset: -1 });
    // A Sha'ban record that would make Ramadan 31 days is refused too
    const shaban = await asServant(request(app).post('/api/admin/moon-sighting')).send({
      ...BD,
      hijriMonth: 8,
      startDate: '2027-01-09',
      note: "Sha'ban began 9 January.",
    });
    expect(shaban.status).toBe(400);
    await asServant(
      request(app).patch(`/api/admin/moon-sighting/${ok.body.record._id}/deactivate`)
    );
  });

  test('changing a date: one step, the old record kept, the rules still apply (step 4)', async () => {
    const post = (body) => asAnsar(request(app).post('/api/admin/moon-sighting')).send(body);
    const PK = { ...BD, country: 'PK', sourceUrl: 'https://example.com/first' };
    const first = (await post(PK)).body.record;
    const next = { ...PK, hijriMonth: 10, startDate: '2027-03-10', note: 'Eid on 10 March.' };
    expect((await post(next)).status).toBe(201);

    // Shawwal is entered, so Ramadan cannot become 31 days long; nothing changes.
    const wrong = await post({ ...PK, startDate: '2027-02-07', replaces: first._id });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error).toMatch(/29 or 30 days/);
    expect((await post({ ...PK, replaces: 'x' })).status).toBe(400);

    const { sourceUrl: _, ...noSource } = PK;
    const change = {
      ...noSource,
      startDate: '2027-02-08',
      note: 'Corrected.',
      replaces: first._id,
    };
    const res = await post(change);
    expect(res.status).toBe(201);
    expect(res.body.record).toMatchObject({
      startDate: '2027-02-08',
      note: 'Corrected.',
      createdBy: ANSAR,
      active: true,
    });
    expect(res.body.record.sourceUrl).toBeUndefined();

    const all = (await asAnsar(request(app).get('/api/admin/moon-sighting'))).body.records;
    const ramadan = all.filter((r) => r.country === 'PK' && r.hijriMonth === 9);
    expect(ramadan.filter((r) => r.active)).toHaveLength(1);
    expect(ramadan.find((r) => !r.active)).toMatchObject({
      startDate: '2027-02-09',
      sourceUrl: 'https://example.com/first',
      createdAt: first.createdAt,
      deactivatedBy: ANSAR,
    });
    const logged = await AdminAuditLog.findOne({ action: 'moonSighting.replace' });
    expect(logged.metadata).toMatchObject({ country: 'PK', startDate: '2027-02-08' });

    // A page that is out of date: the month's record is another one, or gone.
    const stale = await post({ ...change, replaces: 'a'.repeat(24) });
    expect(stale.status).toBe(409);
    const none = await post({ ...change, hijriMonth: 8, startDate: '2027-01-09' });
    expect(none.status).toBe(409);

    // Two changes at the same time: one is saved, and no extra copy is kept.
    const both = await Promise.all([
      post({ ...change, startDate: '2027-02-09' }),
      post({ ...change, note: 'Corrected again.' }),
    ]);
    const saved = both.filter((r) => r.status === 201).length;
    expect(saved).toBeGreaterThanOrEqual(1);
    expect(both.every((r) => [201, 409].includes(r.status))).toBe(true);
    const after = (await asAnsar(request(app).get('/api/admin/moon-sighting'))).body.records;
    const now = after.filter((r) => r.country === 'PK' && r.hijriMonth === 9);
    expect(now.filter((r) => r.active)).toHaveLength(1);
    expect(now.filter((r) => !r.active)).toHaveLength(1 + saved);

    await MoonSighting.deleteMany({ country: 'PK' });
    await AdminAuditLog.deleteMany({ actorEmail: ANSAR });
  });

  test('deactivating hides it publicly but keeps it, audited', async () => {
    const sadaqah = await asSadaqahAnsar(
      request(app).patch(`/api/admin/moon-sighting/${recordId}/deactivate`)
    );
    expect(sadaqah.status).toBe(403);

    const res = await asServant(
      request(app).patch(`/api/admin/moon-sighting/${recordId}/deactivate`)
    );
    expect(res.status).toBe(200);
    expect(res.body.record.active).toBe(false);
    expect((await request(app).get('/api/calendar/moon-sighting')).body.records).toEqual([]);

    const admin = await asServant(request(app).get('/api/admin/moon-sighting'));
    const mine = admin.body.records.find((r) => r._id === recordId);
    expect(mine.deactivatedBy).toBe(SERVANT);
    expect(
      await AdminAuditLog.countDocuments({ action: 'moonSighting.deactivate', targetId: recordId })
    ).toBe(1);

    const again = await asServant(
      request(app).patch(`/api/admin/moon-sighting/${recordId}/deactivate`)
    );
    expect(again.status).toBe(404);

    // Deactivated, the month can be recorded again
    const readd = await asServant(request(app).post('/api/admin/moon-sighting')).send(BD);
    expect(readd.status).toBe(201);
    await asServant(
      request(app).patch(`/api/admin/moon-sighting/${readd.body.record._id}/deactivate`)
    );
  });

  test('legacy accounts: a non-zero offset stays their own, zero follows the country', async () => {
    for (const uid of ['legacyMinus', 'legacyZero']) {
      await request(app)
        .post('/api/auth/verify')
        .send({ idToken: userTok(uid) });
    }
    // Exactly as stored before T4.1: an offset, no hijriOffsetSet flag
    await User.collection.updateOne({ uid: 'legacyMinus' }, { $set: { hijriOffset: -1 } });
    await User.collection.updateOne({ uid: 'legacyZero' }, { $set: { hijriOffset: 0 } });
    const before = await User.collection
      .find({ uid: { $in: ['legacyMinus', 'legacyZero'] } })
      .toArray();
    expect(before.every((u) => u.hijriOffsetSet === undefined)).toBe(true);

    const minus = await request(app)
      .post('/api/auth/verify')
      .send({ idToken: userTok('legacyMinus') });
    expect(minus.body.user.hijriOffset).toBe(-1);
    expect(minus.body.user.hijriManual).toBe(true);
    const zero = await asUser('legacyZero')(request(app).get('/api/user/me'));
    expect(zero.body.user.hijriOffset).toBe(0);
    expect(zero.body.user.hijriManual).toBe(false);

    // Reading never rewrites the stored values
    const after = await User.collection
      .find({ uid: { $in: ['legacyMinus', 'legacyZero'] } })
      .toArray();
    for (const u of after) {
      const b = before.find((x) => x.uid === u.uid);
      expect(u.hijriOffset).toBe(b.hijriOffset);
      expect(u.hijriOffsetSet).toBeUndefined();
    }
  });

  test('choosing an offset (even 0) is manual; null switches back to Automatic', async () => {
    const zero = await asUser('legacyZero')(request(app).patch('/api/user/me')).send({
      hijriOffset: 0,
    });
    expect(zero.body.user.hijriManual).toBe(true);

    const plus = await asUser('legacyZero')(request(app).patch('/api/user/me')).send({
      hijriOffset: 1,
    });
    expect(plus.body.user).toMatchObject({ hijriOffset: 1, hijriManual: true });

    const auto = await asUser('legacyZero')(request(app).patch('/api/user/me')).send({
      hijriOffset: null,
    });
    expect(auto.body.user).toMatchObject({ hijriOffset: 0, hijriManual: false });
    const doc = await User.findOne({ uid: 'legacyZero' });
    expect(doc.hijriOffsetSet).toBe(false);

    for (const hijriOffset of [3, -3, 1.5]) {
      const bad = await asUser('legacyZero')(request(app).patch('/api/user/me')).send({
        hijriOffset,
      });
      expect(bad.status).toBe(400);
    }
  });

  test('two days either way is saved, and reading it never rewrites it (D42)', async () => {
    for (const hijriOffset of [-2, 2]) {
      const res = await asUser('legacyZero')(request(app).patch('/api/user/me')).send({
        hijriOffset,
      });
      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({ hijriOffset, hijriManual: true });
    }
    await request(app)
      .post('/api/auth/verify')
      .send({ idToken: userTok('legacyZero') });
    await asUser('legacyZero')(request(app).get('/api/user/me'));
    // An older client that shows 2 as 0 saves its other settings without touching the choice
    await asUser('legacyZero')(request(app).patch('/api/user/me')).send({ dayStartMode: 'fajr' });
    const doc = await User.findOne({ uid: 'legacyZero' });
    expect(doc.hijriOffset).toBe(2);
    expect(doc.hijriOffsetSet).toBe(true);
  });

  test('the general Ansar can add and withdraw a record too, both audited (U8)', async () => {
    const add = await asAnsar(request(app).post('/api/admin/moon-sighting')).send({
      ...BD,
      country: 'PK',
      hijriMonth: 10,
      startDate: '2027-03-10',
      note: 'Ruet-e-Hilal: Shawwal moon seen tonight.',
    });
    expect(add.status).toBe(201);
    const id = add.body.record._id;
    expect(id).toBeTruthy();

    const off = await asAnsar(request(app).patch(`/api/admin/moon-sighting/${id}/deactivate`));
    expect(off.status).toBe(200);

    const logged = await AdminAuditLog.find({ actorEmail: ANSAR, action: /moonSighting/ });
    expect(logged.map((e) => e.action).sort()).toEqual([
      'moonSighting.create',
      'moonSighting.deactivate',
    ]);
    // R9a (decision D): each entry names the actor by uid and role too.
    for (const e of logged) {
      expect(e.actorUid).toBe('ansar-uid');
      expect(e.actorRole).toBe('ansar');
    }
  });

  test('a non-admin is refused both actions and nothing is logged (R9a)', async () => {
    const before = await AdminAuditLog.countDocuments({ action: /moonSighting/ });
    const add = await request(app).post('/api/admin/moon-sighting').send(BD);
    expect([401, 403]).toContain(add.status);
    const off = await request(app).patch(`/api/admin/moon-sighting/${recordId}/deactivate`);
    expect([401, 403]).toContain(off.status);
    // A regular app account's token is not an admin token.
    const user = await asUser('legacyZero')(request(app).post('/api/admin/moon-sighting')).send(BD);
    expect([401, 403]).toContain(user.status);
    expect(await AdminAuditLog.countDocuments({ action: /moonSighting/ })).toBe(before);
  });
});
