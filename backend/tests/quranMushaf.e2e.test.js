import { jest } from '@jest/globals';
import { gzipSync } from 'node:zlib';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import SyncedText from '../src/models/SyncedText.js';
import SyncedTextSurah from '../src/models/SyncedTextSurah.js';
import { shapeCopy } from '../src/services/quranSync.shape.js';
import { SURAH_AYAH_COUNTS } from '../src/utils/surahAyahCounts.js';
import { mushafRows } from './helpers/mushafRows.js';

// The muṣḥaf pages and their fonts (Quran Foundation's). Nothing here is theirs: the codes are
// made up, and no test makes a real call.

const shape = (records) =>
  shapeCopy('mushafs', 19, { resource_group: 'mushafs', resource_id: 19, records });
const get = (path, query) => request(app).get(`/api/quran/mushaf/${path}`).query(query);

describe('what we keep of a muṣḥaf', () => {
  let pages;
  beforeAll(() => {
    pages = shape(mushafRows());
  });
  const allLines = () => Array.from({ length: 604 }, (_, i) => pages.get(i + 1)).flat();

  test('604 pages with every line in its place', () => {
    expect(pages.size).toBe(605);
    expect([1, 2, 3, 604].map((p) => pages.get(p).length)).toEqual([8, 8, 15, 15]);
    const lines = allLines();
    expect(lines.filter((l) => l.surah).map((l) => l.surah)).toEqual(
      Array.from({ length: 114 }, (_, i) => i + 1)
    );
    expect(lines.filter((l) => l.basmala)).toHaveLength(112);
  });

  test('every word is there once, in order and unchanged', () => {
    const sent = mushafRows()
      .filter((r) => r.record_type === 'mushaf_word')
      .map((r) => r.text);
    const kept = allLines().flatMap((l) => (l.parts ?? []).flatMap((p) => p.words));
    expect(kept).toEqual(sent);
  });

  test('an āyah begins once, and its basmala is that of 1:1 without the mark', () => {
    const parts = allLines().flatMap((l) => l.parts ?? []);
    expect(parts.filter((p) => p.begins)).toHaveLength(6236);
    const { basmala } = allLines().find((l) => l.basmala);
    expect(basmala[0]).toBe('code-1:1:1');
    expect(basmala.join()).not.toContain('end-');
  });

  test('lines in the middle: the decorated pages, and those that are marked', () => {
    expect(pages.get(1)[1].center).toBe(true);
    expect(pages.get(3)[0].center).toBeUndefined();
    expect(pages.get(604)[14].center).toBe(true);
  });

  test('the index says which āyah begins first on each page', () => {
    const index = pages.get(0);
    expect(index).toHaveLength(604);
    expect(index[0]).toEqual([1, 1]);
    index.forEach(([surah, ayah], i) => {
      expect(ayah).toBeLessThanOrEqual(SURAH_AYAH_COUNTS[surah]);
      const [s, a] = index[i - 1] ?? [0, 0];
      expect(surah * 1000 + ayah).toBeGreaterThanOrEqual(s * 1000 + a);
    });
  });

  const change = (find, over) => {
    const rows = mushafRows();
    const i = rows.findIndex(find);
    if (over) rows[i] = { ...rows[i], ...over };
    else rows.splice(i, 1);
    return rows;
  };
  const is = (code) => (r) => r.text === code;
  test.each([
    ['a word is missing', () => change(is('code-2:5:3')), '83664 words on the pages, not 83665'],
    [
      'a word is there twice',
      () => change(is('code-2:5:3'), { position_in_verse: 2 }),
      'a word of 2:5 is missing or there twice',
    ],
    [
      'an āyah has no mark',
      () => change(is('end-2:5'), { char_type_name: 'word' }),
      'a word of 2:5 is missing or there twice',
    ],
    ['a code is empty', () => change(is('code-2:5:3'), { text: ' ' }), 'a word of 2:5 has no code'],
    [
      'a code is markup',
      () => change(is('code-2:5:3'), { text: '&#x1;' }),
      'a word of 2:5 has no code',
    ],
    [
      'a word stands before the one it follows',
      () => change(is('code-2:200:3'), { page_number: 2, line_number: 3 }),
      'a word of 2:200 has no line',
    ],
    [
      'a line does not exist',
      () => change(is('code-2:5:3'), { line_number: 16 }),
      'a word of 2:5 has no line',
    ],
    [
      'words stand where a surah has its name',
      () => {
        const rows = mushafRows();
        // The end of the surah before it, one line too far down
        const own = (r) => `${r.page_number}:${r.line_number}`;
        const first = rows.findIndex(is('code-3:1:1'));
        const lines = [...new Set(rows.slice(1).map(own))];
        const last = lines[lines.indexOf(own(rows[first])) - 1];
        const [page, line] = last.split(':').map(Number);
        const down = page * 15 + line; // in the 15-line pages
        const [page_number, line_number] = [Math.floor(down / 15), (down % 15) + 1];
        rows[first - 1] = { ...rows[first - 1], page_number, line_number };
        return rows;
      },
      'surah 3 has no room for its name',
    ],
  ])('refused whole when %s', (_name, rows, message) => {
    expect(() => shape(rows())).toThrow(message);
  });
});

