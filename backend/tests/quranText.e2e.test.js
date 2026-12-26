import { jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { resetQfForTests } from '../src/services/quranFoundation.client.js';

// Quran Foundation is mocked throughout: no test here makes a real call. Its texts may not be
// in this public repository, so every text here is made up.
// The shared client (token, pauses, memory) is tested in recitation.e2e.test.js.

const ID = 'test-client-id';
const SECRET = 'test-client-secret';
const HOUR = 3600_000;

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers });

// Every call here is a guest's: no Authorization header.
const get = (path, query) => request(app).get(`/api/quran/${path}`).query(query);
const tafsir = (surah = 2, ayah = 255, editionId = 169) =>
  get('tafsir', { surah, ayah, editionId });
const translit = (surah = 1) => get('transliteration', { surah });

const tafsirBody = (over = {}) => ({
  tafsir: {
    verses: { '2:255': { id: 1 } },
    resource_id: 169,
    resource_name: 'Edition from QF',
    language_id: 38,
    slug: 'x',
    translated_name: { name: 'x', language_name: 'english' },
    text: '<h2>Heading one</h2><p>Paragraph <b>one</b><br>line two</p><p>Paragraph two</p>',
    ...over,
  },
});

/** Surah pages the way QF sends them: `count` āyāt of two words and the āyah's number. */
const versePage = (url, count) => {
  const surah = Number(/by_chapter\/(\d+)/.exec(url)[1]);
  const page = Number(new URL(url).searchParams.get('page'));
  const from = (page - 1) * 50 + 1;
  const to = Math.min(page * 50, count);
  return {
    verses: Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => ({
      verse_key: `${surah}:${from + i}`,
      words: [
        { char_type_name: 'word', transliteration: { text: `w${from + i}a`, language_name: 'x' } },
        { char_type_name: 'word', transliteration: { text: `w${from + i}b ` } },
        { char_type_name: 'end', transliteration: { text: null } },
      ],
    })),
  };
};

