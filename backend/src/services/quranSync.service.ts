/**
 * Our private copy of Quran Foundation's (QF) tafsirs, translations, transliteration and
 * muṣḥaf pages, kept
 * current through their Content Sync. Their terms allow keeping these texts, and showing them on
 * a website, only when they are synced at least every 7 days; a Vercel Cron does it daily.
 * Docs: https://api-docs.quran.foundation/docs/tutorials/content-sync/client-flow/
 *
 * When QF says that a text has changed, its full copy is fetched again, also when only one row
 * has changed: a full copy is always the current text, and there is then one way to store it.
 */
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import mongoose from 'mongoose';
import SyncedText from '../models/SyncedText.js';
import SyncedTextSurah from '../models/SyncedTextSurah.js';
import type { CronResult } from './cron.service.js';
import { surahId } from './quranCopy.service.js';
import { qfGet, QfUnavailableError } from './quranFoundation.client.js';
import { BadCopyError, shapeCopy, type TextGroup } from './quranSync.shape.js';
import { MUSHAF_ID } from './quranMushaf.service.js';
import { listTafsirEditions, TRANSLATION_IDS } from './quranText.service.js';

const zip = promisify(gzip);

interface Text {
  /** QF's name for it, also our key: "tafsirs:169" */
  key: string;
  group: TextGroup;
  id: number;
}

const text = (group: TextGroup, id: number): Text => ({ key: `${group}:${id}`, group, id });

const TEXTS: readonly Text[] = [
  ...listTafsirEditions().map(({ id }) => text('tafsirs', id)),
  text('word_by_word_transliterations', 60),
  ...TRANSLATION_IDS.map((id) => text('translations', id)),
  text('mushafs', MUSHAF_ID),
];

/** A full tafsir is up to about 25 MB. */
const COPY_TIMEOUT_MS = 60_000;
/** The function may run for 300 s (api/send.ts); no new text is begun after this. */
const START_UNTIL_MS = 180_000;
/** Longer than the function can live, so a run that died cannot hold a text for long. */
const LOCK_MS = 6 * 60_000;
/** One missed day happens. Two are told to the admin: the limit is 7. */
const LATE_MS = 36 * 60 * 60_000;
/** 100 changes a page: more than this is not a list of changes any more. */
const MAX_PAGES = 100;

const SYNC_PATH = '/content/api/v4/resources/sync';
const sync = (what: string, path: string, timeoutMs?: number): Promise<unknown> =>
  qfGet('content.sync.read', what, path, timeoutMs);

type Change = 'none' | 'copy' | 'gone';

interface SyncPage {
  mutations: Array<{ type?: unknown }>;
  has_more: boolean;
  next_page_url: unknown;
  next_sync_token: unknown;
}

function readPage(body: unknown): SyncPage {
  const page = (body as { sync?: Partial<SyncPage> | null }).sync;
  if (!page || !Array.isArray(page.mutations) || typeof page.has_more !== 'boolean') {
    throw new QfUnavailableError('sync: unexpected answer');
  }
  return page as SyncPage;
}

/** What has happened to a text since `token`, or since ever without one. */
async function readChanges(
  { key }: Text,
  token: string | null
): Promise<{ change: Change; token: string }> {
  const query = new URLSearchParams({
    resources: key,
    per_page: '100',
    ...(token ? { sync_token: token } : { bootstrap: 'true' }),
  });
  let path = `${SYNC_PATH}?${query}`;
  // The first sync names every text that is public. One that is not named is not public.
  let change: Change = token ? 'none' : 'gone';
  for (let i = 0; i < MAX_PAGES; i += 1) {
    const page = readPage(await sync('sync', path));
    for (const { type } of page.mutations) {
      if (type === 'RESOURCE_DELETE') change = 'gone';
      else if (type !== 'RESOURCE_UPDATE') change = 'copy'; // that one says: keep what you have
    }
    if (!page.has_more) {
      if (typeof page.next_sync_token !== 'string' || !page.next_sync_token) {
        throw new QfUnavailableError('sync: no token');
      }
      return { change, token: page.next_sync_token };
    }
    const next = page.next_page_url;
    if (typeof next !== 'string' || !next.startsWith('/api/v4/resources/sync?')) {
      throw new QfUnavailableError('sync: unexpected next page');
    }
    path = `/content${next}`;
  }
  throw new QfUnavailableError('sync: too many pages');
}

/** As above. A checkpoint that QF no longer accepts means: begin again. */
async function changesSince(
  what: Text,
  token: string | null
): Promise<{ change: Change; token: string }> {
  try {
    return await readChanges(what, token);
  } catch (err) {
    const refused = err instanceof QfUnavailableError && (err.status === 410 || err.status === 422);
    if (!token || !refused) throw err;
    return readChanges(what, null);
  }
}

/** Every `_id` that begins like this. `~` comes after every character we use in them. */
const beginsWith = (start: string) => ({ $gte: `${start}|`, $lt: `${start}|~` });

