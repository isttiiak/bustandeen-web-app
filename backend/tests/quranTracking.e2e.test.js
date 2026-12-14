import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { randomUUID } from 'node:crypto';
import app from '../src/app.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import { addAyat, advanceKhatam, hasAyah } from '../src/utils/ayahRanges.js';
import QuranLog from '../src/models/QuranLog.js';
import QuranProfile from '../src/models/QuranProfile.js';
import QuranReadingSession from '../src/models/QuranReadingSession.js';

// Fixed calendar days stand in for "today" (see quran.e2e.test.js).
setClientDayBoundForTests(false);

const fakeJwt = (payload) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.`;
};

let mongo;
let n = 0;

beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test' });
  await Promise.all([QuranLog.init(), QuranProfile.init(), QuranReadingSession.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

const DAY = '2026-07-10';

/** A new person per test, with the calls these tests make. */
function person() {
  const uid = `qt${++n}`;
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  const as = (r) => r.set('Authorization', `Bearer ${token}`);
  return {
    uid,
    as,
    read: (body, opId = randomUUID()) =>
      as(request(app).post('/api/quran/read-ayat'))
        .set('X-Client-Op-Id', opId)
        .send({ date: DAY, count: body.ayat?.length ?? 0, ...body }),
    summary: async (today = DAY) =>
      (await as(request(app).get(`/api/quran/summary?today=${today}`))).body,
    profile: (body) => as(request(app).patch('/api/quran/profile')).send(body),
    session: (body) => as(request(app).post('/api/quran/session')).send(body),
    sessions: async (date = DAY) =>
      (await as(request(app).get(`/api/quran/sessions?date=${date}`))).body.sessions,
  };
}

describe('ayah ranges', () => {
  test('adding āyāt merges neighbours and counts only the new ones', () => {
    const a = addAyat([], [3, 4, 5]);
    expect(a).toEqual({ ranges: [3, 5], added: 3 });
    expect(addAyat(a.ranges, [4, 5, 6])).toEqual({ ranges: [3, 6], added: 1 });
    expect(addAyat([3, 5, 9, 9], [7, 8])).toEqual({ ranges: [3, 5, 7, 9], added: 2 });
    expect(addAyat([3, 5, 7, 9], [6, 6])).toEqual({ ranges: [3, 9], added: 1 });
    expect(addAyat([3, 9], [5])).toEqual({ ranges: [3, 9], added: 0 });
    expect(hasAyah([3, 5, 7, 9], 6)).toBe(false);
    expect(hasAyah([3, 5, 7, 9], 7)).toBe(true);
  });

  test('the khatam bookmark crosses only āyāt that were read, in order', () => {
    expect(advanceKhatam(10, [], [10, 11], 6236)).toMatchObject({ bookmark: 12, advanced: 2 });
    // Behind the bookmark: already part of this khatam
    expect(advanceKhatam(10, [], [7, 8, 9], 6236)).toMatchObject({ bookmark: 10, advanced: 0 });
    // Ahead of it: waits for the gap
    const early = advanceKhatam(10, [], [15, 16], 6236);
    expect(early).toMatchObject({ bookmark: 10, ahead: [15, 16], advanced: 0 });
    expect(advanceKhatam(10, early.ahead, [10, 11, 12, 13, 14], 6236)).toMatchObject({
      bookmark: 17,
      ahead: [],
      advanced: 7,
    });
    expect(advanceKhatam(6234, [], [6234, 6235], 6236)).toMatchObject({
      bookmark: 0,
      advanced: 2,
      completed: true,
    });
  });
});

describe('counting āyāt', () => {
  test('in the khatam an āyah behind the bookmark never counts again', async () => {
    const p = person();
    await p.profile({ dailyGoalAyat: 3, currentAyah: 7 + 99 }); // khatam at 2:100
    await p.read({ surah: 2, ayat: [100], track: 'khatam' });
    const res = await p.read({ surah: 2, ayat: [98, 99, 100], track: 'khatam' });
    expect(res.body).toMatchObject({ currentAyah: 7 + 100, todayAyat: 1 });
    // Read ahead of the bookmark: counted once, also when the gap is read
    await p.read({ surah: 2, ayat: [103], track: 'khatam' });
    await p.read({ surah: 2, ayat: [101, 102, 103], track: 'khatam' });
    const s = await p.summary();
    expect(s.todayAyat).toBe(4);
    expect(s.todayByTrack.khatam).toBe(4);
    expect(s.profile.currentAyah).toBe(7 + 103);
  });

  test('a surah read three times in a day counts three times', async () => {
    const p = person();
    const once = { surah: 112, ayat: [1, 2, 3, 4], track: 'read', completedSurah: true };
    for (let i = 0; i < 3; i++) await p.read(once);
    let s = await p.summary();
    expect(s.todayAyat).toBe(12);
    expect(s.todayByTrack.read).toBe(12);
    expect(s.topSurahs).toEqual([{ surah: 112, completions: 3 }]);
    // The same request sent again (its answer was lost) is not a fourth reading
    const op = randomUUID();
    await p.read(once, op);
    await p.read(once, op);
    s = await p.summary();
    expect(s.todayAyat).toBe(16);
  });

  test('listening, reading and the khatam each count the same āyāt', async () => {
    const p = person();
    await p.read({ surah: 1, ayat: [1, 2, 3], track: 'khatam' });
    await p.read({ surah: 1, ayat: [1, 2, 3], track: 'read' });
    await p.read({ surah: 1, ayat: [1, 2, 3, 4, 5], track: 'listen' });
    const s = await p.summary();
    expect(s.todayByTrack).toEqual({ khatam: 3, read: 3, listen: 5 });
    expect(s.todayAyat).toBe(11);
  });

  test('the place to continue from keeps what that reading had covered', async () => {
    const p = person();
    const put = (body) => p.as(request(app).put('/api/quran/resume')).send(body);
    await put({ surah: 2, ayah: 8, reach: [1, 11] });
    let { profile } = await p.summary();
    expect([profile.readerPos['2'], profile.readerReach['2']]).toEqual([8, [1, 11]]);
    await put({ surah: 2, ayah: 20 }); // an older app on another device
    ({ profile } = await p.summary());
    expect([profile.readerPos['2'], profile.readerReach['2']]).toEqual([20, undefined]);
    await put({ surah: 2, ayah: 21, reach: [1, 22] });
    await put({ surah: 2, ayah: 0 });
    ({ profile } = await p.summary());
    expect([profile.readerPos, profile.readerReach]).toEqual([{}, {}]);
    expect((await put({ surah: 2, ayah: 5, reach: [1, 300] })).status).toBe(400);
  });

  test('concurrent khatam batches of the same āyāt count once', async () => {
    const p = person();
    await p.summary(); // the profile exists
    const res = await Promise.all(
      Array.from({ length: 6 }, () => p.read({ surah: 1, ayat: [1, 2, 3], track: 'khatam' }))
    );
    expect(res.map((r) => r.status)).toEqual(Array(6).fill(200));
    const s = await p.summary();
    expect(s.todayAyat).toBe(3);
    expect(s.profile.currentAyah).toBe(3);
    expect(s.todayByTrack.khatam).toBe(3);
  });

  test('an āyah the surah does not have, or no surah, is refused', async () => {
    const p = person();
    expect((await p.read({ surah: 112, ayat: [5], track: 'read' })).status).toBe(400);
    expect((await p.read({ ayat: [1], track: 'read' })).status).toBe(400);
  });

  test('older apps that send only a count keep working, on the right track', async () => {
    const p = person();
    await p.read({ count: 5, surah: 1, advanceKhatm: true });
    await p.read({ count: 4, surah: 112 });
    await p.read({ count: 3 });
    const s = await p.summary();
    expect(s.todayAyat).toBe(12);
    expect(s.todayByTrack).toEqual({ khatam: 5, read: 4, listen: 3 });
    expect(s.profile.currentAyah).toBe(5);
  });
});

describe('khatam has its own numbers', () => {
  test('pace and the finish estimate come from khatam reading only', async () => {
    const p = person();
    await p.read({ surah: 1, ayat: [1, 2, 3, 4], track: 'khatam' });
    await p.read({ surah: 2, ayat: Array.from({ length: 100 }, (_, i) => i + 1), track: 'read' });
    await p.read({ surah: 36, ayat: Array.from({ length: 83 }, (_, i) => i + 1), track: 'listen' });
    let s = await p.summary();
    expect(s.khatam).toEqual({ last30Ayat: 4, activeDays30: 1, pace: 4 });
    expect(s.estDaysToKhatm).toBe(Math.ceil(6232 / 4));
    // Three days later, still within the week: averaged over the days since
    s = await p.summary('2026-07-13');
    expect(s.khatam.pace).toBe(1);
    const range = await p.as(request(app).get(`/api/quran/range?from=2026-07-01&to=2026-07-31`));
    expect(range.body.stats).toMatchObject({ khatamAyat: 4, readAyat: 100, listenAyat: 83 });
    expect(range.body.history[0]).toMatchObject({ units: 187, khatam: 4, read: 100, listen: 83 });
  });

  test('days from before the split stay whole, and give no khatam pace', async () => {
    const p = person();
    await QuranLog.collection.insertOne({ userId: p.uid, date: DAY, ayat: 40, pages: 0 });
    const s = await p.summary();
    expect(s.todayAyat).toBe(40);
    expect(s.streak).toBe(1);
    expect(s.todayByTrack).toEqual({ khatam: 0, read: 0, listen: 0 });
    expect(s.khatam.pace).toBeNull();
    expect(s.estDaysToKhatm).toBeNull();
    await p.read({ surah: 1, ayat: [1], track: 'read' });
    expect((await p.summary()).todayAyat).toBe(41);
  });

  test('offline batches that arrive in the wrong order still move the bookmark', async () => {
    const p = person();
    await p.read({ surah: 2, ayat: [1, 2, 3], track: 'khatam' });
    expect((await p.summary()).profile.currentAyah).toBe(0);
    await p.read({ surah: 1, ayat: [1, 2, 3, 4, 5, 6, 7], track: 'khatam' });
    expect((await p.summary()).profile.currentAyah).toBe(10);
  });

  test('a reset khatam does not jump over āyāt read earlier', async () => {
    const p = person();
    await p.read({ surah: 1, ayat: [2, 3], track: 'khatam' });
    await p.as(request(app).post('/api/quran/khatam/reset'));
    await p.read({ surah: 1, ayat: [1], track: 'khatam' });
    expect((await p.summary()).profile.currentAyah).toBe(1);
  });
});

describe('session history', () => {
  const body = (id, over = {}) => ({
    clientSessionId: id,
    date: DAY,
    startedAt: '2026-07-10T10:00:00.000Z',
    endedAt: '2026-07-10T10:20:00.000Z',
    activeDurationSec: 900,
    ayahCount: 2,
    surahs: [2],
    mode: 'khatam',
    tafsirSec: 720,
    parts: [{ surah: 2, sec: 900, ayat: 2, from: 254, to: 255 }],
    tafsir: [{ surah: 2, ayah: 255, edition: 169, sec: 720 }],
    ...over,
  });

  test('a session says which surah, āyāt and tafsir it held, and for how long', async () => {
    const p = person();
    expect((await p.session(body('sess-detail-1'))).status).toBe(200);
    const [s] = await p.sessions();
    expect(s).toMatchObject({
      id: 'sess-detail-1',
      mode: 'khatam',
      activeDurationSec: 900,
      tafsirSec: 720,
      parts: [{ surah: 2, sec: 900, ayat: 2, from: 254, to: 255 }],
      tafsir: [{ surah: 2, ayah: 255, edition: 169, sec: 720 }],
    });
    const range = await p.as(request(app).get(`/api/quran/range?from=${DAY}&to=${DAY}`));
    expect(range.body.stats).toMatchObject({ readSec: 180, tafsirSec: 720 });
  });

  test('a save queued offline that arrives late never takes time away', async () => {
    const p = person();
    await p.session(body('sess-late-01'));
    await p.session(body('sess-late-01', { activeDurationSec: 60, ayahCount: 0, parts: [] }));
    const [s] = await p.sessions();
    expect(s.activeDurationSec).toBe(900);
    expect(s.parts).toHaveLength(1);
    expect((await QuranLog.findOne({ userId: p.uid, date: DAY })).durationSec).toBe(900);
  });

  test('with details off only the time and the āyah count are stored', async () => {
    const p = person();
    const off = await p.profile({ sessionDetails: false });
    expect(off.status).toBe(200);
    expect((await p.summary()).profile.sessionDetails).toBe(false);
    await p.session(body('sess-private'));
    const raw = await QuranReadingSession.findOne({ userId: p.uid }).lean();
    expect(raw).toMatchObject({ activeDurationSec: 900, ayahCount: 2, tafsirSec: 720 });
    expect([raw.surahs, raw.parts, raw.tafsir]).toEqual([[], [], []]);
  });

  test('clearing details keeps times, totals and other people', async () => {
    const p = person();
    const other = person();
    await p.session(body('sess-clear-01'));
    await other.session(body('sess-clear-02'));
    await p.read({ date: '2026-07-09', surah: 1, ayat: [1, 2], track: 'read' });
    await p.read({ surah: 1, ayat: [1, 2], track: 'read' });
    const res = await p.as(request(app).delete('/api/quran/session-details'));
    expect(res.body).toEqual({ ok: true, sessions: 1 });
    const [s] = await p.sessions();
    expect(s).toMatchObject({ activeDurationSec: 900, tafsirSec: 720, parts: [], tafsir: [] });
    expect((await other.sessions())[0].parts).toHaveLength(1);
    expect((await p.summary()).stats.allTimeUnits).toBe(4);
    expect((await request(app).delete('/api/quran/session-details')).status).toBe(401);
  });
});
