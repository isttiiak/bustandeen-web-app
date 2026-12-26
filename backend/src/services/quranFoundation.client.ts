/**
 * The one way our server asks Quran Foundation (QF) for content: keys, tokens, pauses after
 * failures and a short memory. Used by recitation.service.ts, quranText.service.ts and
 * quranSync.service.ts.
 *
 * QF wants a client secret, so apps ask us and never QF's API. QF's terms allow keeping an
 * answer for a week at most, unless it came through Content Sync.
 * Docs: https://api-docs.quran.foundation/docs/quickstart/token-management/
 */

/** Each permission has its own token, so one we do not hold cannot stop the others. */
type QfScope =
  'content.audio.read' | 'content.tafsirs.read' | 'content.quran.read' | 'content.sync.read';

/** QF cannot answer right now. What the person sees is up to the controller. */
export class QfUnavailableError extends Error {
  /** `reason` is for our log only: never put a key, a token or QF's answer in it. */
  constructor(
    readonly reason: string,
    /** QF's HTTP status, when there was one */
    readonly status?: number
  ) {
    super('Quran Foundation is not available right now');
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
const CACHE_MS = 24 * 60 * 60 * 1000;
const TOKEN_MARGIN_MS = 60_000;
/** QF: after a 429 without Retry-After, wait two minutes. */
const DEFAULT_WAIT_MS = 2 * 60_000;
/** So that one strange Retry-After cannot switch QF off for good. */
const MAX_WAIT_MS = 60 * 60_000;
/** Anyone may call our routes, so a failure is remembered and QF is not asked again at once. */
const FAILURE_MS = 30_000;
/** This many failures in a row mean that QF is down, not one text: ask for nothing for a while. */
const FAILURES_UNTIL_PAUSE = 5;

interface ScopeState {
  token: { value: string; expiresAt: number } | null;
  tokenLoading: Promise<string> | null;
  /** No request for this permission goes to QF before this moment. */
  blockedUntil: number;
  failuresInARow: number;
}

// All of this lives in one serverless instance's memory, and that is enough.
const scopes = new Map<QfScope, ScopeState>();
/** QF counts requests per IP address, so a 429 stops every permission. */
let allBlockedUntil = 0;
const resets: Array<() => void> = [];

export function resetQfForTests(): void {
  scopes.clear();
  allBlockedUntil = 0;
  for (const reset of resets) reset();
}

function stateOf(scope: QfScope): ScopeState {
  let state = scopes.get(scope);
  if (!state) {
    state = { token: null, tokenLoading: null, blockedUntil: 0, failuresInARow: 0 };
    scopes.set(scope, state);
  }
  return state;
}

function pause(state: ScopeState): void {
  state.blockedUntil = Math.max(state.blockedUntil, Date.now() + FAILURE_MS);
}

const isPaused = (state: ScopeState): boolean =>
  Date.now() < Math.max(state.blockedUntil, allBlockedUntil);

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
  if (!id || !secret) throw new QfUnavailableError('not configured');
  if (env !== 'production' && env !== 'prelive') {
    throw new QfUnavailableError('QF_ENV is not production or prelive');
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
async function askQf(
  state: ScopeState,
  what: string,
  url: string,
  init: RequestInit,
  timeoutMs = TIMEOUT_MS
): Promise<unknown> {
  if (isPaused(state)) throw new QfUnavailableError('paused');
  try {
    // A redirect would carry our headers to another address.
    const res = await fetch(url, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 401) return null;
    if (res.status === 429) {
      const wait = waitAfter429(res.headers.get('retry-after'));
      allBlockedUntil = Math.max(allBlockedUntil, Date.now() + wait);
    }
    if (!res.ok) throw new QfUnavailableError(`${what}: HTTP ${res.status}`, res.status);
    const body: unknown = (await res.json()) ?? {};
    state.failuresInARow = 0;
    return body;
  } catch (err) {
    // "Not found" is about one text; it does not mean that QF is down.
    if (!(err instanceof QfUnavailableError && err.status === 404)) {
      state.failuresInARow += 1;
      if (state.failuresInARow >= FAILURES_UNTIL_PAUSE) pause(state);
    }
    if (err instanceof QfUnavailableError) throw err;
    // Only the error's name: its message may hold parts of the request.
    throw new QfUnavailableError(`${what}: ${(err as Error)?.name ?? 'Error'}`);
  }
}

async function fetchToken(scope: QfScope, state: ScopeState, config: QfConfig): Promise<string> {
  const body = (await askQf(state, 'token', `${config.auth}/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.id}:${config.secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `grant_type=client_credentials&scope=${scope}`,
  })) as { access_token?: unknown; expires_in?: unknown } | null;
  if (!body) throw new QfUnavailableError('token: HTTP 401');
  const { access_token: value, expires_in: seconds } = body;
  if (typeof value !== 'string' || !value || typeof seconds !== 'number') {
    throw new QfUnavailableError('token: unexpected answer');
  }
  state.token = { value, expiresAt: Date.now() + seconds * 1000 - TOKEN_MARGIN_MS };
  return value;
}

/** The current token; requests that need a new one at the same time share it. */
async function getToken(scope: QfScope, state: ScopeState, config: QfConfig): Promise<string> {
  if (state.token && Date.now() < state.token.expiresAt) return state.token.value;
  state.tokenLoading ??= fetchToken(scope, state, config)
    .catch((err: unknown) => {
      // Without a token nothing can be asked for.
      pause(state);
      throw err;
    })
    .finally(() => {
      state.tokenLoading = null;
    });
  return state.tokenLoading;
}

/**
 * QF's answer for one path. `path` must come from a list we built ourselves: what a caller
 * sends only picks from it and never becomes part of an address. `what` names it in our log.
 */
export async function qfGet(
  scope: QfScope,
  what: string,
  path: string,
  timeoutMs?: number
): Promise<unknown> {
  const config = readConfig();
  const state = stateOf(scope);
  const ask = (accessToken: string): Promise<unknown> =>
    askQf(
      state,
      what,
      `${config.api}${path}`,
      { headers: { 'x-auth-token': accessToken, 'x-client-id': config.id } },
      timeoutMs
    );

  const used = await getToken(scope, state, config);
  let body = await ask(used);
  if (!body) {
    // Refused: renew once, unless another request has already done so.
    if (state.token?.value === used) state.token = null;
    body = await ask(await getToken(scope, state, config));
  }
  if (!body) {
    // A new token is refused too: that is so for everything.
    pause(state);
    throw new QfUnavailableError(`${what}: HTTP 401`);
  }
  return body;
}

/**
 * Remembers answers for a day and failures for 30 seconds; the same question asked twice at
 * once goes to QF once. Holds at most `maxEntries` answers and drops the oldest first.
 */
export function createQfCache<T>(maxEntries: number) {
  const cache = new Map<string, { value: T; expiresAt: number }>();
  const loading = new Map<string, Promise<T>>();
  const failed = new Map<string, { error: QfUnavailableError; until: number }>();
  resets.push(() => {
    cache.clear();
    loading.clear();
    failed.clear();
  });

  return async (key: string, load: () => Promise<T>): Promise<T> => {
    const now = Date.now();
    for (const [k, entry] of cache) if (entry.expiresAt <= now) cache.delete(k);
    for (const [k, entry] of failed) if (entry.until <= now) failed.delete(k);
    const hit = cache.get(key);
    if (hit) return hit.value;
    const failure = failed.get(key);
    if (failure) throw failure.error;

    let pending = loading.get(key);
    if (!pending) {
      pending = load()
        .then((value) => {
          cache.set(key, { value, expiresAt: Date.now() + CACHE_MS });
          const oldest = cache.keys().next().value;
          if (cache.size > maxEntries && oldest !== undefined) cache.delete(oldest);
          return value;
        })
        .catch((err: unknown) => {
          // A pause ends by itself; remembering it too would only make it longer.
          if (err instanceof QfUnavailableError && err.reason !== 'paused') {
            failed.set(key, { error: err, until: Date.now() + FAILURE_MS });
          }
          throw err;
        })
        .finally(() => loading.delete(key));
      loading.set(key, pending);
    }
    return pending;
  };
}
