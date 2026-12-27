import { jest } from '@jest/globals';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import CronRun from '../src/models/CronRun.js';
import SyncedText from '../src/models/SyncedText.js';
import SyncedTextSurah from '../src/models/SyncedTextSurah.js';
import { resetQfForTests } from '../src/services/quranFoundation.client.js';
import { mushafRows } from './helpers/mushafRows.js';
import { SURAH_AYAH_COUNTS } from '../src/utils/surahAyahCounts.js';

// Quran Foundation is mocked throughout: no test here makes a real call. Its texts may not be
// in this public repository, so every text here is made up.

const CRON = 'test-cron-secret-quran-texts';
const ID = 'test-client-id';
const SECRET = 'test-client-secret';
const HOUR = 3600_000;
const TRANSLIT = 'word_by_word_transliterations:60';
const MUSHAF = 'mushafs:19';
const ALL = [
  MUSHAF,
  ...[169, 168, 817, 164, 165, 166].map((id) => `tafsirs:${id}`),
  TRANSLIT,
  ...[213, 161, 162, 163].map((id) => `translations:${id}`),
];

const KEYS = SURAH_AYAH_COUNTS.flatMap((count, surah) =>
  Array.from({ length: count }, (_, i) => `${surah}:${i + 1}`)
);
const idOf = (key) => KEYS.indexOf(key) + 1;

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers });
const page = (types = [], over = {}) => ({
  sync: {
    sync_until_sequence: 1,
    has_more: false,
    next_page_url: null,
    next_sync_token: 'secret-token-1',
    mutations: types.map((type) => ({ type })),
    ...over,
  },
});

const tafsirRow = (from, to, text, own = from) => ({
  verse_id: idOf(own),
  verse_key: own,
  start_verse_id: idOf(from),
  end_verse_id: idOf(to),
  text,
});
/** One text for each surah, explaining all of it. */
const tafsirRows = () =>
  Array.from({ length: 114 }, (_, i) =>
    tafsirRow(`${i + 1}:1`, `${i + 1}:${SURAH_AYAH_COUNTS[i + 1]}`, `<p>tafsir ${i + 1}</p>`)
  );
const translationRows = (word = 'meaning') =>
  KEYS.map((key) => ({ verse_key: key, text: `${word} ${key}`, foot_notes: [] }));
/** One word for each āyah, and all that are left in the last one. */
const wordRows = () => {
  const word = (key, position) => ({
    verse_key: key,
    position,
    char_type_name: 'word',
    text: `w${position}`,
  });
  const rows = KEYS.map((key) => word(key, 1));
  for (let n = 2; rows.length < 77_429; n += 1) rows.push(word('114:6', n));
  return rows;
};
const rowsOf = (group) =>
  ({
    tafsirs: tafsirRows,
    translations: translationRows,
    word_by_word_transliterations: wordRows,
    mushafs: mushafRows,
  })[group]();
const copyOf = (key, records) => {
  const [group, id] = key.split(':');
  return { resource_group: group, resource_id: Number(id), records: records ?? rowsOf(group) };
};

