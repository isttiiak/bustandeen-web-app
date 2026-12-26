import { jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { RECITER_KEYS } from '../src/services/recitation.service.js';
import { resetQfForTests } from '../src/services/quranFoundation.client.js';

// Quran Foundation is mocked throughout: no test here makes a real call.

const ID = 'test-client-id';
const SECRET = 'test-client-secret';
const HOUR = 3600_000;

// Every call here is a guest's: no Authorization header.
const get = (query) => request(app).get('/api/quran/recitation').query(query);
const ask = (reciter = 'alafasy', surah = 1) => get({ reciter, surah });

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers });

const audioFile = (over = {}) => ({
  id: 457,
  chapter_id: 1,
  file_size: 710784,
  format: 'mp3',
  audio_url: 'https://download.quranicaudio.com/qdc/mishari/murattal/1.mp3',
  duration: 53000,
  timestamps: [
    { verse_key: '1:1', timestamp_from: 0, timestamp_to: 6493, segments: [[1, 0, 630]] },
    { verse_key: '1:2', timestamp_from: 6493, timestamp_to: 11546, segments: [[1, 6493, 7243]] },
  ],
  ...over,
});

let mongo;
let realFetch;
let now;
let calls; // { token: [...], audio: [...] }
let onToken;
let onAudio;
let warn;

