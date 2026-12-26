import { jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import SyncedText from '../src/models/SyncedText.js';
import SyncedTextSurah from '../src/models/SyncedTextSurah.js';

// Tafsir, transliteration and translations are read from our copy of Quran Foundation's texts. How the copy
// comes to be is tested in quranSync.e2e.test.js. Their texts may not be in this public
// repository, so every text here is made up.

const TRANSLIT = 'word_by_word_transliterations:60';

// Every call here is a guest's: no Authorization header.
const get = (path, query) => request(app).get(`/api/quran/${path}`).query(query);
const tafsir = (surah = 2, ayah = 255, editionId = 169) =>
  get('tafsir', { surah, ayah, editionId });
const translit = (surah = 1) => get('transliteration', { surah });

/** Puts one surah of a text into our copy, as the daily sync does. */
const keep = async (key, surah, content, version = 'v1') => {
  await SyncedText.updateOne({ _id: key }, { version }, { upsert: true });
  await SyncedTextSurah.create({
    _id: `${key}|${version}|${surah}`,
    gz: gzipSync(JSON.stringify(content)),
  });
};
const keepTafsir = (surah, ...entries) =>
  keep(
    'tafsirs:169',
    surah,
    entries.map(([from, to, html]) => ({ from, to, html }))
  );

let mongo;
let realFetch;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_quran_text' });
  realFetch = globalThis.fetch;
});
afterAll(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([SyncedText.deleteMany({}), SyncedTextSurah.deleteMany({})]);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  globalThis.fetch = jest.fn();
});
afterEach(() => {
  // A reader never makes us ask Quran Foundation.
  expect(globalThis.fetch).not.toHaveBeenCalled();
  globalThis.fetch = realFetch;
  jest.restoreAllMocks();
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
    await keepTafsir(2, [
      255,
      255,
      '<h2>Heading one</h2><p>Paragraph <b>one</b><br>line two</p><p>Paragraph two</p>',
    ]);
    const res = await tafsir();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      text: 'Heading one\n\nParagraph one\nline two\n\nParagraph two',
      resourceName: 'Ibn Kathir (Abridged)',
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

  test('a long text is never cut', async () => {
    const long = 'শব্দ '.repeat(20_000).trim();
    await keepTafsir(2, [255, 255, `<p>${long}</p>`]);
    const { body } = await tafsir();
    expect(body.text).toBe(long);
    expect(body.cut).toBe(false);
  });

  test('one text for several āyāt is given for each, and names them all', async () => {
    await keepTafsir(18, [1, 5, 'first'], [6, 10, 'second']);
    for (const ayah of [1, 3, 5]) {
      const { body } = await tafsir(18, ayah);
      expect(body.text).toBe('first');
      expect(body.verses).toEqual(['18:1', '18:2', '18:3', '18:4', '18:5']);
      expect(body.url).toContain(`/18:${ayah}/`);
    }
    expect((await tafsir(18, 6)).body.text).toBe('second');
  });

  test('an āyah in two texts gets both, with the right headings, and the same one only once', async () => {
    await keepTafsir(
      18,
      [1, 4, '<h2>A</h2><p>group</p>'],
      [3, 3, '<h2>B</h2><p>its own</p>'],
      [3, 4, '<h2>B</h2><p>its own</p>']
    );
    const { body } = await tafsir(18, 3);
    expect(body.text).toBe('A\n\ngroup\n\nB\n\nits own');
    expect(body.headings).toEqual([0, 2]);
    expect(body.verses).toEqual(['18:1', '18:2', '18:3', '18:4']);
  });

  test.each([
    ['no text for this āyah', [[1, 254, 'others']]],
    ['no text on this surah', []],
    ['a text of empty tags', [[255, 255, '<p>&nbsp;</p>']]],
  ])('%s: that is said, and old clients get a sentence', async (_name, entries) => {
    await keepTafsir(2, ...entries);
    const res = await tafsir();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      available: false,
      text: 'No tafsir text is available for this āyah in this edition.',
      headings: [],
      verses: ['2:255'],
      resourceName: 'Ibn Kathir (Abridged)',
    });
  });

  test('503 without a copy: not fetched yet, or withdrawn', async () => {
    expectUnavailable(await tafsir());
    await SyncedText.create({ _id: 'tafsirs:169', version: null, token: 'x' });
    expectUnavailable(await tafsir());
  });

  test('only the current copy is read', async () => {
    await keep('tafsirs:169', 2, [{ from: 255, to: 255, html: 'old' }], 'v1');
    await keep('tafsirs:169', 2, [{ from: 255, to: 255, html: 'corrected' }], 'v2');
    expect((await tafsir()).body.text).toBe('corrected');
  });

  test('a new copy that takes over while we read is found', async () => {
    await keep('tafsirs:169', 2, [{ from: 255, to: 255, html: 'corrected' }], 'v2');
    // The first question still gets the old version, whose surahs are gone.
    const find = SyncedText.findById.bind(SyncedText);
    const spy = jest.spyOn(SyncedText, 'findById').mockImplementationOnce(() => ({
      select: () => ({ lean: async () => ({ _id: 'tafsirs:169', version: 'v1' }) }),
    }));
    spy.mockImplementation(find);
    expect((await tafsir()).body.text).toBe('corrected');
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
  ])('400 for %j', async (query) => {
    const res = await get('tafsir', query);
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });
});

