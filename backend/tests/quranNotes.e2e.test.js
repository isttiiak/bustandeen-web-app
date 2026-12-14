import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { setClientDayBoundForTests } from '../src/validation/clientDay.js';
import QuranNote, { QURAN_NOTE_MAX } from '../src/models/QuranNote.js';
import QuranLog from '../src/models/QuranLog.js';
import QuranReadingSession from '../src/models/QuranReadingSession.js';
import { purgeAccountData } from '../src/services/user.service.js';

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
  await Promise.all([QuranNote.init(), QuranLog.init(), QuranReadingSession.init()]);
});
afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

const DAY = '2026-07-10';
const TEXT = 'After a hard winter this āyah found me. আলহামদুলিল্লাহ.\n\nSecond line.';

function person() {
  const uid = `qn${++n}`;
  const token = fakeJwt({ uid, email: `${uid}@test.dev`, name: uid });
  const as = (r) => r.set('Authorization', `Bearer ${token}`);
  return {
    uid,
    as,
    save: (surah, ayah, text) =>
      as(request(app).put('/api/quran/notes')).send({ surah, ayah, text }),
    notes: async () => (await as(request(app).get('/api/quran/notes'))).body.notes,
  };
}

describe('personal notes', () => {
  test('a note is written, rewritten, listed newest first and removed', async () => {
    const p = person();
    expect(await p.notes()).toEqual([]);
    expect((await p.save(94, 5, TEXT)).body).toEqual({ ok: true, saved: true });
    await p.save(2, 286, 'first');
    await p.save(2, 286, 'second');
    const notes = await p.notes();
    expect(notes.map((x) => [x.surah, x.ayah, x.text])).toEqual([
      [2, 286, 'second'],
      [94, 5, TEXT],
    ]);
    expect(Date.parse(notes[0].writtenAt)).toBeGreaterThan(0);
    expect((await p.save(2, 286, '  \n ')).body).toEqual({ ok: true, saved: false });
    expect(await p.notes()).toHaveLength(1);
  });

  test('the stored row never holds the text', async () => {
    const p = person();
    await p.save(1, 1, 'a private story');
    const row = await QuranNote.findOne({ userId: p.uid }).lean();
    expect(JSON.stringify(row)).not.toContain('private');
  });

  test('belongs to one person only, and needs a sign-in', async () => {
    const [a, b] = [person(), person()];
    await a.save(1, 1, 'mine');
    expect(await b.notes()).toEqual([]);
    await b.save(1, 1, '');
    expect(await a.notes()).toHaveLength(1);
    // A row moved to someone else's account does not open there.
    const { enc } = await QuranNote.findOne({ userId: a.uid }).lean();
    await QuranNote.create({ userId: b.uid, surah: 1, ayah: 1, enc });
    expect(await b.notes()).toMatchObject([{ text: '', unreadable: true }]);
    expect((await request(app).get('/api/quran/notes')).status).toBe(401);
  });

  test('only āyāt that exist, and not longer than the limit', async () => {
    const p = person();
    expect((await p.save(1, 8, 'x')).status).toBe(400);
    expect((await p.save(115, 1, 'x')).status).toBe(400);
    expect((await p.save(1, 1, 'x'.repeat(QURAN_NOTE_MAX + 1))).status).toBe(400);
    expect((await p.save(1, 1, 'x'.repeat(QURAN_NOTE_MAX))).status).toBe(200);
  });

  test('an operator in place of a number changes no note', async () => {
    const p = person();
    await p.save(1, 1, 'kept');
    expect((await p.save({ $gt: 0 }, { $gt: 0 }, '')).status).toBe(400);
    expect((await p.save(1, { $ne: null }, 'x')).status).toBe(400);
    expect(await p.notes()).toMatchObject([{ surah: 1, ayah: 1, text: 'kept' }]);
  });

  test('deleted with the Quran data and with the account, others untouched', async () => {
    const [a, b, c] = [person(), person(), person()];
    for (const p of [a, b, c]) await p.save(1, 1, 'x');
    await a.as(request(app).delete('/api/quran/all'));
    await purgeAccountData(b.uid);
    expect(await a.notes()).toEqual([]);
    expect(await QuranNote.countDocuments({ userId: b.uid })).toBe(0);
    expect(await c.notes()).toHaveLength(1);
  });
});

describe('time spent on notes', () => {
  const session = (extra) => ({
    clientSessionId: 'note-session-1',
    date: DAY,
    startedAt: `${DAY}T10:00:00Z`,
    endedAt: `${DAY}T10:10:00Z`,
    activeDurationSec: 600,
    ayahCount: 3,
    surahs: [94],
    tafsirSec: 100,
    ...extra,
  });
  const sessionsOf = async (p) =>
    (await p.as(request(app).get(`/api/quran/sessions?date=${DAY}`))).body.sessions;

  test('is kept in the session, and is not reading time', async () => {
    const p = person();
    const notes = [{ surah: 94, ayah: 5, sec: 200 }];
    await p.as(request(app).post('/api/quran/session')).send(session({ notesSec: 200, notes }));
    expect(await sessionsOf(p)).toMatchObject([{ notesSec: 200, notes }]);
    const { body } = await p.as(request(app).get(`/api/quran/range?from=${DAY}&to=${DAY}`));
    expect(body.stats).toMatchObject({ readSec: 300, tafsirSec: 100, notesSec: 200 });
  });

  test('an app that does not send it, and rows from before it, read as none', async () => {
    const p = person();
    await p.as(request(app).post('/api/quran/session')).send(session({}));
    await QuranReadingSession.collection.updateOne(
      { userId: p.uid },
      { $unset: { notesSec: '', notes: '' } }
    );
    expect(await sessionsOf(p)).toMatchObject([{ notesSec: 0, notes: [] }]);
    const { body } = await p.as(request(app).get(`/api/quran/range?from=${DAY}&to=${DAY}`));
    expect(body.stats).toMatchObject({ readSec: 500, tafsirSec: 100, notesSec: 0 });
  });

  test('with session details off, which āyah it was is not kept', async () => {
    const p = person();
    await p.as(request(app).patch('/api/quran/profile')).send({ sessionDetails: false });
    await p
      .as(request(app).post('/api/quran/session'))
      .send(session({ notesSec: 200, notes: [{ surah: 94, ayah: 5, sec: 200 }] }));
    expect(await sessionsOf(p)).toMatchObject([{ notesSec: 200, notes: [] }]);
  });
});