beforeAll(async () => {
  process.env.DEV_AUTH_BYPASS = '1';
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
  calls = { token: [], audio: [] };
  onToken = (n) => json({ access_token: `tok${n}`, token_type: 'bearer', expires_in: 3600 });
  onAudio = () => json({ audio_file: audioFile() });
  globalThis.fetch = jest.fn(async (url, init) => {
    const kind = String(url).endsWith('/oauth2/token') ? 'token' : 'audio';
    calls[kind].push({ url: String(url), init });
    return kind === 'token' ? onToken(calls.token.length) : onAudio(calls.audio.length, init);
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

const expectUnavailable = (res) => {
  expect(res.status).toBe(503);
  expect(res.body).toEqual({
    ok: false,
    error: 'This recitation is not available right now',
    code: 'recitation_unavailable',
  });
};

describe('contract', () => {
  test('answers the address, the length and the āyah times, without word segments', async () => {
    const res = await ask();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      reciter: 'alafasy',
      surah: 1,
      url: 'https://download.quranicaudio.com/qdc/mishari/murattal/1.mp3',
      durationMs: 53000,
      ayat: [
        [1, 0, 6493],
        [2, 6493, 11546],
      ],
    });
  });

  test('asks QF the documented way', async () => {
    await ask();
    const [t] = calls.token;
    expect(t.url).toBe('https://oauth2.quran.foundation/oauth2/token');
    expect(t.init.method).toBe('POST');
    expect(t.init.headers.Authorization).toBe(
      `Basic ${Buffer.from(`${ID}:${SECRET}`).toString('base64')}`
    );
    expect(t.init.body).toBe('grant_type=client_credentials&scope=content.audio.read');
    const [a] = calls.audio;
    expect(a.url).toBe(
      'https://apis.quran.foundation/content/api/v4/chapter_recitations/7/1?segments=true'
    );
    expect(a.init.headers).toEqual({ 'x-auth-token': 'tok1', 'x-client-id': ID });
    expect(a.init.redirect).toBe('error');
  });

  test('prelive uses the prelive hosts, and an empty QF_ENV means production', async () => {
    process.env.QF_ENV = 'prelive';
    await ask();
    expect(calls.token[0].url).toContain('https://prelive-oauth2.quran.foundation/');
    expect(calls.audio[0].url).toContain('https://apis-prelive.quran.foundation/');
    resetQfForTests();
    process.env.QF_ENV = '';
    await ask();
    expect(calls.audio[1].url).toContain('https://apis.quran.foundation/');
  });

  test('knows exactly the reciters of the website, each under its QF id', async () => {
    const source = readFileSync(
      new URL('../../frontend/src/components/quran/audioReciters.ts', import.meta.url),
      'utf8'
    );
    const website = [...source.matchAll(/^\s+id: '(\w+)'/gm)].map((m) => m[1]);
    expect([...RECITER_KEYS].sort()).toEqual(website.sort());
    for (const key of RECITER_KEYS) expect((await ask(key)).status).toBe(200);
    const ids = calls.audio.map((c) => Number(/recitations\/(\d+)\//.exec(c.url)[1]));
    expect(Object.fromEntries(RECITER_KEYS.map((k, i) => [k, ids[i]]))).toEqual({
      dossari: 174,
      alafasy: 7,
      abdulbasit: 2,
      husary: 6,
      sudais: 3,
      maher: 159,
      minshawi: 9,
    });
  });

  test('missing length and times are null and empty', async () => {
    onAudio = () => json({ audio_file: audioFile({ duration: null, timestamps: undefined }) });
    const { body } = await ask();
    expect(body.durationMs).toBeNull();
    expect(body.ayat).toEqual([]);
  });

  test('times are put in order, and broken rows or rows of another surah are left out', async () => {
    const row = (verse_key, timestamp_from, timestamp_to) => ({
      verse_key,
      timestamp_from,
      timestamp_to,
    });
    const timestamps = [
      row('1:3', 20, 30),
      row('1:1', 0, 10),
      row('2:2', 10, 20),
      row('1:8', 40, 50),
      row('1:4', 30, null),
      row('1:5', 50, 40),
      null,
    ];
    onAudio = () => json({ audio_file: audioFile({ timestamps }) });
    expect((await ask()).body.ayat).toEqual([
      [1, 0, 10],
      [3, 20, 30],
    ]);
  });
});

describe('refused before QF is asked', () => {
  test.each([
    [{ reciter: 'nobody', surah: 1 }],
    [{ reciter: 'toString', surah: 1 }],
    [{ surah: 1 }],
    [{ reciter: 'alafasy' }],
    [{ reciter: 'alafasy', surah: 0 }],
    [{ reciter: 'alafasy', surah: 115 }],
    [{ reciter: 'alafasy', surah: '1.5' }],
    [{ reciter: 'alafasy', surah: 'x' }],
    [{ reciter: 'alafasy', surah: '' }],
  ])('400 for %j', async (query) => {
    const res = await get(query);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ ok: false, error: 'Validation failed' });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('no account is needed, but the neighbours still want one', async () => {
    expect((await ask()).status).toBe(200);
    expect((await request(app).get('/api/quran/summary')).status).toBe(401);
  });

  test.each(['QF_CLIENT_ID', 'QF_CLIENT_SECRET'])('503 without %s', async (name) => {
    delete process.env[name];
    expectUnavailable(await ask());
    expect(globalThis.fetch).not.toHaveBeenCalled();
    // The rest of the server does not mind.
    expect((await request(app).get('/api/health')).status).toBe(200);
  });

  test('503 for an unknown QF_ENV', async () => {
    process.env.QF_ENV = 'staging';
    expectUnavailable(await ask());
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('token', () => {
  test('is reused until shortly before it expires', async () => {
    await ask('alafasy', 1);
    onAudio = () => json({ audio_file: audioFile({ chapter_id: 2, timestamps: [] }) });
    now += HOUR - 61_000;
    await ask('alafasy', 2);
    expect(calls.token).toHaveLength(1);
    now += 2_000;
    await ask('husary', 2);
    expect(calls.token).toHaveLength(2);
    expect(calls.audio[2].init.headers['x-auth-token']).toBe('tok2');
  });

  test('is fetched once for parallel requests', async () => {
    const all = await Promise.all(RECITER_KEYS.map((key) => ask(key)));
    expect(all.every((r) => r.status === 200)).toBe(true);
    expect(calls.token).toHaveLength(1);
    expect(calls.audio).toHaveLength(RECITER_KEYS.length);
  });

  test('is renewed once after a 401', async () => {
    onAudio = (n) => (n === 1 ? json({}, 401) : json({ audio_file: audioFile() }));
    expect((await ask()).status).toBe(200);
    expect(calls.token).toHaveLength(2);
    expect(calls.audio.map((c) => c.init.headers['x-auth-token'])).toEqual(['tok1', 'tok2']);
  });

  test('a second 401 is the end of it', async () => {
    onAudio = () => json({}, 401);
    expectUnavailable(await ask());
    expect(calls.token).toHaveLength(2);
    expect(calls.audio).toHaveLength(2);
  });

  test.each([
    ['refused keys', () => json({ error: 'invalid_client' }, 401)],
    ['an answer without a token', () => json({ expires_in: 3600 })],
  ])('%s: 503, and the audio is not asked for', async (_name, answer) => {
    onToken = answer;
    expectUnavailable(await ask());
    expect(calls.audio).toHaveLength(0);
  });
});

describe('cache', () => {
  test('a surah is asked once a day, per reciter', async () => {
    const first = await ask();
    now += 24 * HOUR - 1000;
    expect((await ask()).body).toEqual(first.body);
    expect(calls.audio).toHaveLength(1);
    await ask('husary');
    expect(calls.audio).toHaveLength(2);
    now += 2000;
    await ask();
    expect(calls.audio).toHaveLength(3);
  });

  test('parallel requests for one surah share one call', async () => {
    await Promise.all([ask(), ask(), ask()]);
    expect(calls.audio).toHaveLength(1);
  });
});

describe('a failure is remembered for 30 seconds', () => {
  const works = () => json({ audio_file: audioFile() });

  test('the same surah is not asked again before that, another one is', async () => {
    onAudio = () => json({}, 500);
    expectUnavailable(await ask());
    onAudio = works;
    now += 29_999;
    expectUnavailable(await ask());
    expect(calls.audio).toHaveLength(1);
    expect((await ask('husary')).status).toBe(200);
    now += 1;
    expect((await ask()).status).toBe(200);
    expect(calls.audio).toHaveLength(3);
  });

  test('parallel requests share a failure too', async () => {
    onAudio = () => json({}, 500);
    for (const res of await Promise.all([ask(), ask(), ask()])) expectUnavailable(res);
    expect(calls.audio).toHaveLength(1);
  });

  test('an unusable answer is remembered as well', async () => {
    onAudio = () => json({ audio_file: audioFile({ audio_url: 'https://evil.example/a.mp3' }) });
    expectUnavailable(await ask());
    expectUnavailable(await ask());
    expect(calls.audio).toHaveLength(1);
  });

  test('five failures in a row stop all requests to QF, but not what we know', async () => {
    await ask('dossari');
    onAudio = () => json({}, 503);
    for (let surah = 1; surah <= 30; surah += 1) expectUnavailable(await ask('alafasy', surah));
    expect(calls.audio).toHaveLength(1 + 5);
    expect((await ask('dossari')).status).toBe(200);
    onAudio = works;
    now += 30_000;
    expect((await ask()).status).toBe(200);
  });

  test('without a token no surah is asked for', async () => {
    onToken = () => json({}, 500);
    for (const key of RECITER_KEYS) expectUnavailable(await ask(key));
    expect(calls.token).toHaveLength(1);
    now += 30_000;
    onToken = () => json({ access_token: 'tok2', expires_in: 3600 });
    expect((await ask()).status).toBe(200);
  });
});

describe('QF fails', () => {
  test.each([
    ['500', () => json({}, 500)],
    ['403', () => json({}, 403)],
    ['404', () => json({}, 404)],
    ['no JSON', () => new Response('<html>', { status: 200 })],
    ['null', () => json(null)],
    ['no audio_file', () => json({})],
    ['another surah', () => json({ audio_file: audioFile({ chapter_id: 2 }) })],
    [
      'the network',
      () => {
        throw new TypeError(`fetch failed ${SECRET}`);
      },
    ],
  ])('%s: 503', async (_name, answer) => {
    onAudio = answer;
    expectUnavailable(await ask());
  });

  test('a silent QF is given up after the timeout', async () => {
    const limits = [];
    jest.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
      limits.push(ms);
      const c = new AbortController();
      setTimeout(() => c.abort(new DOMException('late', 'TimeoutError')), 20);
      return c.signal;
    });
    onAudio = (_n, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(init.signal.reason));
      });
    expectUnavailable(await ask());
    expect(limits).toEqual([6000, 6000]);
    expect(JSON.stringify(warn.mock.calls)).toContain('audio: TimeoutError');
  });

  test.each([
    ['seconds', () => '30', 30_000],
    ['a date', () => new Date(now + 90_000).toUTCString(), 90_000],
    ['nothing', () => null, 120_000],
    ['nonsense', () => 'soon', 120_000],
  ])('429 with %s in Retry-After: QF is left alone that long', async (_name, header, wait) => {
    now = Math.floor(now / 1000) * 1000; // an HTTP date has whole seconds
    await ask('husary');
    const value = header();
    onAudio = () => json({}, 429, value ? { 'Retry-After': value } : {});
    expectUnavailable(await ask());
    const asked = globalThis.fetch.mock.calls.length;
    onAudio = () => json({ audio_file: audioFile() });

    now += wait - 1;
    expectUnavailable(await ask());
    expect((await ask('husary')).status).toBe(200); // still known
    expect(globalThis.fetch.mock.calls).toHaveLength(asked);
    now += 1;
    expect((await ask()).status).toBe(200);
  });
});

describe('the audio address', () => {
  const answer = async (audio_url) => {
    resetQfForTests();
    onAudio = () => json({ audio_file: audioFile({ audio_url }) });
    return ask();
  };

  test.each([
    'https://quranicaudio.com/a.mp3',
    'https://download.quranicaudio.com/a.mp3',
    'https://audio.qurancdn.com/a.mp3',
    // QF really sends a double slash for one reciter: it must stay.
    'https://download.quranicaudio.com/qdc//maher/112.mp3',
  ])('%s is allowed', async (url) => {
    expect((await answer(url)).body.url).toBe(url);
  });

  test('a protocol-relative address becomes https', async () => {
    const res = await answer('//audio.qurancdn.com/a.mp3');
    expect(res.body.url).toBe('https://audio.qurancdn.com/a.mp3');
  });

  test.each([
    'https://evil.example/a.mp3',
    'https://notquranicaudio.com/a.mp3',
    'https://quranicaudio.com.evil.example/a.mp3',
    'https://quranicaudio.com@evil.example/a.mp3',
    'https://user:pw@quranicaudio.com/a.mp3',
    'https://quranicaudio.com:8443/a.mp3',
    'https://x.audio.qurancdn.com/a.mp3',
    'http://download.quranicaudio.com/a.mp3',
    'javascript:alert(1)',
    'mishari/1.mp3',
    '',
    null,
  ])('%s counts as unavailable', async (url) => {
    expectUnavailable(await answer(url));
  });
});