/** Fetches, checks and stores a full copy beside the current one. Null: QF no longer has it. */
async function storeCopy({ key, group, id }: Text): Promise<string | null> {
  let body: unknown;
  try {
    body = await sync(
      'full copy',
      `/content/api/v4/resources/snapshots/${key.replace(':', '/')}`,
      COPY_TIMEOUT_MS
    );
  } catch (err) {
    if (err instanceof QfUnavailableError && err.status === 404) return null;
    throw err;
  }
  const surahs = shapeCopy(group, id, body);
  const version = new mongoose.Types.ObjectId().toHexString();
  const docs = await Promise.all(
    [...surahs].map(async ([surah, content]) => ({
      _id: surahId(key, version, surah),
      gz: await zip(JSON.stringify(content)),
    }))
  );
  await SyncedTextSurah.insertMany(docs);
  return version;
}

/** Brings one text up to date. False: QF no longer has it, and neither do we. */
async function syncText(what: Text): Promise<{ available: boolean; changed: boolean }> {
  const { key } = what;
  const state = await SyncedText.findById(key).lean();
  const { change, token } = await changesSince(what, state?.token ?? null);

  let version = state?.version ?? null;
  if (change === 'copy') version = await storeCopy(what);
  if (change === 'gone') version = null;

  const now = new Date(Date.now());
  const changed = version !== (state?.version ?? null);
  // From this one write on, readers get the new copy. The checkpoint goes with it: were it saved
  // before the copy, a run that dies in between would lose the change.
  await SyncedText.updateOne(
    { _id: key },
    { $set: { token, version, syncedAt: now, ...(changed ? { changedAt: now } : {}) } }
  );
  if (change !== 'none') {
    // Also what a run that died has left behind.
    await SyncedTextSurah.deleteMany({
      _id: {
        ...beginsWith(key),
        ...(version ? { $not: beginsWith(`${key}|${version}`) } : {}),
      },
    });
  }
  return { available: version !== null, changed };
}

/** Takes a text for this run. False when another run has it. */
async function lock(key: string): Promise<boolean> {
  const now = Date.now();
  try {
    await SyncedText.updateOne(
      { _id: key, $or: [{ lockedUntil: null }, { lockedUntil: { $lt: new Date(now) } }] },
      { $set: { lockedUntil: new Date(now + LOCK_MS) } },
      { upsert: true }
    );
    return true;
  } catch (err) {
    // It exists but did not match: the upsert then tries to add it a second time.
    if ((err as { code?: number }).code === 11000) return false;
    throw err;
  }
}

function reasonOf(err: unknown): string {
  if (err instanceof QfUnavailableError) return err.reason;
  if (err instanceof BadCopyError) return `copy refused, ${err.message}`;
  console.error('Quran text sync failed:', err);
  return (err as Error)?.name ?? 'Error';
}

/**
 * One run over all texts, the one that has waited longest first. The muṣḥaf is always last: were it
 * to fail every night, it would else go first and take the time of the texts. A text that fails
 * keeps its last copy and does not stop the others. `ok` is false when a text is missing or has not been synced
 * for more than a day; the admin is then told (opsAlert.service.ts).
 */
export async function syncQuranTexts(): Promise<CronResult> {
  const begun = Date.now();
  const synced = async (): Promise<Map<string, number>> => {
    const states = await SyncedText.find().select('syncedAt').lean();
    return new Map(states.map((s) => [s._id, s.syncedAt?.getTime() ?? 0]));
  };
  const before = await synced();
  const isMushaf = ({ group }: Text): number => Number(group === 'mushafs');
  const order = [...TEXTS].sort(
    (a, b) => isMushaf(a) - isMushaf(b) || (before.get(a.key) ?? 0) - (before.get(b.key) ?? 0)
  );

  const notes: string[] = [];
  let changed = 0;
  let missing = false;
  for (const what of order) {
    if (Date.now() - begun > START_UNTIL_MS) {
      notes.push(`${what.key}: no time left`);
      continue;
    }
    try {
      if (!(await lock(what.key))) {
        notes.push(`${what.key}: another run has it`);
        continue;
      }
      try {
        const result = await syncText(what);
        if (result.changed) changed += 1;
        if (!result.available) {
          missing = true;
          notes.push(`${what.key}: Quran Foundation does not offer it any more`);
        }
      } finally {
        await SyncedText.updateOne({ _id: what.key }, { $set: { lockedUntil: null } });
      }
    } catch (err) {
      notes.push(`${what.key}: ${reasonOf(err)}`);
    }
  }

  const after = await synced();
  const late = TEXTS.some(({ key }) => Date.now() - (after.get(key) ?? 0) > LATE_MS);
  const summary = `${TEXTS.length - notes.length} of ${TEXTS.length} texts up to date, ${changed} changed`;
  return { ok: !late && !missing, detail: [summary, ...notes].join('; ') };
}
