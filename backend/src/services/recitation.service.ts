/**
 * Whole-surah recitations from Quran Foundation (QF), for the native app.
 *
 * QF wants a client secret, so the app asks us where a surah's audio is and then
 * streams it straight from QF. Nothing here stores or passes on the audio itself.
 * Docs: https://api-docs.quran.foundation/docs/content_apis_versioned/chapter-reciter-audio-file/
 */
import { ayahCountOf } from '../utils/surahAyahCounts.js';

/** Our reciter ids (frontend `audioReciters.ts`) → QF chapter-reciter ids (quran.com/reciters, 2026-12-25). */
const QF_RECITERS = {
  dossari: 174,
  alafasy: 7,
  abdulbasit: 2, // Murattal
  husary: 6,
  sudais: 3,
  maher: 159,
  minshawi: 9,
} as const;

export type ReciterKey = keyof typeof QF_RECITERS;
export const RECITER_KEYS = Object.keys(QF_RECITERS) as [ReciterKey, ...ReciterKey[]];

/**
 * Every path we may ask QF for: 7 reciters x 114 surahs, built from our own values.
 * What a caller sends only picks one of them and never becomes part of an address.
 * QF sends the āyah times only together with the word segments, which we drop.
 */
const AUDIO_PATHS = new Map<string, string>(
  Object.entries(QF_RECITERS).flatMap(([reciter, id]) =>
    Array.from({ length: 114 }, (_, i): [string, string] => [
      `${reciter}:${i + 1}`,
      `/content/api/v4/chapter_recitations/${id}/${i + 1}?segments=true`,
    ])
  )
);

interface Recitation {
  reciter: ReciterKey;
  surah: number;
  /** Absolute https address on a QF audio host */
  url: string;
  durationMs: number | null;
  /** [ayah, fromMs, toMs] in order; empty when QF has no timing */
  ayat: Array<[number, number, number]>;
}

/** The recitation cannot be had right now. The message is safe to show and to log. */
export class RecitationUnavailableError extends Error {
  readonly code = 'recitation_unavailable';
  /** `reason` is for our log only: never put a key, a token or QF's answer in it. */
  constructor(readonly reason: string) {
    super('This recitation is not available right now');
  }
}

const HOSTS = {
  production: {
    auth: 'https://oauth2.quran.foundation',
    api: 'https://apis.quran.foundation',
  },
  prelive: {
    auth: 'https://prelive-oauth2.quran.foundation',
    api: 'https://apis-prelive.quran.foundation',
  },
};

const TIMEOUT_MS = 6_000;
/** QF's terms allow keeping an answer for a week at most. */
const CACHE_MS = 24 * 60 * 60 * 1000;
const TOKEN_MARGIN_MS = 60_000;
/** QF: after a 429 without Retry-After, wait two minutes. */
const DEFAULT_WAIT_MS = 2 * 60_000;
/** So that one strange Retry-After cannot switch recitations off for good. */
const MAX_WAIT_MS = 60 * 60_000;
/** Anyone may call the route, so a failure is remembered and QF is not asked again at once. */
const FAILURE_MS = 30_000;
/** This many failures in a row mean that QF is down, not one surah: ask for nothing for a while. */
const FAILURES_UNTIL_PAUSE = 5;

// All of this lives in one serverless instance's memory, and that is enough.
const cache = new Map<string, { value: Recitation; expiresAt: number }>();
const loading = new Map<string, Promise<Recitation>>();
const failed = new Map<string, { reason: string; until: number }>();
let token: { value: string; expiresAt: number } | null = null;
let tokenLoading: Promise<string> | null = null;
/** No request goes to QF before this moment. */
let blockedUntil = 0;
let failuresInARow = 0;

export function resetRecitationsForTests(): void {
  cache.clear();
  loading.clear();
  failed.clear();
  token = null;
  tokenLoading = null;
  blockedUntil = 0;
  failuresInARow = 0;
}

function pause(ms: number): void {
  blockedUntil = Math.max(blockedUntil, Date.now() + ms);
}

interface QfConfig {
  id: string;
  secret: string;
  auth: string;
  api: string;
}

function readConfig(): QfConfig {
  const id = process.env.QF_CLIENT_ID?.trim();
  const secret = process.env.QF_CLIENT_SECRET?.trim();
  const env = process.env.QF_ENV?.trim() || 'production';
  if (!id || !secret) throw new RecitationUnavailableError('not configured');
  if (env !== 'production' && env !== 'prelive') {
    throw new RecitationUnavailableError('QF_ENV is not production or prelive');
  }
  return { id, secret, ...(env === 'prelive' ? HOSTS.prelive : HOSTS.production) };
}

function waitAfter429(header: string | null): number {
  if (!header) return DEFAULT_WAIT_MS;
  const seconds = Number(header);
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
  return ms > 0 ? Math.min(ms, MAX_WAIT_MS) : DEFAULT_WAIT_MS;
}

/** One request to QF. `null` means 401; any other failure throws. */
async function askQf(what: string, url: string, init: RequestInit): Promise<unknown> {
  if (Date.now() < blockedUntil) throw new RecitationUnavailableError('paused');
  try {
    // A redirect would carry our headers to another address.
    const res = await fetch(url, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 401) return null;
    if (res.status === 429) {
      pause(waitAfter429(res.headers.get('retry-after')));
    }
    if (!res.ok) throw new RecitationUnavailableError(`${what}: HTTP ${res.status}`);
    const body: unknown = (await res.json()) ?? {};
    failuresInARow = 0;
    return body;
  } catch (err) {
    failuresInARow += 1;
    if (failuresInARow >= FAILURES_UNTIL_PAUSE) pause(FAILURE_MS);
    if (err instanceof RecitationUnavailableError) throw err;
    // Only the error's name: its message may hold parts of the request.
    throw new RecitationUnavailableError(`${what}: ${(err as Error)?.name ?? 'Error'}`);
  }
}