describe('the reader asks for a page', () => {
  let mongo;
  let realFetch;
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_quran_mushaf' });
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
    globalThis.fetch = realFetch;
    jest.restoreAllMocks();
  });
  const keep = async (page, content) => {
    await SyncedText.updateOne({ _id: 'mushafs:19' }, { version: 'v1' }, { upsert: true });
    await SyncedTextSurah.create({
      _id: `mushafs:19|v1|${page}`,
      gz: gzipSync(JSON.stringify(content)),
    });
  };
  const unavailable = {
    ok: false,
    error: 'This mushaf is not available right now',
    code: 'mushaf_unavailable',
  };

  test('the lines and the index come from our copy, also for a guest', async () => {
    const lines = [{ surah: 1 }, { parts: [{ surah: 1, ayah: 1, begins: true, words: ['x'] }] }];
    await keep(1, lines);
    await keep(0, [[1, 1]]);
    expect((await get('page', { page: 1 })).body).toEqual({ ok: true, page: 1, lines });
    expect((await get('index')).body).toEqual({ ok: true, starts: [[1, 1]] });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('without a copy: 503', async () => {
    for (const res of [await get('page', { page: 1 }), await get('index')]) {
      expect(res.status).toBe(503);
      expect(res.body).toEqual(unavailable);
    }
  });

  test.each([
    ['page', { page: 0 }],
    ['page', { page: 605 }],
    ['page', { page: '1/../2' }],
    ['font', { font: 'tajwid', page: 605 }],
    ['font', { font: '../v1', page: 1 }],
  ])('%s %o does not exist, and nobody is asked for it', async (path, query) => {
    expect((await get(path, query)).status).toBe(400);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  const FONT = Buffer.from('wOF2 and the rest');
  const upstream = (body, status = 200) =>
    globalThis.fetch.mockImplementation(async () => new Response(body, { status }));

  test.each([
    ['tajwid', 'v4/colrv1'],
    ['tajwid-dark', 'v4/ot-svg/dark'],
    ['plain', 'v2'],
  ])('the font %s is handed on unchanged, and kept', async (font, folder) => {
    upstream(FONT);
    const res = await get('font', { font, page: 50 }).buffer(true).parse(binary);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('font/woff2');
    expect(res.headers['cache-control']).toContain('max-age=2592000');
    // Other sites cannot use it.
    expect(res.headers['cross-origin-resource-policy']).toBe('same-origin');
    expect(res.body.equals(FONT)).toBe(true);
    const [address, init] = globalThis.fetch.mock.calls[0];
    expect(address).toBe(
      `https://verses.quran.foundation/fonts/quran/hafs/${folder}/woff2/p50.woff2`
    );
    // Nothing about the reader goes with it.
    expect(init.headers).toBeUndefined();
  });

  test.each([
    ['an error', () => upstream('no', 500)],
    ['a page instead of a font', () => upstream('<html>')],
    ['a file that is too large', () => upstream(Buffer.concat([FONT, Buffer.alloc(1_000_001)]))],
    ['no answer', () => globalThis.fetch.mockRejectedValue(new TypeError('failed'))],
  ])('%s: 503, and that is not kept', async (_name, answer) => {
    answer();
    const res = await get('font', { font: 'tajwid', page: 50 });
    expect(res.status).toBe(503);
    expect(res.body).toEqual(unavailable);
    expect(res.headers['cache-control'] ?? '').not.toContain('max-age=2592000');
  });
});

function binary(res, done) {
  const parts = [];
  res.on('data', (part) => parts.push(part));
  res.on('end', () => done(null, Buffer.concat(parts)));
}