let mongo;
let realFetch;
let now;
let calls; // { sync: [{key, query}], copy: [key] }
let onSync; // key -> answer, or a function
let onCopy;
let logged;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_quran_sync' });
  realFetch = globalThis.fetch;
});
afterAll(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([
    SyncedText.deleteMany({}),
    SyncedTextSurah.deleteMany({}),
    CronRun.deleteMany({}),
  ]);
  resetQfForTests();
  Object.assign(process.env, {
    CRON_SECRET: CRON,
    QF_CLIENT_ID: ID,
    QF_CLIENT_SECRET: SECRET,
    QF_ENV: 'production',
  });
  now = Date.now();
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  logged = ['warn', 'error'].map((m) => jest.spyOn(console, m).mockImplementation(() => {}));
  calls = { sync: [], copy: [], token: [] };
  onSync = {};
  onCopy = {};
  globalThis.fetch = jest.fn(async (address, init) => {
    const url = new URL(address);
    if (url.pathname.endsWith('/token')) {
      calls.token.push(init.body);
      return json({ access_token: 'tok', expires_in: 3600 });
    }
    if (url.pathname.endsWith('/resources/sync')) {
      const query = Object.fromEntries(url.searchParams);
      const key = query.resources ?? query.cursor;
      calls.sync.push({ key, query });
      const answer = onSync[key];
      if (typeof answer === 'function') return answer(query);
      return json(answer ?? page(query.bootstrap ? ['RESOURCE_CREATE'] : []));
    }
    const key = url.pathname.split('/').slice(-2).join(':');
    calls.copy.push(key);
    return onCopy[key]?.() ?? json(copyOf(key));
  });
});
afterEach(async () => {
  // Neither a key, nor a checkpoint, nor a text may reach the log or the admin's page.
  const seen = JSON.stringify([logged.map((spy) => spy.mock.calls), await CronRun.find().lean()]);
  for (const secret of [ID, SECRET, 'secret-token', 'meaning ', '<p>', 'code-']) {
    expect(seen).not.toContain(secret);
  }
  globalThis.fetch = realFetch;
  jest.restoreAllMocks();
  for (const name of ['CRON_SECRET', 'QF_CLIENT_ID', 'QF_CLIENT_SECRET', 'QF_ENV']) {
    delete process.env[name];
  }
});

const run = () => request(app).get('/api/cron/quran-texts').set('Authorization', `Bearer ${CRON}`);
/** The next day's run: only what happened there. */
const nextRun = (hours = 24) => {
  now += hours * HOUR;
  calls.sync = [];
  calls.copy = [];
  return run();
};
const stored = async (key, surah) => {
  const { version } = await SyncedText.findById(key).lean();
  const doc = await SyncedTextSurah.findById(`${key}|${version}|${surah}`).lean();
  return JSON.parse(gunzipSync(doc.gz.buffer).toString());
};
const surahsStored = (key) =>
  SyncedTextSurah.countDocuments({ _id: { $gte: `${key}|`, $lt: `${key}|~` } });