let mongo;
let realFetch;
let now;
let calls; // { token: [...], tafsir: [...], verses: [...], audio: [...] }
let on; // what QF answers, by the same names
let warn;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test' });
  realFetch = globalThis.fetch;
});
afterAll(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

beforeEach(() => {
  resetQfForTests();
  process.env.QF_CLIENT_ID = ID;
  process.env.QF_CLIENT_SECRET = SECRET;
  process.env.QF_ENV = 'production';
  now = Date.now();
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  calls = { token: [], tafsir: [], verses: [], audio: [] };
  on = {
    token: () => json({ access_token: `tok${calls.token.length}`, expires_in: 3600 }),
    tafsir: () => json(tafsirBody()),
    verses: (url) => json(versePage(url, 7)),
    audio: () =>
      json({
        audio_file: { chapter_id: 1, audio_url: 'https://download.quranicaudio.com/1.mp3' },
      }),
  };
  globalThis.fetch = jest.fn(async (url, init) => {
    const kind = /token$/.test(url)
      ? 'token'
      : /tafsirs/.test(url)
        ? 'tafsir'
        : /verses/.test(url)
          ? 'verses'
          : 'audio';
    calls[kind].push({ url: String(url), init });
    return on[kind](String(url), init);
  });
});
afterEach(() => {
  // Whatever happened, no key or token may reach the log.
  const logged = JSON.stringify(warn.mock.calls);
  for (const secret of [ID, SECRET, 'tok1', 'tok2']) expect(logged).not.toContain(secret);
  globalThis.fetch = realFetch;
  jest.restoreAllMocks();
  delete process.env.QF_CLIENT_ID;
  delete process.env.QF_CLIENT_SECRET;
  delete process.env.QF_ENV;
});

const expectUnavailable = (res, what = 'tafsir') => {
  expect(res.status).toBe(503);
  expect(res.body).toEqual({
    ok: false,
    error: `This ${what} is not available right now`,
    code: `${what}_unavailable`,
  });
};

describe('tafsir', () => {
  test('the whole answer', async () => {
    const res = await tafsir();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      text: 'Heading one\n\nParagraph one\nline two\n\nParagraph two',
      resourceName: 'Edition from QF',
      editionId: 169,
      language: 'en',
      url: 'https://quran.com/2:255/tafsirs/en-tafisr-ibn-kathir',
      available: true,
      cut: false,
      headings: [0],
      verses: ['2:255'],
      author: 'Hafiz Ibn Kathir',
      provider: 'Quran Foundation',
    });
  });

  test('asks QF with the tafsir permission only', async () => {
    await tafsir();
    expect(calls.token[0].init.body).toBe(
      'grant_type=client_credentials&scope=content.tafsirs.read'
    );
    expect(calls.tafsir[0].url).toBe(
      'https://apis.quran.foundation/content/api/v4/tafsirs/169/by_ayah/2:255'
    );
    expect(calls.tafsir[0].init.headers).toEqual({ 'x-auth-token': 'tok1', 'x-client-id': ID });
  });

  test('a long text is never cut', async () => {
    const long = 'শব্দ '.repeat(20_000).trim();
    on.tafsir = () => json(tafsirBody({ text: `<p>${long}</p>` }));
    const { body } = await tafsir();
    expect(body.text).toBe(long);
    expect(body.cut).toBe(false);
  });

  test('one text for several āyāt names them all, in order', async () => {
    const verses = { '18:10': {}, '18:2': {}, '18:1': {}, '99:99': {}, x: {} };
    on.tafsir = () => json(tafsirBody({ verses }));
    expect((await tafsir(18, 5)).body.verses).toEqual(['18:1', '18:2', '18:5', '18:10']);
    on.tafsir = () => json(tafsirBody({ verses: undefined }));
    expect((await tafsir(18, 6)).body.verses).toEqual(['18:6']);
  });

  test.each([
    ['an empty text', () => json(tafsirBody({ text: '' }))],
    ['a text of empty tags', () => json(tafsirBody({ text: '<p>&nbsp;</p>' }))],
    ['a 404', () => json({ type: 'not_found' }, 404)],
  ])('%s: there is none for this āyah, and old clients get a sentence', async (_name, answer) => {
    on.tafsir = answer;
    const res = await tafsir();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      available: false,
      text: 'No tafsir text is available for this āyah in this edition.',
      headings: [],
    });
    expect(res.body.resourceName).toBeTruthy();
  });

  test('āyāt without a text do not count as QF being down', async () => {
    on.tafsir = () => json({}, 404);
    for (let ayah = 1; ayah <= 8; ayah += 1) expect((await tafsir(2, ayah)).status).toBe(200);
    expect(calls.tafsir).toHaveLength(8);
  });

  test.each([
    ['500', () => json({}, 500)],
    ['403', () => json({ type: 'insufficient_scope' }, 403)],
    ['no tafsir', () => json({})],
    ['null', () => json(null)],
    ['another edition', () => json(tafsirBody({ resource_id: 168 }))],
    ['a text that is no text', () => json(tafsirBody({ text: null }))],
  ])('%s: 503', async (_name, answer) => {
    on.tafsir = answer;
    expectUnavailable(await tafsir());
  });

  test('an āyah is asked once a day, per edition', async () => {
    const first = await tafsir();
    now += 24 * HOUR - 1000;
    expect((await tafsir()).body).toEqual(first.body);
    expect(calls.tafsir).toHaveLength(1);
    now += 2000;
    await tafsir();
    expect(calls.tafsir).toHaveLength(2);
  });

  test('only the last 200 texts are kept', async () => {
    for (let ayah = 1; ayah <= 201; ayah += 1) await tafsir(2, ayah);
    await tafsir(2, 201);
    expect(calls.tafsir).toHaveLength(201);
    await tafsir(2, 1);
    expect(calls.tafsir).toHaveLength(202);
  });

  test.each([
    [{ surah: 2, ayah: 255 }],
    [{ surah: 2, ayah: 255, editionId: 381 }],
    [{ surah: 2, ayah: 255, editionId: '169/../57' }],
    [{ surah: 1, ayah: 8, editionId: 169 }],
    [{ surah: 1, ayah: 0, editionId: 169 }],
    [{ surah: 0, ayah: 1, editionId: 169 }],
    [{ surah: 115, ayah: 1, editionId: 169 }],
    [{ surah: '', ayah: 1, editionId: 169 }],
    [{ surah: '1e0', ayah: 1, editionId: 169 }],
  ])('400 for %j, and QF is not asked', async (query) => {
    const res = await get('tafsir', query);
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('the list of editions', () => {
  test('needs neither an account nor QF', async () => {
    delete process.env.QF_CLIENT_ID;
    const res = await get('tafsir/editions');
    expect(res.status).toBe(200);
    expect(res.body.editions[0]).toEqual({
      id: 169,
      name: 'Ibn Kathir (Abridged)',
      author: 'Hafiz Ibn Kathir',
      language: 'en',
    });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('is the list of the website, and each one can be read', async () => {
    const source = readFileSync(
      new URL('../../frontend/src/utils/tafsir.ts', import.meta.url),
      'utf8'
    );
    const website = [...source.matchAll(/id: (\d+), name: (['"])(.+?)\2, language: '(\w+)'/g)].map(
      (m) => ({ id: Number(m[1]), name: m[3], language: m[4] })
    );
    const { editions } = (await get('tafsir/editions')).body;
    expect(website).toHaveLength(6);
    expect(editions.map(({ id, name, language }) => ({ id, name, language }))).toEqual(website);
    for (const { id, author } of editions) {
      expect(author).toBeTruthy();
      on.tafsir = () => json(tafsirBody({ resource_id: id }));
      expect((await tafsir(2, 255, id)).status).toBe(200);
    }
  });
});

describe('transliteration', () => {
  test('the whole answer, one line per āyah', async () => {
    const res = await translit();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      surah: 1,
      ayat: Array.from({ length: 7 }, (_, i) => `w${i + 1}a w${i + 1}b`),
      name: 'Word-by-word transliteration',
      author: null,
      url: 'https://quran.com/1',
      provider: 'Quran Foundation',
    });
    expect(calls.token[0].init.body).toBe('grant_type=client_credentials&scope=content.quran.read');
  });

  test('a long surah is put together from its pages, with one token', async () => {
    on.verses = (url) => json(versePage(url, 286));
    const { body } = await translit(2);
    expect(body.ayat).toHaveLength(286);
    expect(body.ayat[285]).toBe('w286a w286b');
    expect(calls.verses.map((c) => new URL(c.url).searchParams.get('page'))).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ]);
    expect(calls.token).toHaveLength(1);
    await translit(2);
    expect(calls.verses).toHaveLength(6);
  });

  const broken = (change) => (url) => {
    const page = versePage(url, 7);
    change(page.verses);
    return json(page);
  };
  test.each([
    ['an āyah is missing', broken((v) => v.pop())],
    ['the āyāt are in another order', broken((v) => v.reverse())],
    ['a word is empty', broken((v) => (v[3].words[1].transliteration.text = ' '))],
    ['a word has none', broken((v) => (v[3].words[0].transliteration = null))],
    ['an āyah has no words', broken((v) => delete v[6].words)],
    ['QF fails', () => json({}, 500)],
    ['QF finds nothing', () => json({}, 404)],
    ['QF answers something else', () => json({})],
  ])('503 when %s: never a line with a hole', async (_name, answer) => {
    on.verses = answer;
    expectUnavailable(await translit(), 'transliteration');
  });

  test.each([[{}], [{ surah: 0 }], [{ surah: 115 }], [{ surah: 'x' }]])('400 for %j', async (q) => {
    expect((await get('transliteration', q)).status).toBe(400);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('one permission does not stop another', () => {
  const recitation = () => get('recitation', { reciter: 'alafasy', surah: 1 });

  test('without the tafsir permission, recitations and transliteration still work', async () => {
    const works = on.token;
    on.token = (url, init) =>
      init.body.includes('tafsirs') ? json({ error: 'invalid_scope' }, 400) : works(url, init);
    for (let ayah = 1; ayah <= 6; ayah += 1) expectUnavailable(await tafsir(2, ayah));
    expect(calls.token).toHaveLength(1); // and QF is left alone
    expect((await recitation()).status).toBe(200);
    expect((await translit()).status).toBe(200);
  });

  test('a 429 stops them all: QF counts our address', async () => {
    on.tafsir = () => json({}, 429);
    expectUnavailable(await tafsir());
    const asked = globalThis.fetch.mock.calls.length;
    expectUnavailable(await recitation(), 'recitation');
    expectUnavailable(await translit(), 'transliteration');
    expect(globalThis.fetch.mock.calls).toHaveLength(asked);
    now += 120_000;
    expect((await recitation()).status).toBe(200);
  });
});

test('without keys all three answer 503 and nothing else minds', async () => {
  delete process.env.QF_CLIENT_SECRET;
  expectUnavailable(await tafsir());
  expectUnavailable(await translit(), 'transliteration');
  expect(globalThis.fetch).not.toHaveBeenCalled();
  expect((await request(app).get('/api/health')).status).toBe(200);
  expect((await request(app).get('/api/quran/summary')).status).toBe(401);
});
