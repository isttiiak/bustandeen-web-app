import QuranLog, { IQuranLog } from '../models/QuranLog.js';
import QuranProfile, {
  IQuranProfile,
  QURAN_TOTAL_PAGES,
  QURAN_TOTAL_AYAT,
} from '../models/QuranProfile.js';
import QuranReadingSession, {
  type QuranSessionMode,
  type QuranSessionPart,
  type QuranSessionTafsir,
  type QuranSessionNote,
} from '../models/QuranReadingSession.js';
import QuranNote from '../models/QuranNote.js';
import User from '../models/User.js';
import { getRestDayTest } from './cycle.service.js';
import { resetAreas } from './statsReset.service.js';
import { DEFAULT_TIMEZONE_OFFSET } from '../utils/timezone-flexible.js';
import { SURAH_AYAH_COUNTS } from '../utils/surahAyahCounts.js';
import { addAyat, advanceKhatam } from '../utils/ayahRanges.js';

/** Unit math: 1 mushaf page ≈ 10 ayat (6236/604). Units = ayat-equivalents. */
const AYAT_PER_PAGE = 10;
export function unitsOf(log: { pages?: number; ayat?: number } | null | undefined): number {
  if (!log) return 0;
  return Math.round((log.ayat ?? 0) + (log.pages ?? 0) * AYAT_PER_PAGE);
}

function todayDateString(): string {
  return new Date().toISOString().substring(0, 10);
}

function shiftDateStr(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().substring(0, 10);
}

async function getOrCreateProfile(userId: string): Promise<IQuranProfile> {
  let profile = await QuranProfile.findOne({ userId });
  if (!profile) profile = await QuranProfile.create({ userId });
  return profile;
}

export interface ReadResult {
  log: IQuranLog;
  profile: IQuranProfile;
  /** Set when this reading completed a khatm — the UI celebrates */
  khatmCompleted: boolean;
}

/**
 * Legacy page-based recording, kept for historical-data continuity and test
 * coverage of the pages+ayat unit math — NOT called by the current frontend,
 * which logs exclusively through addAyatReading (the v4 ayah engine) below.
 * `unitsOf()` above is what lets old page-based logs and new ayah-based logs
 * coexist in the same QuranLog document and combine correctly in analytics;
 * this function still writes valid data, it's just no longer the active path.
 *
 * Adds pages to the day's log (accumulating) and, when advancePosition is set,
 * moves the mushaf bookmark forward — completing a khatm when it crosses 604.
 */
