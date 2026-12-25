import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import HifzEntry from '../src/models/HifzEntry.js';
import HifzLog from '../src/models/HifzLog.js';
import QuranProfile from '../src/models/QuranProfile.js';

// App task P6-05: the Android app queues writes offline and may send one again (the answer was
// lost) or days later. A bookmark write can name the state it wants, and a hifz write keeps the
// day it was made on.

const fakeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.`;
};

let mongo;
beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_offline_safe' });
  await Promise.all([QuranProfile.init(), HifzEntry.init(), HifzLog.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

let n = 0;
function newUser() {
  const uid = `os${++n}`;
  const token = fakeJwt({ uid, email: `${uid}@test.dev` });
  const as = (r) => r.set('Authorization', `Bearer ${token}`);
  return { uid, post: (path, body) => as(request(app).post(path)).send(body), as };
}
const utcDay = (offset = 0) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

const KINDS = [
  {
    path: '/api/quran/bookmark',
    list: 'bookmarks',
    a: { surah: 2, ayah: 255 },
    b: { surah: 18, ayah: 10 },
    stored: (x) => x,
  },
  {
    path: '/api/quran/dua-bookmark',
    list: 'savedDuas',
    a: { duaId: 'dua-yunus' },
    b: { duaId: 'dua-musa' },
    stored: (x) => x.duaId,
  },
];

describe.each(KINDS)('$path with `saved`', ({ path, list, a, b, stored }) => {
  test('saved: true twice stays saved, once', async () => {
    const u = newUser();
    for (let i = 0; i < 2; i += 1) {
      const res = await u.post(path, { ...a, saved: true });
      expect(res.status).toBe(200);
      expect(res.body[list]).toEqual([stored(a)]);
    }
  });

  test('saved: false twice stays removed and leaves the others', async () => {
    const u = newUser();
    await u.post(path, { ...a, saved: true });
    await u.post(path, { ...b, saved: true });
    for (let i = 0; i < 2; i += 1) {
      const res = await u.post(path, { ...a, saved: false });
      expect(res.status).toBe(200);
      expect(res.body[list]).toEqual([stored(b)]);
    }
  });

  test('repeating a write does not reorder the list', async () => {
    const u = newUser();
    await u.post(path, { ...a, saved: true });
    const before = (await u.post(path, { ...b, saved: true })).body[list];
    expect((await u.post(path, { ...a, saved: true })).body[list]).toEqual(before);
  });

  test('the same write several times at once is stored once', async () => {
    const u = newUser();
    await u.post(path, { ...b, saved: true });
    const all = await Promise.all(
      Array.from({ length: 6 }, () => u.post(path, { ...a, saved: true }))
    );
    expect(all.map((r) => r.status)).toEqual(Array(6).fill(200));
    const profile = await QuranProfile.findOne({ userId: u.uid }).lean();
    expect(profile[list]).toHaveLength(2);
  });

  test('without the field it still flips, also after a write that had it', async () => {
    const u = newUser();
    expect((await u.post(path, a)).body[list]).toEqual([stored(a)]);
    expect((await u.post(path, a)).body[list]).toEqual([]);
    await u.post(path, { ...a, saved: true });
    expect((await u.post(path, a)).body[list]).toEqual([]);
  });

  test('a `saved` that is not true or false is refused', async () => {
    const u = newUser();
    expect((await u.post(path, { ...a, saved: 'yes' })).status).toBe(400);
  });
});

// Different entries by index (the numbers only need to be distinct)
const fill = (count) => Array.from({ length: count }, (_, i) => i);
const AYAT = (count) =>
  fill(count).map((i) => ({ surah: 2 + Math.floor(i / 150), ayah: (i % 150) + 1 }));
const DUAS = (count) => fill(count).map((i) => `dua-${i}`);

describe.each([
  ['/api/quran/bookmark', 'bookmarks', AYAT, { surah: 114, ayah: 1 }, (x) => x],
  ['/api/quran/dua-bookmark', 'savedDuas', DUAS, { duaId: 'dua-new' }, (x) => ({ duaId: x })],
])('the limit of 500 on %s', (path, list, make, fresh, asBody) => {
  const seeded = async (count) => {
    const u = newUser();
    await QuranProfile.create({ userId: u.uid, [list]: make(count) });
    return u;
  };
  const stored = async (u) => (await QuranProfile.findOne({ userId: u.uid }).lean())[list];

  test.each([[{}], [{ saved: true }]])('sent with %j: the 101st keeps the others', async (f) => {
    const u = await seeded(100);
    const res = await u.post(path, { ...fresh, ...f });
    expect(res.status).toBe(200);
    expect(res.body[list]).toHaveLength(101);
    expect(res.body[list]).toEqual(expect.arrayContaining(make(100)));
  });

  test.each([[{}], [{ saved: true }]])(
    'sent with %j: the 500th is saved, the 501st is refused and nothing is lost',
    async (f) => {
      const u = await seeded(499);
      expect((await u.post(path, { ...fresh, ...f })).status).toBe(200);
      const full = await stored(u);
      expect(full).toHaveLength(500);
      const extra = path.includes('dua') ? { duaId: 'dua-extra' } : { surah: 113, ayah: 1 };
      const res = await u.post(path, { ...extra, ...f });
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ ok: false, code: 'bookmark_limit_reached' });
      expect(await stored(u)).toEqual(full);
    }
  );

  test('a full list still accepts a repeat, and a removal makes room', async () => {
    const u = await seeded(500);
    const first = asBody(make(1)[0]);
    expect((await u.post(path, { ...first, saved: true })).status).toBe(200);
    expect((await u.post(path, { ...first, saved: false })).body[list]).toHaveLength(499);
    expect((await u.post(path, { ...fresh, saved: true })).body[list]).toHaveLength(500);
  });
});

describe('hifz writes sent days later', () => {
  const FIVE_BACK = utcDay(-5);

  test('a review from 5 days back is accepted and scheduled from that day', async () => {
    const u = newUser();
    const add = await u.post('/api/hifz/entries', { surah: 1, ayah: 1, date: FIVE_BACK });
    expect(add.status).toBe(200);
    expect(add.body.entry.dueDate).toBe(FIVE_BACK);

    const review = { surah: 1, ayah: 1, result: 'easy' };
    const first = await u.post('/api/hifz/review', { ...review, date: FIVE_BACK });
    expect(first.status).toBe(200);
    expect(first.body.entry).toMatchObject({ interval: 1, dueDate: utcDay(-4) });

    const second = await u.post('/api/hifz/review', { ...review, date: utcDay(-4) });
    expect(second.body.entry).toMatchObject({ interval: 6, dueDate: utcDay(2) });

    const logs = await HifzLog.find({ userId: u.uid }).sort({ date: 1 }).lean();
    expect(logs.map((l) => [l.date, l.newCount, l.revisionCount])).toEqual([
      [FIVE_BACK, 1, 1],
      [utcDay(-4), 0, 1],
    ]);
  });

  test('"add next" from 5 days back counts on that day', async () => {
    const u = newUser();
    const res = await u.post('/api/hifz/next', { date: FIVE_BACK });
    expect(res.status).toBe(200);
    expect(res.body.entry.dueDate).toBe(FIVE_BACK);
    expect((await HifzLog.findOne({ userId: u.uid }).lean()).date).toBe(FIVE_BACK);
  });

  test('a day that has not come yet is refused on every write, and nothing changes', async () => {
    const u = newUser();
    await u.post('/api/hifz/entries', { surah: 1, ayah: 1, date: utcDay() });
    const date = utcDay(2);
    const tries = [
      await u.post('/api/hifz/next', { date }),
      await u.post('/api/hifz/entries', { surah: 1, ayah: 2, date }),
      await u.post('/api/hifz/review', { surah: 1, ayah: 1, result: 'easy', date }),
    ];
    for (const res of tries) {
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('client_day_mismatch');
    }
    const entries = await HifzEntry.find({ userId: u.uid }).lean();
    expect(entries).toHaveLength(1);
    expect(entries[0].reps).toBe(0);
  });

  test('the reads still refuse a "today" from 5 days back', async () => {
    const u = newUser();
    for (const path of ['summary', 'queue']) {
      const res = await u.as(request(app).get(`/api/hifz/${path}?today=${FIVE_BACK}`));
      expect(res.status).toBe(400);
    }
  });
});