describe('the first run', () => {
  test('stores every text whole, and says so', async () => {
    const res = await run();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, detail: '12 of 12 texts up to date, 12 changed' });
    expect(calls.copy.sort()).toEqual([...ALL].sort());
    for (const { query } of calls.sync) expect(query.bootstrap).toBe('true');
    expect(calls.token).toEqual(['grant_type=client_credentials&scope=content.sync.read']);

    for (const key of ALL) {
      // A muṣḥaf: its 604 pages, and where they begin
      expect(await surahsStored(key)).toBe(key === MUSHAF ? 605 : 114);
    }
    expect(await stored('tafsirs:169', 2)).toEqual([{ from: 1, to: 286, html: '<p>tafsir 2</p>' }]);
    const meaning = await stored('translations:213', 1);
    expect(meaning).toHaveLength(7);
    expect(meaning[6]).toEqual({ text: 'meaning 1:7' });
    expect((await stored(TRANSLIT, 114)).slice(0, 2)).toEqual(['w1', 'w1']);
    expect((await stored(TRANSLIT, 114))[5]).toMatch(/^w1 w2 w3 /);

    const state = await SyncedText.findById('tafsirs:169').lean();
    expect(state).toMatchObject({ token: 'secret-token-1', lockedUntil: null });
    expect(await CronRun.findById('quran-texts').lean()).toMatchObject({ ok: true });
  });

  test('only the cron may start it, in the function that may run for 300 seconds', async () => {
    expect((await request(app).get('/api/cron/quran-texts')).status).toBe(401);
    expect(globalThis.fetch).not.toHaveBeenCalled();
    const vercel = JSON.parse(fs.readFileSync(new URL('../../vercel.json', import.meta.url)));
    const path = '/api/cron/quran-texts';
    expect(vercel.crons).toContainEqual({ path, schedule: '0 20 * * *' });
    const first = vercel.rewrites.find(({ source }) => new RegExp(`^${source}$`).test(path));
    expect(first.destination).toBe('/api/send');
  });

  test('without the keys nothing is asked, and the admin is told', async () => {
    delete process.env.QF_CLIENT_SECRET;
    const res = await run();
    expect(res.status).toBe(502);
    expect(res.body.detail).toContain('not configured');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('the runs after it', () => {
  beforeEach(async () => {
    await run();
  });

  test('nothing new: the checkpoint is sent, and no copy is fetched', async () => {
    onSync['tafsirs:169'] = page([], { next_sync_token: 'secret-token-2+/' });
    const before = await SyncedText.findById('tafsirs:169').lean();
    const res = await nextRun();
    expect(res.body.detail).toBe('12 of 12 texts up to date, 0 changed');
    expect(calls.copy).toEqual([]);
    expect(calls.sync[0].query).toEqual({
      resources: calls.sync[0].key,
      per_page: '100',
      sync_token: 'secret-token-1',
    });
    const after = await SyncedText.findById('tafsirs:169').lean();
    expect(after.token).toBe('secret-token-2+/');
    expect(after.version).toBe(before.version);
    await nextRun();
    const sent = calls.sync.find(({ key }) => key === 'tafsirs:169');
    expect(sent.query.sync_token).toBe('secret-token-2+/');
  });

  test.each(['ROW_UPDATE', 'ROW_DELETE', 'RESOURCE_INVALIDATE', 'SOMETHING_NEW'])(
    '%s: that text is replaced, and nothing of the old copy stays',
    async (type) => {
      onSync['translations:213'] = page([type]);
      onCopy['translations:213'] = () =>
        json(copyOf('translations:213', translationRows('meaning corrected')));
      const res = await nextRun();
      expect(res.body.detail).toBe('12 of 12 texts up to date, 1 changed');
      expect(calls.copy).toEqual(['translations:213']);
      expect((await stored('translations:213', 1))[0].text).toBe('meaning corrected 1:1');
      expect(await surahsStored('translations:213')).toBe(114);
      expect(await surahsStored('translations:161')).toBe(114);
    }
  );

  test('RESOURCE_UPDATE means: keep what you have', async () => {
    onSync['translations:213'] = page(['RESOURCE_UPDATE']);
    await nextRun();
    expect(calls.copy).toEqual([]);
  });

  test('a change on a later page is seen, and only the last checkpoint is kept', async () => {
    onSync['tafsirs:169'] = page([], {
      has_more: true,
      next_page_url: '/api/v4/resources/sync?cursor=page2',
      next_sync_token: null,
    });
    onSync.page2 = page(['ROW_UPDATE'], { next_sync_token: 'secret-token-last' });
    await nextRun();
    expect(calls.copy).toEqual(['tafsirs:169']);
    expect((await SyncedText.findById('tafsirs:169').lean()).token).toBe('secret-token-last');
  });

  test('a next page at another address is not followed', async () => {
    onSync['tafsirs:169'] = page([], { has_more: true, next_page_url: '@evil.example/x' });
    const res = await nextRun();
    expect(res.body.detail).toContain('tafsirs:169: sync: unexpected next page');
    for (const [address] of globalThis.fetch.mock.calls) {
      expect(new URL(address).hostname).toMatch(/\.quran\.foundation$/);
    }
  });

  test.each([410, 422])('a checkpoint that QF refuses (%i): begin again', async (status) => {
    onSync['tafsirs:169'] = (query) =>
      query.sync_token ? json({}, status) : json(page(['RESOURCE_CREATE']));
    const res = await nextRun();
    expect(res.body.ok).toBe(true);
    expect(calls.copy).toEqual(['tafsirs:169']);
  });

  test('a text that QF withdraws is deleted here, the admin is told, and it can return', async () => {
    onSync['tafsirs:817'] = page(['ROW_UPDATE', 'RESOURCE_DELETE']);
    const res = await nextRun();
    expect(res.status).toBe(502);
    expect(res.body.detail).toContain('tafsirs:817: Quran Foundation does not offer it any more');
    expect(await surahsStored('tafsirs:817')).toBe(0);
    expect(await surahsStored('tafsirs:169')).toBe(114);

    onSync['tafsirs:817'] = page([]);
    expect((await nextRun()).status).toBe(502);
    onSync['tafsirs:817'] = page(['RESOURCE_CREATE']);
    expect((await nextRun()).status).toBe(200);
    expect(await surahsStored('tafsirs:817')).toBe(114);
  });

  test('a full copy that is not found means withdrawn too', async () => {
    onSync['tafsirs:817'] = page(['ROW_UPDATE']);
    onCopy['tafsirs:817'] = () => json({}, 404);
    expect((await nextRun()).status).toBe(502);
    expect(await surahsStored('tafsirs:817')).toBe(0);
  });

  test('a text that fails keeps its copy and its checkpoint, and does not stop the others', async () => {
    const before = await SyncedText.findById('tafsirs:169').lean();
    onSync['tafsirs:169'] = page(['ROW_UPDATE'], { next_sync_token: 'secret-token-2' });
    onCopy['tafsirs:169'] = () => json({}, 500);
    const res = await nextRun();
    // One bad day is not worth an alarm.
    expect(res.status).toBe(200);
    expect(res.body.detail).toBe(
      '11 of 12 texts up to date, 0 changed; tafsirs:169: full copy: HTTP 500'
    );
    expect(await SyncedText.findById('tafsirs:169').lean()).toEqual(before);
    expect(await surahsStored('tafsirs:169')).toBe(114);

    // Two are.
    expect((await nextRun()).status).toBe(502);
    // It has waited longest, so it goes first.
    await nextRun();
    expect(calls.sync[0].key).toBe('tafsirs:169');
  });

  test('a muṣḥaf that fails every night always goes last, and the texts stay up to date', async () => {
    onSync[MUSHAF] = page(['ROW_UPDATE']);
    onCopy[MUSHAF] = () => {
      now += 200_000; // it also takes all the time there is
      return json({}, 500);
    };
    for (let night = 1; night <= 8; night += 1) {
      const res = await nextRun();
      expect(calls.sync).toHaveLength(ALL.length);
      expect(calls.sync.at(-1).key).toBe(MUSHAF);
      expect(res.body.detail).toBe(
        `11 of 12 texts up to date, 0 changed; ${MUSHAF}: full copy: HTTP 500`
      );
      expect(res.status).toBe(night === 1 ? 200 : 502);
    }
    const states = await SyncedText.find({ _id: { $ne: MUSHAF } }).lean();
    expect(states).toHaveLength(11);
    for (const { syncedAt } of states) expect(now - syncedAt.getTime()).toBeLessThan(HOUR);
    expect(await surahsStored(MUSHAF)).toBe(605);
  });

  test('the first night with the muṣḥaf, and it is refused: the 11 texts are not touched', async () => {
    await Promise.all([
      SyncedText.deleteOne({ _id: MUSHAF }),
      SyncedTextSurah.deleteMany({ _id: /^mushafs/ }),
    ]);
    const versions = () =>
      SyncedText.find({ _id: { $ne: MUSHAF } })
        .select('version')
        .sort('_id')
        .lean();
    const before = await versions();
    onSync[MUSHAF] = page(['RESOURCE_CREATE']);
    onCopy[MUSHAF] = () => json(copyOf(MUSHAF, []));
    const res = await nextRun();
    expect(res.status).toBe(502); // the admin is told at once
    expect(res.body.detail).toBe(
      `11 of 12 texts up to date, 0 changed; ${MUSHAF}: copy refused, 0 words on the pages, not 83665`
    );
    expect(await versions()).toEqual(before);
    for (const key of ALL.filter((k) => k !== MUSHAF)) expect(await surahsStored(key)).toBe(114);
  });

  test('two runs at once: the second leaves a text alone while the first has it', async () => {
    await SyncedText.updateOne(
      { _id: 'tafsirs:169' },
      { lockedUntil: new Date(now + 24 * HOUR + 60_000) }
    );
    const res = await nextRun();
    expect(res.body.detail).toContain('tafsirs:169: another run has it');
    expect(calls.sync.map(({ key }) => key)).not.toContain('tafsirs:169');
    // A run that died does not hold it for ever.
    expect((await nextRun()).body.detail).toBe('12 of 12 texts up to date, 0 changed');
  });

  test('what a run that died has left behind goes with the next copy', async () => {
    await SyncedTextSurah.create({ _id: 'tafsirs:169|dead|1', gz: Buffer.from('x') });
    onSync['tafsirs:169'] = page(['ROW_UPDATE']);
    await nextRun();
    expect(await surahsStored('tafsirs:169')).toBe(114);
    expect(await SyncedTextSurah.findById('tafsirs:169|dead|1')).toBeNull();
  });

  test('no new text is begun when the time is nearly over', async () => {
    onSync['tafsirs:169'] = () => {
      now += 181_000;
      return json(page([]));
    };
    await SyncedText.updateOne({ _id: 'tafsirs:169' }, { syncedAt: new Date(0) });
    const res = await nextRun();
    expect(calls.sync).toHaveLength(1);
    expect(res.body.detail).toContain('1 of 12 texts up to date');
    expect(res.body.detail).toContain('no time left');
  });
});

describe('a copy that is not whole is refused, and the old one stays', () => {
  const replaced = (rows, index, over) => rows.map((r, i) => (i === index ? { ...r, ...over } : r));

  test.each([
    ['translations:213', 'an āyah is missing', () => translationRows().slice(1), '1:1 is missing'],
    [
      'translations:213',
      'an āyah is empty',
      () => replaced(translationRows(), 9, { text: ' ' }),
      '2:3 is empty',
    ],
    [
      'translations:213',
      'an āyah is there twice',
      () => [...translationRows(), translationRows()[0]],
      '1:1 is there twice',
    ],
    [TRANSLIT, 'the last word is missing', () => wordRows().slice(0, -1), '77428 words, not 77429'],
    [
      TRANSLIT,
      'a word is empty',
      () => replaced(wordRows(), 0, { text: '' }),
      'a word of 1:1 is empty or has no place',
    ],
    [
      TRANSLIT,
      'a word is there twice',
      () => replaced(wordRows(), 6240, { position: 1 }),
      'a word of 114:6 is there twice',
    ],
    [
      TRANSLIT,
      'there is a hole in an āyah',
      () => replaced(wordRows(), 0, { position: 2 }),
      'a word of 1:1 is missing',
    ],
    ['tafsirs:169', 'many surahs are missing', () => tafsirRows().slice(6), '6 surahs are empty'],
    [
      'tafsirs:169',
      'a text has no place',
      () => replaced(tafsirRows(), 0, { start_verse_id: null }),
      'a tafsir text has no clear place',
    ],
    [
      'tafsirs:169',
      'a place contradicts itself',
      () => replaced(tafsirRows(), 1, { verse_key: '3:1' }),
      'a tafsir text has no clear place',
    ],
    ['tafsirs:169', 'there are no rows', () => null, 'there are no rows'],
  ])('%s: %s', async (key, _name, rows, reason) => {
    await run();
    const before = await SyncedText.findById(key).lean();
    onSync[key] = page(['ROW_UPDATE']);
    onCopy[key] = () => json({ ...copyOf(key), records: rows() });
    const res = await nextRun();
    expect(res.body.detail).toContain(`${key}: copy refused, ${reason}`);
    expect(await SyncedText.findById(key).lean()).toEqual(before);
    expect(await surahsStored(key)).toBe(114);
  });

  test('another text than the one asked for', async () => {
    onCopy['translations:213'] = () => json(copyOf('translations:161'));
    const res = await run();
    expect(res.status).toBe(502); // never stored, so it is missing
    expect(res.body.detail).toContain('translations:213: copy refused, this is another text');
  });
});

describe('what is kept of each text', () => {
  test('a tafsir text for several āyāt, also when its last āyah holds it or a new surah begins', async () => {
    const rest = tafsirRows().slice(1);
    onCopy['tafsirs:169'] = () =>
      json(
        copyOf('tafsirs:169', [
          tafsirRow('1:5', '2:2', 'over the border'),
          tafsirRow('1:1', '1:4', 'the last one holds it', '1:4'),
          { ...tafsirRow('1:1', '1:4', ''), start_verse_id: null }, // no text: in the group above
          ...rest,
        ])
      );
    await run();
    expect(await stored('tafsirs:169', 1)).toEqual([
      { from: 1, to: 4, html: 'the last one holds it' },
      { from: 5, to: 7, html: 'over the border' },
    ]);
    expect((await stored('tafsirs:169', 2))[0]).toEqual({
      from: 1,
      to: 2,
      html: 'over the border',
    });
  });

  test('a surah on which an edition has nothing stays empty', async () => {
    onCopy['tafsirs:169'] = () =>
      json(
        copyOf(
          'tafsirs:169',
          tafsirRows().filter((_, i) => i !== 104)
        )
      );
    expect((await run()).status).toBe(200);
    expect(await stored('tafsirs:169', 105)).toEqual([]);
    expect(await stored('tafsirs:169', 106)).toHaveLength(1);
  });

  test('footnotes stay with their āyah, and no word of a text is changed', async () => {
    const notes = [{ id: 7, text: 'made-up note' }];
    onCopy['translations:213'] = () =>
      json(
        copyOf(
          'translations:213',
          translationRows().map((r, i) =>
            i === 0 ? { ...r, text: ' a <sup foot_note=7>1</sup>  b ', foot_notes: notes } : r
          )
        )
      );
    await run();
    expect((await stored('translations:213', 1))[0]).toEqual({
      text: ' a <sup foot_note=7>1</sup>  b ',
      notes,
    });
  });
});

describe('with the rest of the API', () => {
  const recitation = () =>
    request(app).get('/api/quran/recitation').query({ reciter: 'alafasy', surah: 1 });
  const audio = () =>
    json({ audio_file: { chapter_id: 1, audio_url: 'https://download.quranicaudio.com/1.mp3' } });
  const answerAudio = () => {
    const others = globalThis.fetch;
    globalThis.fetch = jest.fn(async (address, init) =>
      /chapter_recitations|reciters/.test(address) ? audio() : others(address, init)
    );
  };

  test('what the sync stores is what readers get', async () => {
    await run();
    const tafsir = await request(app)
      .get('/api/quran/tafsir')
      .query({ surah: 2, ayah: 255, editionId: 169 });
    expect(tafsir.body).toMatchObject({ available: true, text: 'tafsir 2' });
    expect(tafsir.body.verses).toHaveLength(286);
    const translit = await request(app).get('/api/quran/transliteration').query({ surah: 1 });
    expect(translit.body.ayat).toEqual(Array.from({ length: 7 }, () => 'w1'));
  });

  test('without the sync permission recitations still work', async () => {
    answerAudio();
    const others = globalThis.fetch;
    globalThis.fetch = jest.fn(async (address, init) =>
      String(init?.body).includes('content.sync.read')
        ? json({ error: 'invalid_scope' }, 400)
        : others(address, init)
    );
    expect((await run()).status).toBe(502);
    expect((await recitation()).status).toBe(200);
  });

  test('a 429 stops both: QF counts our address', async () => {
    answerAudio();
    for (const key of ALL) onSync[key] = () => json({}, 429);
    await run();
    expect(calls.sync).toHaveLength(1);
    expect((await recitation()).status).toBe(503);
    now += 120_000;
    expect((await recitation()).status).toBe(200);
  });
});