export async function addReading(
  userId: string,
  date: string,
  pages: number,
  advancePosition: boolean
): Promise<ReadResult> {
  const log = await QuranLog.findOneAndUpdate(
    { userId, date },
    { $inc: { pages } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  const profile = await getOrCreateProfile(userId);
  let khatmCompleted = false;

  if (advancePosition) {
    let pos = profile.currentPage + Math.round(pages);
    while (pos >= QURAN_TOTAL_PAGES) {
      pos -= QURAN_TOTAL_PAGES;
      profile.khatmCount += 1;
      khatmCompleted = true;
    }
    profile.currentPage = pos;
    await profile.save();
  }

  return { log, profile, khatmCompleted };
}

export interface AyatReadResult {
  log: IQuranLog;
  profile: IQuranProfile;
  khatmCompleted: boolean;
}

/** The three ways āyāt are counted. They share the daily goal and nothing else. */
export type QuranTrack = 'khatam' | 'read' | 'listen';

const TRACK_FIELD = new Map<QuranTrack, keyof IQuranLog>([
  ['khatam', 'khatamAyat'],
  ['read', 'readAyat'],
  ['listen', 'listenAyat'],
]);

/** 0-based index of a surah's first āyah across the mushaf. */
function surahStart(surah: number): number {
  return SURAH_AYAH_COUNTS.slice(1, surah).reduce((sum, n) => sum + n, 0);
}

function pageOfIndex(index: number): number {
  return Math.min(
    QURAN_TOTAL_PAGES - 1,
    Math.floor(index / (QURAN_TOTAL_AYAT / QURAN_TOTAL_PAGES))
  );
}

/**
 * v4 ayah engine: logs āyāt for the day toward the daily goal/streak, moves the
 * khatam bookmark (reaching 6236 completes a khatm) and, when `completedSurah`
 * is set, credits ONE completion of that surah toward the "top surahs" list.
 * Reading duas/bundles passes count 0 and completedSurah false, so they never
 * touch the goal (Istiak's spec).
 * A surah read inside the khatam journey never counts toward the top surahs:
 * khatam is its own journey (Istiak, 2026-11-28), so completedSurah is ignored
 * on the khatam track.
 *
 * The client says WHICH āyāt (`ayat`, v5.205.0) and sends each once per reading
 * of the surah: stepping back and forward again is not new reading, starting the
 * surah again is, as often as it is read. There is no limit per day (Istiak,
 * 2026-12-14). Retries are caught by the request's op id. In the khatam an āyah
 * counts once per khatam, and the bookmark only crosses āyāt read in order.
 * Before that a client sent only how many, so stepping back a few āyāt counted
 * them anew and moved the bookmark past āyāt nobody had read. A bare `count` is
 * still accepted from older app versions and their offline queues.
 */
export async function addAyatReading(
  userId: string,
  input: {
    date: string;
    count: number;
    surah?: number;
    ayat?: number[];
    track?: QuranTrack;
    advanceKhatm?: boolean;
    completedSurah?: boolean;
  }
): Promise<AyatReadResult> {
  const { date, count, surah, completedSurah } = input;
  // Older clients: khatam had its own flag, and only listening sent no surah.
  const track: QuranTrack =
    input.track ?? (input.advanceKhatm ? 'khatam' : surah === undefined ? 'listen' : 'read');

  // $eq: whatever arrives is compared as a value, never read as a query operator.
  const thatDay = { userId: { $eq: userId }, date: { $eq: date } };
  let log = await QuranLog.findOneAndUpdate(
    thatDay,
    { $setOnInsert: { pages: 0, ayat: 0 } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  const profile = await getOrCreateProfile(userId);

  const indexes =
    input.ayat && surah !== undefined
      ? input.ayat.map((ayah) => surahStart(surah) + ayah - 1)
      : null;

  let khatmCompleted = false;
  let advanced = 0;
  let added = indexes ? new Set(indexes).size : count;
  if (track === 'khatam') {
    if (indexes) {
      const ahead = profile.khatamAhead ?? [];
      added = addAyat(
        ahead,
        indexes.filter((i) => i >= profile.currentAyah)
      ).added;
      const next = advanceKhatam(profile.currentAyah, ahead, indexes, QURAN_TOTAL_AYAT);
      ({ advanced } = next);
      khatmCompleted = next.completed;
      if (next.completed) profile.khatmCount += 1;
      profile.currentAyah = next.bookmark;
      profile.khatamAhead = next.ahead;
    } else {
      let pos = profile.currentAyah + count;
      while (pos >= QURAN_TOTAL_AYAT) {
        pos -= QURAN_TOTAL_AYAT;
        profile.khatmCount += 1;
        khatmCompleted = true;
      }
      advanced = count;
      profile.currentAyah = pos;
    }
    profile.currentPage = pageOfIndex(profile.currentAyah);
  }

  const trackAyat = track === 'khatam' ? advanced : added;
  if (added > 0 || trackAyat > 0) {
    log =
      (await QuranLog.findOneAndUpdate(
        thatDay,
        { $inc: { ayat: added, [TRACK_FIELD.get(track) ?? 'readAyat']: trackAyat } },
        { returnDocument: 'after' }
      )) ?? log;
  }

  // Top-surah counter now tracks how many times a surah was READ TO THE END,
  // not raw ayat — a far more meaningful "most-read" signal.
  if (completedSurah && track !== 'khatam' && surah && surah >= 1 && surah <= 114) {
    const key = String(surah);
    profile.surahCounts.set(key, (profile.surahCounts.get(key) ?? 0) + 1);
  }
  await profile.save();

  return { log, profile, khatmCompleted };
}

/** The most saved āyāt, and the most saved duas, one person can have. */
const BOOKMARK_LIMIT = 500;
/** Matches a list that still has room: its last allowed place is empty. */
const LAST_PLACE = BOOKMARK_LIMIT - 1;
/** Machine-readable marker on the refusal. Do not rename it: the apps read it. */
const BOOKMARK_LIMIT_CODE = 'bookmark_limit_reached';

/** A 400, not a 409: the offline outboxes send a 409 again and again. */
export class BookmarkLimitError extends Error {
  readonly code = BOOKMARK_LIMIT_CODE;
  constructor() {
    super(`You can save up to ${BOOKMARK_LIMIT}. Remove one to save another.`);
  }
}

/** Toggle a saved ayah. Returns the new list; refuses a new one when it is full. */
export async function toggleBookmark(
  userId: string,
  surah: number,
  ayah: number
): Promise<Array<{ surah: number; ayah: number }>> {
  const profile = await getOrCreateProfile(userId);
  const i = profile.bookmarks.findIndex((b) => b.surah === surah && b.ayah === ayah);
  if (i >= 0) profile.bookmarks.splice(i, 1);
  else if (profile.bookmarks.length >= BOOKMARK_LIMIT) throw new BookmarkLimitError();
  else profile.bookmarks.unshift({ surah, ayah });
  profile.markModified('bookmarks');
  await profile.save();
  return profile.bookmarks;
}

/**
 * Put a saved ayah in the asked state. Repeating the write changes nothing, also
 * when both copies arrive at once: each is one atomic update, not read-then-save.
 * Same limit as the toggle.
 */
export async function setBookmark(
  userId: string,
  surah: number,
  ayah: number,
  saved: boolean
): Promise<Array<{ surah: number; ayah: number }>> {
  await getOrCreateProfile(userId);
  if (saved) {
    await QuranProfile.updateOne(
      {
        userId,
        bookmarks: { $not: { $elemMatch: { surah, ayah } } },
        [`bookmarks.${LAST_PLACE}`]: { $exists: false },
      },
      { $push: { bookmarks: { $each: [{ surah, ayah }], $position: 0 } } }
    );
  } else {
    await QuranProfile.updateOne({ userId }, { $pull: { bookmarks: { surah, ayah } } });
  }
  const { bookmarks } = await getOrCreateProfile(userId);
  const isIn = bookmarks.some((b) => b.surah === surah && b.ayah === ayah);
  if (saved && !isIn && bookmarks.length >= BOOKMARK_LIMIT) throw new BookmarkLimitError();
  return bookmarks;
}

/** Daily units for the analytics tab (last N days, oldest first). */
export async function getHistory(
  userId: string,
  days: number,
  today?: string
): Promise<Array<{ date: string; ayat: number; pages: number; units: number }>> {
  const end = today ?? todayDateString();
  const since = shiftDateStr(end, -(days - 1));
  const logs = await QuranLog.find({ userId, date: { $gte: since, $lte: end } })
    .select('date pages ayat')
    .sort({ date: 1 });
  return logs.map((l) => ({
    date: l.date,
    ayat: l.ayat ?? 0,
    pages: l.pages ?? 0,
    units: unitsOf(l),
  }));
}

export interface QuranRangeResult {
  history: Array<
    { date: string; ayat: number; pages: number; units: number } & Record<QuranTrack, number>
  >;
  stats: {
    /** Reading time without the tafsir, which has its own total */
    readSec: number;
    tafsirSec: number;
    /** Part of the reading sessions spent on personal notes */
    notesSec: number;
    listenSec: number;
    readSessions: number;
    listenSessions: number;
    activeDays: number;
    totalUnits: number;
    khatamAyat: number;
    readAyat: number;
    listenAyat: number;
  };
}

/** Everything the Quran analytics page shows for one date range (inclusive
 * `from`..`to`): the daily units (only days with activity are returned) plus
 * time and session totals split into reading vs listening. Unlike getHistory
 * this takes an explicit start AND end, so a past month or "all time" is a real
 * window rather than "the last N days ending today". */
export async function getRange(
  userId: string,
  from: string,
  to: string
): Promise<QuranRangeResult> {
  const logs = await QuranLog.find({ userId, date: { $gte: from, $lte: to } })
    .select('date pages ayat khatamAyat readAyat listenAyat')
    .sort({ date: 1 });
  const history = logs.map((l) => ({
    date: l.date,
    ayat: l.ayat ?? 0,
    pages: l.pages ?? 0,
    units: unitsOf(l),
    khatam: l.khatamAyat ?? 0,
    read: l.readAyat ?? 0,
    listen: l.listenAyat ?? 0,
  }));

  const rows = (await QuranReadingSession.aggregate([
    {
      $match: {
        userId,
        date: { $gte: from, $lte: to },
        activeDurationSec: { $gte: MIN_SESSION_SEC_TO_LIST },
      },
    },
    {
      $group: {
        _id: { $ifNull: ['$source', 'read'] },
        totalSec: { $sum: '$activeDurationSec' },
        tafsirSec: { $sum: { $ifNull: ['$tafsirSec', 0] } },
        notesSec: { $sum: { $ifNull: ['$notesSec', 0] } },
        sessions: { $sum: 1 },
      },
    },
  ])) as Array<{
    _id: string;
    totalSec: number;
    tafsirSec: number;
    notesSec: number;
    sessions: number;
  }>;
  const bySource = (src: string) => rows.find((r) => r._id === src);
  const reading = bySource('read');
  const sumOf = (track: QuranTrack) =>
    history.reduce(
      (sum, h) => sum + (track === 'khatam' ? h.khatam : track === 'read' ? h.read : h.listen),
      0
    );

  return {
    history,
    stats: {
      readSec: Math.round(
        (reading?.totalSec ?? 0) - (reading?.tafsirSec ?? 0) - (reading?.notesSec ?? 0)
      ),
      tafsirSec: Math.round(reading?.tafsirSec ?? 0),
      notesSec: Math.round(reading?.notesSec ?? 0),
      listenSec: Math.round(bySource('listen')?.totalSec ?? 0),
      readSessions: reading?.sessions ?? 0,
      listenSessions: bySource('listen')?.sessions ?? 0,
      activeDays: history.filter((h) => h.units > 0).length,
      totalUnits: history.reduce((sum, h) => sum + h.units, 0),
      khatamAyat: sumOf('khatam'),
      readAyat: sumOf('read'),
      listenAyat: sumOf('listen'),
    },
  };
}

export interface QuranProfileUpdate {
  dailyGoalPages?: number;
  currentPage?: number;
  dailyGoalAyat?: number;
  currentAyah?: number;
  arabicFont?: 'clean' | 'naskh' | 'uthmani';
  fontArabicPx?: number;
  fontTranslationPx?: number;
  fontTranslitPx?: number;
  fontTafsirPx?: number;
  translitEnabled?: boolean;
  listenCountsAsAyat?: boolean;
  reciterId?: string;
  translations?: string[];
  sessionDetails?: boolean;
}

const DISPLAY_PREF_KEYS = [
  'arabicFont',
  'fontArabicPx',
  'fontTranslationPx',
  'fontTranslitPx',
  'fontTafsirPx',
  'translitEnabled',
  'listenCountsAsAyat',
  'reciterId',
  'translations',
] as const satisfies ReadonlyArray<keyof QuranProfileUpdate>;

export async function updateProfile(
  userId: string,
  input: QuranProfileUpdate
): Promise<IQuranProfile> {
  const profile = await getOrCreateProfile(userId);
  if (input.dailyGoalPages !== undefined) profile.dailyGoalPages = input.dailyGoalPages;
  if (input.currentPage !== undefined) profile.currentPage = input.currentPage;
  if (input.dailyGoalAyat !== undefined) profile.dailyGoalAyat = input.dailyGoalAyat;
  if (input.currentAyah !== undefined) {
    profile.currentAyah = input.currentAyah;
    profile.khatamAhead = []; // it belonged to the old place
    profile.currentPage = pageOfIndex(input.currentAyah);
  }
  if (input.arabicFont !== undefined) profile.arabicFont = input.arabicFont;
  if (input.fontArabicPx !== undefined) profile.fontArabicPx = input.fontArabicPx;
  if (input.fontTranslationPx !== undefined) profile.fontTranslationPx = input.fontTranslationPx;
  if (input.fontTranslitPx !== undefined) profile.fontTranslitPx = input.fontTranslitPx;
  if (input.fontTafsirPx !== undefined) profile.fontTafsirPx = input.fontTafsirPx;
  if (input.translitEnabled !== undefined) profile.translitEnabled = input.translitEnabled;
  if (input.listenCountsAsAyat !== undefined) profile.listenCountsAsAyat = input.listenCountsAsAyat;
  if (input.reciterId !== undefined) profile.reciterId = input.reciterId;
  if (input.translations !== undefined) profile.translations = input.translations;
  if (input.sessionDetails !== undefined) profile.sessionDetails = input.sessionDetails;
  const prefKeys: readonly string[] = DISPLAY_PREF_KEYS;
  if (Object.entries(input).some(([k, v]) => prefKeys.includes(k) && v !== undefined)) {
    profile.displayPrefsSet = true;
  }
  await profile.save();
  return profile;
}

/** Save (or clear with ayah 0) the per-surah reader resume position —
 * server-side so "continue where you left off" agrees across devices. */
export async function setResume(
  userId: string,
  surah: number,
  ayah: number,
  reach?: [number, number]
): Promise<void> {
  const profile = await getOrCreateProfile(userId);
  const key = String(surah);
  if (ayah <= 0) profile.readerPos.delete(key);
  else profile.readerPos.set(key, ayah);
  // An older app sends none: what another device stored no longer fits.
  if (ayah > 0 && reach) profile.readerReach.set(key, reach);
  else profile.readerReach.delete(key);
  profile.markModified('readerPos');
  profile.markModified('readerReach');
  await profile.save();
}

/** Toggle a curated dua in the saved list; returns the new list. */
export async function toggleDuaBookmark(userId: string, duaId: string): Promise<string[]> {
  const profile = await getOrCreateProfile(userId);
  const i = profile.savedDuas.indexOf(duaId);
  if (i >= 0) profile.savedDuas.splice(i, 1);
  else if (profile.savedDuas.length >= BOOKMARK_LIMIT) throw new BookmarkLimitError();
  else profile.savedDuas.push(duaId);
  await profile.save();
  return profile.savedDuas;
}

/** Put a curated dua in the asked state; safe to repeat, like `setBookmark`. */
export async function setDuaBookmark(
  userId: string,
  duaId: string,
  saved: boolean
): Promise<string[]> {
  await getOrCreateProfile(userId);
  if (saved) {
    await QuranProfile.updateOne(
      {
        userId,
        savedDuas: { $ne: duaId },
        [`savedDuas.${LAST_PLACE}`]: { $exists: false },
      },
      { $push: { savedDuas: duaId } }
    );
  } else {
    await QuranProfile.updateOne({ userId }, { $pull: { savedDuas: duaId } });
  }
  const { savedDuas } = await getOrCreateProfile(userId);
  if (saved && !savedDuas.includes(duaId) && savedDuas.length >= BOOKMARK_LIMIT) {
    throw new BookmarkLimitError();
  }
  return savedDuas;
}

/** Explicitly begin the khatam journey (opt-in, Istiak's spec). */
export async function startKhatam(userId: string): Promise<IQuranProfile> {
  const profile = await getOrCreateProfile(userId);
  if (!profile.khatamStartedAt) {
    profile.khatamStartedAt = new Date();
    await profile.save();
  }
  return profile;
}

/** Reset the khatam journey: bookmark back to the very start, journey
 * un-started. Completed khatm COUNT is history and stays. */
export async function resetKhatam(userId: string): Promise<IQuranProfile> {
  const profile = await getOrCreateProfile(userId);
  profile.currentAyah = 0;
  profile.khatamAhead = [];
  profile.currentPage = 0;
  profile.khatamStartedAt = null;
  await profile.save();
  return profile;
}

/** The old "Reset reading counts" route. It used to clear surah counts and
 * reading positions; since U7 it is a non-destructive Quran fresh start. */
export async function resetReading(userId: string, today?: string): Promise<IQuranProfile> {
  const day = today && /^\d{4}-\d{2}-\d{2}$/.test(today) ? today : todayDateString();
  await resetAreas(userId, ['quran'], day);
  return getOrCreateProfile(userId);
}

export interface QuranSummary {
  profile: {
    dailyGoalPages: number;
    currentPage: number;
    khatmCount: number;
    totalPages: number; // 604
    dailyGoalAyat: number;
    currentAyah: number;
    totalAyat: number; // 6236
    khatamStartedAt: string | null;
    readerPos: Record<string, number>;
    /** [first, furthest] āyah of the reading each position belongs to */
    readerReach: Record<string, number[]>;
    savedDuas: string[];
    arabicFont: 'clean' | 'naskh' | 'uthmani';
    fontArabicPx: number;
    fontTranslationPx: number;
    fontTranslitPx: number;
    fontTafsirPx: number;
    translitEnabled: boolean;
    listenCountsAsAyat: boolean;
    reciterId: string;
    translations: string[];
    displayPrefsSet: boolean;
    sessionDetails: boolean;
  };
  todayPages: number;
  /** Today's ayat-equivalents (ayat + pages·10) — the v4 goal/streak unit */
  todayAyat: number;
  /** Today by track (v5.205.0) */
  todayByTrack: Record<QuranTrack, number>;
  /** The khatam's own numbers: nothing read or heard elsewhere is in them */
  khatam: {
    last30Ayat: number;
    activeDays30: number;
    /** Āyāt a day over the last week of khatam reading; null without any */
    pace: number | null;
  };
  goalMet: boolean;
  streak: number;
  bestStreak: number;
  last7: Array<{ date: string; pages: number; units: number }>;
  stats: { last30Pages: number; allTimePages: number; last30Units: number; allTimeUnits: number };
  /** Average units/day over the last 7 days; null when no recent reading */
  pace: number | null;
  /** Estimated days to finish the current khatm at the KHATAM pace. Before
   * v5.205.0 other surahs and listening made it look closer than it was. */
  estDaysToKhatm: number | null;
  /** Top-5 most-completed surahs (times read to the end) */
  topSurahs: Array<{ surah: number; completions: number }>;
  /** Fresh-start day streak, best, all-time and top surahs count from (U7). */
  since: string | null;
  bookmarks: Array<{ surah: number; ayah: number }>;
}

export async function getSummary(userId: string, today?: string): Promise<QuranSummary> {
  const end = today ?? todayDateString();
  const windowSince = shiftDateStr(end, -364);

  const resets = await User.findOne({ uid: userId }).select('statsResets.quran').lean();
  const lastReset = resets?.statsResets?.quran?.at(-1) ?? null;
  const since = lastReset?.date ?? null;
  // A fresh start (U7) bounds streak, best streak, the 30-day and all-time
  // totals and the top surahs. The khatm count and progress always stay.
  const from = since && since > windowSince ? since : windowSince;

  const [profile, isRest, logs, allTimeAgg] = await Promise.all([
    getOrCreateProfile(userId),
    getRestDayTest(userId),
    QuranLog.find({ userId, date: { $gte: from, $lte: end } })
      .select('date pages ayat khatamAyat readAyat listenAyat')
      .sort({ date: 1 }),
    QuranLog.aggregate([
      { $match: { userId, ...(since ? { date: { $gte: since } } : {}) } },
      {
        $group: { _id: null, pages: { $sum: '$pages' }, ayat: { $sum: { $ifNull: ['$ayat', 0] } } },
      },
    ]) as Promise<Array<{ _id: null; pages: number; ayat: number }>>,
  ]);

  const byDate = new Map(logs.map((l) => [l.date, unitsOf(l)]));
  const pagesByDate = new Map(logs.map((l) => [l.date, l.pages ?? 0]));
  const todayPages = pagesByDate.get(end) ?? 0;
  const todayAyat = byDate.get(end) ?? 0;

  // Streak with grace: allow a single-day gap (same rule as zikr). Missing
  // ONE day keeps the chain alive if the surrounding days are read; missing
  // TWO consecutive days breaks it. A Rayhanah day with nothing read is no miss: the
  // schools differ on reciting in those days, so the app never counts it against her.
  let streak = 0;
  const hasReading = (d: string) => (byDate.get(d) ?? 0) > 0;
  {
    let misses = 0;
    let cursor = hasReading(end) ? end : shiftDateStr(end, -1);
    for (let i = 0; i < 366; i++) {
      if (hasReading(cursor)) {
        streak++;
        misses = 0;
      } else if (!isRest(cursor)) {
        misses++;
        if (misses >= 2) break;
      }
      cursor = shiftDateStr(cursor, -1);
    }
  }

  let bestStreak = 0;
  let run = 0;
  let bestMisses = 0;
  for (let i = 364; i >= 0; i--) {
    const d = shiftDateStr(end, -i);
    if (hasReading(d)) {
      run++;
      bestMisses = 0;
    } else if (!isRest(d)) {
      bestMisses++;
      if (bestMisses >= 2) run = 0;
    }
    if (run > bestStreak) bestStreak = run;
  }

  const last7: Array<{ date: string; pages: number; units: number }> = [];
  let last7Sum = 0;
  for (let i = 6; i >= 0; i--) {
    const d = shiftDateStr(end, -i);
    const u = byDate.get(d) ?? 0;
    last7.push({ date: d, pages: pagesByDate.get(d) ?? 0, units: u });
    last7Sum += u;
  }

  let last30Pages = 0;
  let last30Units = 0;
  const since30 = shiftDateStr(end, -29);
  for (const l of logs) {
    if (l.date >= since30) {
      last30Pages += l.pages ?? 0;
      last30Units += unitsOf(l);
    }
  }

  const pace = last7Sum > 0 ? Math.round((last7Sum / 7) * 10) / 10 : null;
  const remainingAyat = QURAN_TOTAL_AYAT - profile.currentAyah;
  const khatamDays = logs.filter((l) => l.date >= since30 && (l.khatamAyat ?? 0) > 0);
  const khatamWeek = khatamDays.filter((l) => l.date >= shiftDateStr(end, -6));
  // Averaged from the first khatam day known, up to a week: the split began in
  // v5.205.0, and a first day divided by seven would promise a far-off date.
  const firstKhatamDay = logs.find((l) => (l.khatamAyat ?? 0) > 0)?.date;
  let paceDays = 1;
  while (paceDays < 7 && firstKhatamDay && shiftDateStr(end, -paceDays) >= firstKhatamDay) {
    paceDays++;
  }
  const khatamPace = khatamWeek.length
    ? Math.round((khatamWeek.reduce((sum, l) => sum + l.khatamAyat, 0) / paceDays) * 10) / 10
    : null;
  const estDaysToKhatm = khatamPace ? Math.ceil(remainingAyat / khatamPace) : null;
  const todayLog = logs.find((l) => l.date === end);

  const baseline = new Map(Object.entries(lastReset?.surahBaseline ?? {}));
  const topSurahs = [...profile.surahCounts.entries()]
    .map(([k, v]) => ({ surah: Number(k), completions: v - (baseline.get(k) ?? 0) }))
    .filter((t) => t.completions > 0)
    .sort((a, b) => b.completions - a.completions)
    .slice(0, 5);

  const allPages = allTimeAgg[0]?.pages ?? 0;
  const allAyat = allTimeAgg[0]?.ayat ?? 0;

  return {
    profile: {
      dailyGoalPages: profile.dailyGoalPages,
      currentPage: profile.currentPage,
      khatmCount: profile.khatmCount,
      totalPages: QURAN_TOTAL_PAGES,
      dailyGoalAyat: profile.dailyGoalAyat,
      currentAyah: profile.currentAyah,
      totalAyat: QURAN_TOTAL_AYAT,
      khatamStartedAt: profile.khatamStartedAt ? profile.khatamStartedAt.toISOString() : null,
      readerPos: Object.fromEntries(profile.readerPos ?? new Map()),
      readerReach: Object.fromEntries(profile.readerReach ?? new Map()),
      savedDuas: profile.savedDuas ?? [],
      arabicFont: profile.arabicFont,
      fontArabicPx: profile.fontArabicPx,
      fontTranslationPx: profile.fontTranslationPx,
      fontTranslitPx: profile.fontTranslitPx,
      fontTafsirPx: profile.fontTafsirPx,
      translitEnabled: profile.translitEnabled,
      listenCountsAsAyat: profile.listenCountsAsAyat,
      reciterId: profile.reciterId,
      translations: profile.translations,
      displayPrefsSet: profile.displayPrefsSet,
      sessionDetails: profile.sessionDetails ?? true,
    },
    todayPages,
    todayAyat,
    todayByTrack: {
      khatam: todayLog?.khatamAyat ?? 0,
      read: todayLog?.readAyat ?? 0,
      listen: todayLog?.listenAyat ?? 0,
    },
    khatam: {
      last30Ayat: khatamDays.reduce((sum, l) => sum + l.khatamAyat, 0),
      activeDays30: khatamDays.length,
      pace: khatamPace,
    },
    // goal 0 = no goal set — never "met"
    goalMet: profile.dailyGoalAyat > 0 && todayAyat >= profile.dailyGoalAyat,
    streak,
    bestStreak,
    last7,
    stats: {
      last30Pages,
      allTimePages: allPages,
      last30Units,
      allTimeUnits: Math.round(allAyat + allPages * AYAT_PER_PAGE),
    },
    pace,
    estDaysToKhatm,
    topSurahs,
    bookmarks: profile.bookmarks,
    since,
  };
}

// ── Tafsir (authentic, sourced from quran.com — NOT AI) ──────────────────────
/** Whitelisted tafsir editions (id → {name, language, slug}) available to the
 * reader. Sourced from api.quran.com; text is real scholarly tafsir, never
 * AI-generated. */
const TAFSIR_EDITIONS: Record<number, { name: string; language: 'en' | 'bn'; slug: string }> = {
  169: { name: 'Ibn Kathir (Abridged)', language: 'en', slug: 'en-tafisr-ibn-kathir' },
  168: { name: "Ma'arif al-Qur'an", language: 'en', slug: 'en-tafsir-maarif-ul-quran' },
  817: { name: 'Tazkirul Quran', language: 'en', slug: 'tazkirul-quran-en' },
  164: { name: 'Tafsir Ibn Kathir (Bangla)', language: 'bn', slug: 'bn-tafseer-ibn-e-kaseer' },
  165: { name: 'Ahsanul Bayaan (Bangla)', language: 'bn', slug: 'bn-tafsir-ahsanul-bayaan' },
  166: { name: 'Abu Bakr Zakaria (Bangla)', language: 'bn', slug: 'bn-tafsir-abu-bakr-zakaria' },
};

/** Turn tafsir HTML into readable plain text (paragraphs preserved). */
function htmlToText(html: string): string {
  return html
    .replace(/<\s*(br|\/p|\/div|\/h\d)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 12000);
}

export interface TafsirResult {
  text: string;
  resourceName: string;
  editionId: number;
  language: 'en' | 'bn';
  url: string;
}

export async function getTafsir(
  surah: number,
  ayah: number,
  editionId: number
): Promise<TafsirResult> {
  const meta = new Map(Object.entries(TAFSIR_EDITIONS)).get(String(editionId));
  if (!meta) throw Object.assign(new Error('Unknown tafsir edition'), { status: 400 });
  const res = await fetch(
    `https://api.quran.com/api/v4/tafsirs/${editionId}/by_ayah/${surah}:${ayah}`
  );
  if (!res.ok) throw Object.assign(new Error('Tafsir source unavailable'), { status: 502 });
  const data = (await res.json()) as { tafsir?: { text?: string; resource_name?: string } };
  const text = htmlToText(data.tafsir?.text ?? '');
  return {
    text: text || 'No tafsir text is available for this āyah in this edition.',
    resourceName: data.tafsir?.resource_name ?? meta.name,
    editionId,
    language: meta.language,
    url: `https://quran.com/${surah}:${ayah}/tafsirs/${meta.slug}`,
  };
}

export async function deleteAllUserQuranData(userId: string): Promise<{ deletedCount: number }> {
  const result = await QuranLog.deleteMany({ userId });
  await QuranProfile.deleteOne({ userId });
  await QuranReadingSession.deleteMany({ userId });
  await QuranNote.deleteMany({ userId });
  return { deletedCount: result.deletedCount ?? 0 };
}

const MAX_SESSION_SEC = 6 * 3600;
// Sessions below this are hidden from the history list (accidental taps into
// the reader, or a page mounted for a moment while navigating through) —
// their credited seconds still count toward the daily total either way.
const MIN_SESSION_SEC_TO_LIST = 10;

export interface QuranSessionSavePayload {
  clientSessionId: string;
  date: string;
  startedAt: Date;
  endedAt: Date;
  activeDurationSec: number;
  ayahCount: number;
  pagesRead: number;
  surahs: number[];
  source: 'read' | 'listen';
  mode?: QuranSessionMode;
  tafsirSec?: number;
  parts?: QuranSessionPart[];
  tafsir?: QuranSessionTafsir[];
  notesSec?: number;
  notes?: QuranSessionNote[];
}

/**
 * Upserts the client's in-progress (or just-finished) reading session by
 * `clientSessionId` — called periodically while reading and once more on
 * teardown, so it's idempotent-safe on retries. `activeDurationSec` is the
 * SESSION'S RUNNING TOTAL, not a delta; the delta since the last save is what
 * gets credited to that day's QuranLog, so a crediting bug here can't double
 * count even if the client resends the same total. A save that was queued
 * offline can arrive after a newer one; it is older, so it changes nothing.
 *
 * With "Keep session details" off (the person's choice), which surahs, āyāt and
 * tafsir it held, and which āyāt were noted on, is dropped here, whatever the client sent.
 */
export async function saveReadingSession(
  userId: string,
  payload: QuranSessionSavePayload
): Promise<{ activeDurationSec: number }> {
  const elapsedSec = Math.max(0, (payload.endedAt.getTime() - payload.startedAt.getTime()) / 1000);
  const activeDurationSec = Math.min(payload.activeDurationSec, elapsedSec, MAX_SESSION_SEC);

  const existing = await QuranReadingSession.findOne({
    userId,
    clientSessionId: payload.clientSessionId,
  }).select('activeDurationSec');
  const prevDuration = existing?.activeDurationSec ?? 0;
  if (activeDurationSec < prevDuration) return { activeDurationSec: prevDuration };

  const profile = await QuranProfile.findOne({ userId }).select('sessionDetails').lean();
  const details = profile?.sessionDetails !== false;
  const delta = Math.max(0, activeDurationSec - prevDuration);

  await QuranReadingSession.findOneAndUpdate(
    { userId, clientSessionId: payload.clientSessionId },
    {
      $setOnInsert: {
        userId,
        clientSessionId: payload.clientSessionId,
        startedAt: payload.startedAt,
        source: payload.source,
        ...(payload.mode ? { mode: payload.mode } : {}),
      },
      $set: {
        date: payload.date,
        endedAt: payload.endedAt,
        activeDurationSec,
        ayahCount: payload.ayahCount,
        pagesRead: payload.pagesRead,
        tafsirSec: Math.min(payload.tafsirSec ?? 0, activeDurationSec),
        surahs: details ? payload.surahs.slice(0, 50) : [],
        parts: details ? (payload.parts ?? []) : [],
        tafsir: details ? (payload.tafsir ?? []) : [],
        notesSec: Math.min(payload.notesSec ?? 0, activeDurationSec),
        notes: details ? (payload.notes ?? []) : [],
      },
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  if (delta > 0) {
    await QuranLog.findOneAndUpdate(
      { userId, date: payload.date },
      { $inc: { durationSec: delta } },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  return { activeDurationSec };
}

/**
 * Forgets which surahs, āyāt and tafsir past sessions held. Times, āyah counts,
 * the goal, streak, khatam and the places to continue from all stay.
 */
export async function clearSessionDetails(userId: string): Promise<{ sessions: number }> {
  const res = await QuranReadingSession.updateMany(
    { userId },
    { $set: { surahs: [], parts: [], tafsir: [], notes: [] } }
  );
  return { sessions: res.modifiedCount };
}

export interface QuranReadingSessionSummary {
  /** The client's own id, so it can tell the session still running from past ones */
  id: string;
  start: Date;
  end: Date;
  activeDurationSec: number;
  ayahCount: number;
  pagesRead: number;
  surahs: number[];
  source: 'read' | 'listen';
  mode: QuranSessionMode | null;
  tafsirSec: number;
  parts: QuranSessionPart[];
  tafsir: QuranSessionTafsir[];
  notesSec: number;
  notes: QuranSessionNote[];
}

/** Sessions for a given tracking day — a date-picker driven history list,
 * mirroring zikr.service.ts's getSessionsForDay. Reading and listening
 * sessions share one collection and are returned together, tagged by
 * `source`, so nothing is missing from the history — just distinguishable. */
export async function getReadingSessionsForDay(
  userId: string,
  dateStr: string
): Promise<QuranReadingSessionSummary[]> {
  const sessions = await QuranReadingSession.find({ userId, date: dateStr })
    .sort({ startedAt: 1 })
    .select(
      'clientSessionId startedAt endedAt activeDurationSec ayahCount pagesRead surahs source mode tafsirSec parts tafsir notesSec notes'
    )
    .lean();

  return sessions
    .filter((s) => s.activeDurationSec >= MIN_SESSION_SEC_TO_LIST)
    .map((s) => ({
      id: s.clientSessionId,
      start: s.startedAt,
      end: s.endedAt,
      activeDurationSec: s.activeDurationSec,
      ayahCount: s.ayahCount,
      pagesRead: s.pagesRead,
      surahs: s.surahs,
      source: s.source ?? 'read',
      mode: s.mode ?? null,
      tafsirSec: s.tafsirSec ?? 0,
      parts: s.parts ?? [],
      tafsir: s.tafsir ?? [],
      notesSec: s.notesSec ?? 0,
      notes: s.notes ?? [],
    }));
}

function offsetToUtcTzString(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

/** Total ACTIVE MINUTES by local hour-of-day (0-23) over the last `days`,
 * across both reading and listening sessions — "when during the day do I
 * spend time with the Quran?" mirrors zikr.service.ts's
 * getTimeOfDayDistribution. A session's whole duration is attributed to the
 * hour it STARTED in (not split across the hours it spans) — a deliberate
 * simplification, fine for typical session lengths. */
export async function getQuranTimeOfDayDistribution(
  userId: string,
  days: number = 30,
  timezoneOffset: number = DEFAULT_TIMEZONE_OFFSET
): Promise<Array<{ hour: number; total: number }>> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = (await QuranReadingSession.aggregate([
    { $match: { userId, startedAt: { $gte: since } } },
    {
      $group: {
        _id: { $hour: { date: '$startedAt', timezone: offsetToUtcTzString(timezoneOffset) } },
        totalSec: { $sum: '$activeDurationSec' },
      },
    },
  ])) as Array<{ _id: number; totalSec: number }>;

  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, total: 0 }));
  for (const r of rows) {
    if (r._id >= 0 && r._id < 24) hours[r._id]!.total = Math.round(r.totalSec / 60);
  }
  return hours;
}