async function fetchToken(config: QfConfig): Promise<string> {
  const body = (await askQf('token', `${config.auth}/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.id}:${config.secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=content.audio.read',
  })) as { access_token?: unknown; expires_in?: unknown } | null;
  if (!body) throw new RecitationUnavailableError('token: HTTP 401');
  const { access_token: value, expires_in: seconds } = body;
  if (typeof value !== 'string' || !value || typeof seconds !== 'number') {
    throw new RecitationUnavailableError('token: unexpected answer');
  }
  token = { value, expiresAt: Date.now() + seconds * 1000 - TOKEN_MARGIN_MS };
  return value;
}

/** The current token; requests that need a new one at the same time share it. */
async function getToken(config: QfConfig): Promise<string> {
  if (token && Date.now() < token.expiresAt) return token.value;
  tokenLoading ??= fetchToken(config)
    .catch((err: unknown) => {
      // Without a token no surah can be asked for.
      pause(FAILURE_MS);
      throw err;
    })
    .finally(() => {
      tokenLoading = null;
    });
  return tokenLoading;
}

/** QF's audio address, or null when it is not https on one of QF's audio hosts. */
function safeAudioUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    // QF documents protocol-relative addresses ("//host/…") as possible.
    const url = new URL(raw.startsWith('//') ? `https:${raw}` : raw);
    const host = url.hostname;
    const known =
      host === 'quranicaudio.com' ||
      host.endsWith('.quranicaudio.com') ||
      host === 'audio.qurancdn.com';
    const plain = !url.username && !url.password && !url.port;
    return url.protocol === 'https:' && known && plain ? url.href : null;
  } catch {
    return null;
  }
}

function readAyat(raw: unknown, surah: number): Recitation['ayat'] {
  if (!Array.isArray(raw)) return [];
  const ayat: Recitation['ayat'] = [];
  for (const row of raw as Array<Record<string, unknown> | null>) {
    const key = /^(\d+):(\d+)$/.exec(String(row?.verse_key));
    const from = row?.timestamp_from;
    const to = row?.timestamp_to;
    if (!key || Number(key[1]) !== surah) continue;
    const ayah = Number(key[2]);
    if (ayah < 1 || ayah > ayahCountOf(surah)) continue;
    if (typeof from !== 'number' || typeof to !== 'number' || from < 0 || to < from) continue;
    ayat.push([ayah, from, to]);
  }
  return ayat.sort((a, b) => a[0] - b[0]);
}

async function loadRecitation(
  config: QfConfig,
  reciter: ReciterKey,
  surah: number
): Promise<Recitation> {
  const path = AUDIO_PATHS.get(`${reciter}:${surah}`);
  if (!path) throw new RecitationUnavailableError('unknown reciter or surah');
  const url = `${config.api}${path}`;
  const ask = (accessToken: string): Promise<unknown> =>
    askQf('audio', url, { headers: { 'x-auth-token': accessToken, 'x-client-id': config.id } });

  const used = await getToken(config);
  let body = await ask(used);
  if (!body) {
    // Refused: renew once, unless another request has already done so.
    if (token?.value === used) token = null;
    body = await ask(await getToken(config));
  }
  if (!body) {
    // A new token is refused too: that is so for every surah.
    pause(FAILURE_MS);
    throw new RecitationUnavailableError('audio: HTTP 401');
  }

  const file = (body as { audio_file?: Record<string, unknown> | null }).audio_file;
  if (!file || Number(file.chapter_id) !== surah) {
    throw new RecitationUnavailableError('audio: unexpected answer');
  }
  const audioUrl = safeAudioUrl(file.audio_url);
  if (!audioUrl) throw new RecitationUnavailableError('audio: address not allowed');
  return {
    reciter,
    surah,
    url: audioUrl,
    durationMs: typeof file.duration === 'number' && file.duration > 0 ? file.duration : null,
    ayat: readAyat(file.timestamps, surah),
  };
}

/** Where a surah's audio is. Throws `RecitationUnavailableError` when QF cannot say. */
export async function getRecitation(reciter: ReciterKey, surah: number): Promise<Recitation> {
  const key = `${reciter}:${surah}`;
  const now = Date.now();
  for (const [k, entry] of cache) if (entry.expiresAt <= now) cache.delete(k);
  const hit = cache.get(key);
  if (hit) return hit.value;

  const config = readConfig();
  if (now < blockedUntil) throw new RecitationUnavailableError('paused');
  const failure = failed.get(key);
  if (failure && now < failure.until) throw new RecitationUnavailableError(failure.reason);

  let pending = loading.get(key);
  if (!pending) {
    pending = loadRecitation(config, reciter, surah)
      .then((value) => {
        failed.delete(key);
        cache.set(key, { value, expiresAt: Date.now() + CACHE_MS });
        return value;
      })
      .catch((err: unknown) => {
        if (err instanceof RecitationUnavailableError) {
          failed.set(key, { reason: err.reason, until: Date.now() + FAILURE_MS });
        }
        throw err;
      })
      .finally(() => loading.delete(key));
    loading.set(key, pending);
  }
  return pending;
}