describe('the list of editions', () => {
  test('needs neither an account nor QF', async () => {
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
      await keep(`tafsirs:${id}`, 2, [{ from: 1, to: 286, html: '<p>made up</p>' }]);
      expect((await tafsir(2, 255, id)).body).toMatchObject({ available: true, text: 'made up' });
    }
  });
});

describe('transliteration', () => {
  test('the whole answer, one line per āyah', async () => {
    const lines = Array.from({ length: 7 }, (_, i) => `w${i + 1}a w${i + 1}b`);
    await keep(TRANSLIT, 1, lines);
    const res = await translit();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      surah: 1,
      ayat: lines,
      name: 'Word-by-word transliteration',
      author: null,
      url: 'https://quran.com/1',
      provider: 'Quran Foundation',
    });
  });

  test('503 without a copy', async () => {
    expectUnavailable(await translit(), 'transliteration');
  });

  test.each([[{}], [{ surah: 0 }], [{ surah: 115 }], [{ surah: 'x' }]])('400 for %j', async (q) => {
    expect((await get('transliteration', q)).status).toBe(400);
  });
});

describe('translations', () => {
  const lines = Array.from({ length: 7 }, (_, i) => ({ text: `অনুবাদ ${i + 1}` }));

  test('the whole answer, one text per āyah, without its markup and nothing else changed', async () => {
    await keep('translations:213', 1, [
      { text: 'এক <b>দুই</b><sup foot_note="9">১</sup> তিন [২]', notes: ['made up'] },
      ...lines.slice(1),
    ]);
    const res = await get('translation', { id: 213, surah: 1 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      id: 213,
      surah: 1,
      ayat: ['এক দুই[১] তিন [২]', ...lines.slice(1).map((l) => l.text)],
      name: 'Dr. Abu Bakr Muhammad Zakaria',
      author: 'Dr. Abu Bakr Muhammad Zakaria',
      language: 'bn',
      url: 'https://quran.com/1',
      provider: 'Quran Foundation',
    });
  });

  test('every one the website offers can be read, and no other', async () => {
    const source = readFileSync(
      new URL('../../frontend/src/utils/quranData.ts', import.meta.url),
      'utf8'
    );
    const ids = [...source.matchAll(/id: 'qf\.(\d+)'/g)].map((m) => Number(m[1]));
    expect(ids).toEqual([213, 161, 162, 163]);
    for (const id of ids) {
      await keep(`translations:${id}`, 1, lines);
      const { body } = await get('translation', { id, surah: 1 });
      expect(body).toMatchObject({ ok: true, id, ayat: lines.map((l) => l.text) });
      expect(body.author).toBeTruthy();
    }
  });

  test('503 without a copy', async () => {
    expectUnavailable(await get('translation', { id: 161, surah: 1 }), 'translation');
  });

  test.each([
    [{ surah: 1 }],
    [{ id: 161 }],
    [{ id: 131, surah: 1 }],
    [{ id: '161/../57', surah: 1 }],
    [{ id: 161, surah: 115 }],
  ])('400 for %j', async (q) => {
    expect((await get('translation', q)).status).toBe(400);
  });
});
