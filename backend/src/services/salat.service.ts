import { believableMoment } from '../utils/clientMoment.js';
import { heldDates } from './prayerDateSwitch.service.js';
import SalatLog, {
  PRAYER_IDS,
  NAFL_TYPE_IDS,
  MISSED_REASONS,
  PrayerId,
  PrayerStatus,
  PrayerLocation,
  NaflType,
  MissedReason,
  JamKind,
  type INaflEntry,
} from '../models/SalatLog.js';
import { partsAfterTotal, partsOf, setDay } from '../utils/naflDays.js';
import { openDayFor, takeBackCredit } from './salatAuto.service.js';
import * as salatDebtService from './salatDebt.service.js';
import { getExcusedDaySet, getExcusedPrayersByDay, getPartialExcusedMap } from './cycle.service.js';
import { inTransaction, runInTransactionRetryingDuplicates } from '../utils/transaction.js';

export function todayDateString(): string {
  return new Date().toISOString().substring(0, 10);
}

const VALID_STATUSES = new Set<string>(['completed', 'kaza', 'missed', 'pending']);
const VALID_LOCATIONS = new Set<string>(['home', 'mosque', 'jamat']);
const VALID_NAFL_TYPES = new Set<string>(NAFL_TYPE_IDS);

/** Migrate legacy enum values written by older schema versions */
function normaliseLegacyPrayers(log: InstanceType<typeof SalatLog>) {
  for (const pid of PRAYER_IDS) {
    const entry = log.prayers[pid];
    if (!entry) continue;
    const s = entry.status as string;
    if (!VALID_STATUSES.has(s)) {
      entry.status = 'completed';
    }
    const loc = entry.location as string | undefined;
    if (loc !== undefined && !VALID_LOCATIONS.has(loc)) {
      entry.location = 'home';
    }
  }
  // Normalise nafl types array too
  if (log.nafl?.types) {
    log.nafl.types = (log.nafl.types as string[]).filter((t) =>
      VALID_NAFL_TYPES.has(t)
    ) as NaflType[];
  }
}

function isDuplicateKey(err: unknown): boolean {
  return (err as { code?: number } | null)?.code === 11000;
}

/**
 * The day's log, created if missing. Two requests creating it at once used to
 * end in a duplicate-key 500 for the loser (audit P1-1). Outside a transaction
 * the loser now reads the log the winner made. Inside one, a duplicate key
 * aborts the whole transaction, so it is rethrown for `withLogRace` to rerun.
 */
async function getOrCreateLog(userId: string, date?: string) {
  const d = date ?? todayDateString();
  let log = await SalatLog.findOne({ userId, date: d });
  if (!log) {
    try {
      log = await SalatLog.create({ userId, date: d });
    } catch (err) {
      if (!isDuplicateKey(err) || inTransaction()) throw err;
      log = await SalatLog.findOne({ userId, date: d });
      if (!log) throw err;
      normaliseLegacyPrayers(log);
    }
  } else {
    normaliseLegacyPrayers(log);
  }
  return log;
}

/**
 * Runs a read-change-save of one day's log in a transaction. Two requests that
 * change the same log at once conflict on the write, and the later one reruns
 * from the start and reads what the first stored, so each change is applied to
 * the current state (audit P1-1). Two that both create the log hit a duplicate
 * key; the rerun then finds it.
 */
const withLogRace = runInTransactionRetryingDuplicates;

const EMPTY_ENTRY = { status: 'pending' as PrayerStatus };

/**
 * Read-only fetch: returns the stored log or a virtual empty one WITHOUT
 * writing to the database. Previously every GET (e.g. browsing back through
 * past dates) created a permanent empty row per day viewed.
 */
export async function getLogReadOnly(userId: string, date?: string) {
  const d = date ?? todayDateString();
  const log = await SalatLog.findOne({ userId, date: d });
  if (log) {
    normaliseLegacyPrayers(log);
    return log;
  }
  return {
    _id: '',
    userId,
    date: d,
    prayers: {
      fajr: EMPTY_ENTRY,
      dhuhr: EMPTY_ENTRY,
      asr: EMPTY_ENTRY,
      maghrib: EMPTY_ENTRY,
      isha: EMPTY_ENTRY,
    },
    nafl: { completed: false, types: [] as NaflType[], rakat: 2 },
  };
}

const QASR_PRAYERS: ReadonlySet<PrayerId> = new Set<PrayerId>(['dhuhr', 'asr', 'isha']);

/**
 * Jumu'ah is not obligatory for women (Sunan Abū Dāwūd 1067, ṣaḥīḥ): a sister prays Ẓuhr,
 * at home or, if she chooses, Jumu'ah with the imam at the mosque. So her Friday Ẓuhr keeps
 * the place she picked instead of being set to "mosque". Read only for a Friday Ẓuhr.
 */
async function isSister(userId: string): Promise<boolean> {
  const User = (await import('../models/User.js')).default;
  const user = await User.findOne({ uid: userId }).select('gender').lean();
  return user?.gender === 'female';
}

export async function updatePrayerStatus(
  userId: string,
  prayer: PrayerId,
  status: PrayerStatus,
  date?: string,
  location?: PrayerLocation,
  tasbeeh?: boolean,
  ayatulKursi?: boolean,
  windowStart?: string,
  windowEnd?: string,
  missedReason?: MissedReason,
  travel: { qasr?: boolean; jam?: JamKind | null } = {},
  /** The moment of the tap, from the app (older apps: the server's clock). */
  prayedAt?: string
) {
  // One of our own five names, never the caller's string, is what picks the entry written to.
  const own = PRAYER_IDS.find((p) => p === prayer);
  if (!own) throw Object.assign(new Error('Unknown prayer'), { statusCode: 400 });
  const d = date ?? todayDateString();
  return withLogRace(async () => {
    const log = await getOrCreateLog(userId, d);

    const entry = log.prayers[own];
    const wasMissed = entry.status === 'missed';
    const wasOpen = entry.status === 'pending';
    // Taking back a mark (Done, Kaza or the person's own Miss) on a prayer that the daily count
    // holds as owed: it is the sweep's "missed" again. A Miss had changed no number, so nothing
    // is added or taken off for it below.
    const owedAgain =
      status === 'pending' &&
      !wasOpen &&
      (await salatDebtService.isOwedUnmarked(userId, prayer, d));
    // Only a new status is a new moment: an edit (place, tasbih) or a replay is not.
    if (status === 'pending') entry.prayedAt = undefined;
    else if (entry.status !== status) entry.prayedAt = believableMoment(prayedAt) ?? new Date();
    entry.status = owedAgain ? 'missed' : status;
    // Any mark of the person's own, a Miss included, replaces the sweep's automatic one.
    entry.auto = owedAgain ? true : undefined;

    // Jumu'ah, for brothers (a sister's Friday Ẓuhr is an ordinary Ẓuhr, see isSister):
    // Friday's Dhuhr is only valid as a congregational mosque prayer,
    // so "Done" always means "at the mosque". If it's missed on time, it can
    // only be made up as an ordinary (alone) Dhuhr — Jumu'ah itself has no kaza.
    // A traveller (Musafir mode) owes no Jumu'ah: a shortened Friday Dhuhr is an
    // ordinary Ẓuhr, so the location is whatever they chose.
    // Only the four-rak'ah prayers can be shortened; Fajr and Maghrib never are.
    if (!QASR_PRAYERS.has(prayer)) travel = { ...travel, qasr: undefined };
    const isFriday = prayer === 'dhuhr' && new Date(d + 'T12:00:00').getDay() === 5;
    const willBeQasr = travel.qasr ?? entry.qasr ?? false;
    const isFridayDhuhr =
      isFriday &&
      !willBeQasr &&
      (status === 'completed' || status === 'kaza') &&
      !(await isSister(userId));

    if (status === 'completed' || status === 'kaza') {
      // Omitted = unchanged, so older clients and sub-tag taps keep the flags.
      // false is kept on purpose: a traveller who prayed in full behind a local
      // imam, or attended Jumu'ah, on a travel day.
      if (travel.qasr !== undefined) entry.qasr = travel.qasr;
      if (travel.jam !== undefined) entry.jam = travel.jam ?? undefined;
      entry.location = isFridayDhuhr
        ? status === 'completed'
          ? 'mosque'
          : 'home'
        : (location ?? 'home');
      entry.tasbeeh = tasbeeh ?? false;
      entry.ayatulKursi = ayatulKursi ?? false;
      // Window bounds come from the client's own adhan-library computation
      // (only meaningful for the day being marked) — store them only when both
      // are given, and only in this branch, so an older client that never
      // sends them just leaves the field unset rather than storing a partial pair.
      entry.windowStart = windowStart ? new Date(windowStart) : undefined;
      entry.windowEnd = windowEnd ? new Date(windowEnd) : undefined;
      entry.missedReason = undefined;
    } else if (status === 'missed') {
      entry.location = undefined;
      entry.tasbeeh = false;
      entry.ayatulKursi = false;
      entry.windowStart = undefined;
      entry.windowEnd = undefined;
      entry.missedReason = missedReason;
      entry.qasr = undefined;
      entry.jam = undefined;
    } else {
      entry.location = undefined;
      entry.tasbeeh = false;
      entry.ayatulKursi = false;
      entry.windowStart = undefined;
      entry.windowEnd = undefined;
      entry.missedReason = undefined;
      entry.qasr = undefined;
      entry.jam = undefined;
    }

    // Counts that auto-mark added go with the tag they were added for.
    await takeBackCredit(userId, entry, {
      tasbeeh: entry.tasbeeh === true,
      ayatulKursi: entry.ayatulKursi === true,
    });

    await log.save();

    // Keep the kaza-debt counter in sync with explicit 'missed' taps only —
    // a past day that was simply never logged does not silently add debt,
    // matching how missedCount in analytics already works.
    const isMissed = entry.status === 'missed';
    if (isMissed && !wasMissed && !owedAgain)
      await salatDebtService.addOwnMiss(userId, prayer, d, wasOpen);
    else if (wasMissed !== isMissed)
      await salatDebtService.adjustDebt(userId, prayer, isMissed ? 1 : -1, d, undefined, true);

    return log;
  });
}

export async function updateNafl(
  userId: string,
  completed: boolean,
  types: NaflType[],
  rakat: number,
  date?: string,
  /** The moment of the tap, from the app (older apps: the server's clock). */
  completedAt?: string,
  /** The Hijri day of the tap: where a kind it adds is counted (older apps: not known). */
  day?: string
) {
  const d = date ?? todayDateString();
  return withLogRace(async () => {
    const log = await getOrCreateLog(userId, d);
    // Only a change of the prayers done is a new moment: changing the rakat is not.
    const same =
      log.nafl?.completed === completed &&
      [...(log.nafl?.types ?? [])].sort().join() === [...types].sort().join();

    const next = { completed, types, rakat: Math.max(2, rakat) };
    const at = believableMoment(completedAt) ?? new Date();
    const byDay = partsAfterTotal(plainNafl(log.nafl), next, day, at);

    log.nafl = {
      ...next,
      completedAt: !completed ? undefined : same ? log.nafl?.completedAt : at,
      ...(byDay.length ? { byDay } : {}),
    };

    await log.save();
    return log;
  });
}

/** A row's nafl as plain values (Mongoose arrays and sub-documents compare and copy badly). */
const plainNafl = (n: INaflEntry | undefined): INaflEntry | undefined =>
  n && {
    completed: n.completed,
    types: [...n.types],
    rakat: n.rakat,
    completedAt: n.completedAt,
    byDay: (n.byDay ?? []).map((p) => ({
      day: p.day,
      types: [...p.types],
      rakat: p.rakat,
      ...(p.completedAt ? { completedAt: p.completedAt } : {}),
    })),
  };

export interface NaflDayInput {
  /** The Hijri day, named by the date of its daylight. */
  day: string;
  /** The prayer date the person is on: the row new kinds go to (`day` or the day before). */
  date: string;
  completed: boolean;
  types: NaflType[];
  rakat: number;
  completedAt?: string;
}

/** Sets all the nafl of one Hijri day (Maghrib to Maghrib), which two rows share. */
export async function setNaflDay(userId: string, input: NaflDayInput): Promise<void> {
  const { day, date, completed, types } = input;
  const otherDate = date === day ? shiftDateStr(day, -1) : day;
  const at = believableMoment(input.completedAt) ?? new Date();
  await withLogRace(async () => {
    const found = await SalatLog.find({ userId, date: { $in: [date, otherDate] } });
    found.forEach(normaliseLegacyPrayers);
    const target = found.find((l) => l.date === date);
    const other = found.find((l) => l.date === otherDate);
    const next = setDay(
      plainNafl(target?.nafl),
      plainNafl(other?.nafl),
      day,
      { completed, types: [...new Set(types)], rakat: Math.max(2, input.rakat) },
      at
    );
    // A cleared day never creates a row, and the second row is only ever changed.
    if (target || next.target.completed) {
      const row = target ?? new SalatLog({ userId, date });
      row.nafl = next.target;
      await row.save();
    }
    if (other) {
      other.nafl = next.other;
      await other.save();
    }
  });
}

export interface NaflDay {
  day: string;
  completed: true;
  types: NaflType[];
  rakat: number;
  completedAt?: Date;
}

/** The nafl of each Hijri day from `from` to `to` that has any. Marks without a known Hijri
 * day (made before v5.214.0, or on a past date) are left out: they are on the Salat page. */
export async function getNaflDays(userId: string, from: string, to: string): Promise<NaflDay[]> {
  const rows = await SalatLog.find({
    userId,
    date: { $gte: shiftDateStr(from, -1), $lte: to },
    'nafl.byDay.0': { $exists: true },
  })
    .select('date nafl')
    .sort({ date: 1 })
    .lean();
  const days = new Map<string, NaflDay>();
  for (const part of rows.flatMap((r) => partsOf(r.nafl))) {
    if (part.day < from || part.day > to) continue;
    const seen = days.get(part.day);
    const at = [seen?.completedAt, part.completedAt].filter((d) => d !== undefined).at(-1);
    days.set(part.day, {
      day: part.day,
      completed: true,
      types: [...new Set([...(seen?.types ?? []), ...part.types])],
      rakat: (seen?.rakat ?? 0) + part.rakat,
      ...(at ? { completedAt: at } : {}),
    });
  }
  return [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}

/** Shift a YYYY-MM-DD date string by `delta` days (pure string math, no TZ). */
function shiftDateStr(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().substring(0, 10);
}

export async function getSalatHistory(userId: string, days: number, today?: string) {
  const end = today ?? todayDateString();
  const sinceStr = shiftDateStr(end, -(days - 1));
  return SalatLog.find({ userId, date: { $gte: sinceStr, $lte: end } }).sort({ date: 1 });
}

export interface SalatAnalyticsResult {
  periodDays: number;
  totalDays: number;
  totalPossiblePrayers: number;
  completedCount: number;
  kazaCount: number;
  missedCount: number;
  prayedTotal: number;
  mosqueCount: number;
  jamaatCount: number;
  homeCount: number;
  tasbeehCount: number;
  naflDays: number;
  fridayCount: number;
  jumuahAttendedCount: number;
  completionRate: number;
  currentStreak: number;
  bestStreak: number;
  perPrayer: Record<
    string,
    {
      completed: number;
      kaza: number;
      missed: number;
      pending: number;
      mosque: number;
      jamat: number;
      tasbeeh: number;
      currentStreak: number;
      bestStreak: number;
    }
  >;
  last7Days: Array<{ date: string; completed: number; total: number }>;
  /** `logged` is false when no SalatLog row exists for that date at all —
   * distinct from a row that exists with 0 prayers completed. The frontend
   * calendar heatmap uses this to render "no data" days differently from
   * "logged, nothing done" days (previously indistinguishable — both showed
   * the same 0-completed red cell). */
  calendarData: Array<{ date: string; completed: number; total: number; logged: boolean }>;
  weeklyMosqueTrend: Array<{
    weekStart: string;
    weekEnd: string;
    mosqueCount: number;
    prayedCount: number;
    rate: number;
  }>;
  /** Completion by day of week (JS getDay(): 0=Sun … 6=Sat), across the
   * whole window — e.g. "you miss Fajr on weekends more than weekdays". */
  byWeekday: Record<number, { completed: number; kaza: number; missed: number; total: number }>;
  /** Kaza debt repaid in the window (repayment taps on the debt card; the
   * clean-slate reset is not a repayment). Together with `completedCount`
   * (Done) and `kazaCount` (Kaza) it is the "How you prayed" breakdown.
   * This replaced the old "Prayer Timing" split, which was read from the
   * moment the Done button was tapped: people who fill in the whole day at
   * night would look late however they prayed (2026-11-28). */
  debtRepaidCount: number;
  /** Counts of the optional reason tag on prayers explicitly marked missed.
   * Prayers swept into 'missed' by the day-rollover, or marked missed
   * without picking a reason, are not counted here. */
  missedReasons: Record<string, number>;
}

/** Days read at a time while following a streak back. */
const STREAK_CHUNK_DAYS = 120;

/**
 * The streaks running on `today`: days with every prayer done (`all`), and each prayer on
 * its own. Read backwards in chunks, only as far as a streak is still alive.
 *
 * What Rayhanah excuses is neither done nor missed: a whole excused day, and for one
 * prayer's streak a day that excuses that prayer, is stepped over. It keeps the streak
 * alive and adds nothing to it. On a start or end day the prayers still owed decide.
 */
async function getRunningStreaks(
  userId: string,
  today: string,
  /** From this day on a day may still be unfinished without ending the streak. */
  openFrom: string,
  trackedFrom: string
): Promise<Record<'all' | PrayerId, number>> {
  const count = { all: 0, fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
  const alive = new Set(['all', ...PRAYER_IDS] as const);
  const floor = trackedFrom < today ? trackedFrom : today;
  let end = today;
  while (alive.size > 0 && end >= floor) {
    const chunkStart = shiftDateStr(end, -(STREAK_CHUNK_DAYS - 1));
    const start = chunkStart > floor ? chunkStart : floor;
    const [logs, excusedBy] = await Promise.all([
      SalatLog.find({ userId, date: { $gte: start, $lte: String(end) } })
        .select('date prayers')
        .lean(),
      getExcusedPrayersByDay(userId, start, end),
    ]);
    const byDate = new Map(logs.map((l) => [l.date, l]));
    for (let day = end; day >= start && alive.size > 0; day = shiftDateStr(day, -1)) {
      const owed = PRAYER_IDS.filter((pid) => !excusedBy.get(day)?.has(pid));
      const isDone = (pid: PrayerId): boolean => {
        const s = byDate.get(day)?.prayers?.[pid]?.status;
        return s === 'completed' || s === 'kaza';
      };
      for (const key of alive) {
        const mine = key === 'all' ? owed : owed.filter((pid) => pid === key);
        if (mine.length === 0) continue; // excused: stepped over
        if (mine.every(isDone)) count[key]++;
        else if (count[key] > 0 || day < openFrom) alive.delete(key);
      }
    }
    end = shiftDateStr(start, -1);
  }
  return count;
}

export async function getSalatAnalytics(
  userId: string,
  days: number,
  clientToday?: string,
  resetDate?: string,
  trackingStart?: string,
  /** Last day of a past window (a past month); never later than today. Its last day
   * is a finished day, unlike today. */
  until?: string,
  /** The earliest day still open (see sweepDay in the controller): only days before it
   * can be missed. */
  openDay?: string
): Promise<SalatAnalyticsResult> {
  const realToday = clientToday ?? todayDateString();
  const openFrom = openDay && openDay < realToday ? openDay : realToday;
  // The window's end: every "today" below is this day.
  const today = until && until < realToday ? until : realToday;
  // The heatmap is a fixed at-most-a-year view even when the stats window is
  // "all time" (thousands of days), so its cells and log fetch stay bounded.
  const calendarDays = Math.min(365, Math.max(days, 90));
  const logs = await getSalatHistory(userId, Math.max(calendarDays, days), today);

  const rawCutoff = shiftDateStr(today, -(days - 1));
  // Never count days before the user started tracking (account creation or
  // their first log, whichever is earlier) or before a reset: a day nobody
  // could have logged isn't a "missed" day, and a new user picking "this
  // month" or "1y" would otherwise be graded on a past they never had here.
  let statsCutoff = rawCutoff;
  if (resetDate && resetDate > statsCutoff) statsCutoff = resetDate;
  if (trackingStart && trackingStart > statsCutoff) statsCutoff = trackingStart;
  // A window that lies wholly before tracking began (e.g. a past month picked
  // before signup) collapses to the single day `today` rather than going
  // negative; the frontend shows "no data" for it via totalDays/logged flags.
  if (statsCutoff > today) statsCutoff = today;

  // Full window: all dates from statsCutoff to today (inclusive), whether or
  // not the user created a log row for them. A day with no row = 5 pending
  // prayers; on past days those count as missed. This gives an honest picture
  // of prayers skipped, not just prayers explicitly marked.
  const effectiveDays = Math.max(
    1,
    Math.round(
      (new Date(today + 'T12:00:00').getTime() - new Date(statsCutoff + 'T12:00:00').getTime()) /
        86_400_000
    ) + 1
  );

  const logMap = new Map(logs.map((l) => [l.date, l]));
  // Rest days (Rayhanah): salat is excused, so these days are neither missed nor
  // pending, do not count towards totals, and neither break nor extend a streak.
  const excused = await getExcusedDaySet(userId, statsCutoff, today);
  const held = await heldDates(userId); // waiting to be confirmed, so not missed
  // The start and end day of a Rayhanah episode: only some prayers are excused. Those
  // prayers are not owed (neither done nor missed, left out of the totals) and count as
  // done for a full day and for the streaks (utils/cycleExcusal.ts).
  const partialExcused = await getPartialExcusedMap(
    userId,
    shiftDateStr(today, -Math.max(calendarDays, days)),
    today
  );
  const excusedHere = (date: string, pid: PrayerId): boolean =>
    partialExcused.get(date)?.has(pid) ?? false;
  // A new person's first day: prayers that had begun before they started, unless marked by
  // hand, are neither missed nor part of the total.
  const first = await salatDebtService.getFirstDay(userId);
  const notCounted = (date: string, pid: PrayerId): boolean =>
    first?.date === date &&
    first.notCounted.includes(pid) &&
    (logMap.get(date)?.prayers[pid]?.status ?? 'pending') === 'pending';

  let completedCount = 0;
  let kazaCount = 0;
  let missedCount = 0;
  let mosqueCount = 0;
  let jamaatCount = 0;
  let homeCount = 0;
  let tasbeehCount = 0;
  let naflDays = 0;
  let fridayCount = 0;
  let jumuahAttendedCount = 0;

  const perPrayer: SalatAnalyticsResult['perPrayer'] = {};
  for (const pid of PRAYER_IDS) {
    perPrayer[pid] = {
      completed: 0,
      kaza: 0,
      missed: 0,
      pending: 0,
      mosque: 0,
      jamat: 0,
      tasbeeh: 0,
      currentStreak: 0,
      bestStreak: 0,
    };
  }

  const byWeekday: SalatAnalyticsResult['byWeekday'] = {};
  for (let w = 0; w < 7; w++) byWeekday[w] = { completed: 0, kaza: 0, missed: 0, total: 0 };
  const missedReasons: Record<string, number> = {};
  for (const r of MISSED_REASONS) missedReasons[r] = 0;

  // Iterate every date in the analytics window. Unlogged past days count as 5
  // missed prayers. Pending prayers on past logged days also count as missed.
  for (let i = 0; i < effectiveDays; i++) {
    const dateStr = shiftDateStr(statsCutoff, i);
    if (excused.has(dateStr)) continue;
    const isPast = dateStr < openFrom && !held.has(dateStr);
    const log = logMap.get(dateStr);

    const weekday = new Date(dateStr + 'T12:00:00').getDay();

    if (!log) {
      // No log row for this date. Past days = fully missed; today = all pending.
      if (isPast) {
        const owed = PRAYER_IDS.filter(
          (pid) => !excusedHere(dateStr, pid) && !notCounted(dateStr, pid)
        );
        missedCount += owed.length;
        for (const pid of owed) perPrayer[pid].missed++;
        byWeekday[weekday]!.missed += owed.length;
        byWeekday[weekday]!.total += owed.length;
      }
      // (today with no log: 5 pending — don't count against completion)
      continue;
    }

    for (const pid of PRAYER_IDS) {
      if (excusedHere(dateStr, pid) || notCounted(dateStr, pid)) continue; // not owed today
      const entry = log.prayers[pid];
      const s = entry?.status ?? 'pending';
      const loc = entry?.location;
      // On past days, an unresolved pending prayer counts as missed.
      const effective = s === 'pending' && isPast ? 'missed' : s;

      if (effective === 'completed') {
        completedCount++;
        perPrayer[pid].completed++;
        byWeekday[weekday]!.completed++;
        byWeekday[weekday]!.total++;
      } else if (effective === 'kaza') {
        kazaCount++;
        perPrayer[pid].kaza++;
        byWeekday[weekday]!.kaza++;
        byWeekday[weekday]!.total++;
      } else if (effective === 'missed') {
        missedCount++;
        perPrayer[pid].missed++;
        byWeekday[weekday]!.missed++;
        byWeekday[weekday]!.total++;
        const reason = entry?.missedReason;
        if (reason && Object.hasOwn(missedReasons, reason)) missedReasons[reason]!++;
      } else {
        perPrayer[pid].pending++;
      }

      if (effective === 'completed' || effective === 'kaza') {
        if (loc === 'mosque') {
          mosqueCount++;
          jamaatCount++;
          perPrayer[pid].mosque++;
        } else if (loc === 'jamat') {
          jamaatCount++;
          perPrayer[pid].jamat++;
        } else if (loc || !entry?.auto) {
          homeCount++; // an automatic mark without a place claims none
        }
        if (entry?.tasbeeh) {
          tasbeehCount++;
          perPrayer[pid].tasbeeh++;
        }
      }
    }
    if (log.nafl?.completed || log.tahajjud) naflDays++;

    // Jumu'ah — Friday's Dhuhr, prayed specifically at the mosque.
    if (new Date(dateStr + 'T12:00:00').getDay() === 5) {
      fridayCount++;
      const dhuhr = log.prayers.dhuhr;
      if (
        (dhuhr?.status === 'completed' || dhuhr?.status === 'kaza') &&
        dhuhr.location === 'mosque'
      ) {
        jumuahAttendedCount++;
      }
    }
  }

  const debtRepaidCount = await salatDebtService.getDebtRepaidTotal(userId, statsCutoff, today);

  const totalDays = Math.max(0, effectiveDays - excused.size);
  let leftOut = 0;
  for (let i = 0; i < effectiveDays; i++) {
    const date = shiftDateStr(statsCutoff, i);
    if (excused.has(date)) continue; // the whole day is out already
    leftOut += PRAYER_IDS.filter((pid) => excusedHere(date, pid) || notCounted(date, pid)).length;
  }
  const totalPossiblePrayers = totalDays * 5 - leftOut;
  const prayedTotal = completedCount + kazaCount;

  const isAllDone = (date: string): boolean => {
    const log = logMap.get(date);
    if (!log && !partialExcused.has(date)) return false; // a day with no log breaks the streak
    return PRAYER_IDS.every((pid) => {
      if (excusedHere(date, pid)) return true;
      const s = log?.prayers[pid]?.status;
      return s === 'completed' || s === 'kaza';
    });
  };

  let bestStreak = 0;
  let runStreak = 0;
  for (let i = 0; i < effectiveDays; i++) {
    const date = shiftDateStr(statsCutoff, i);
    if (excused.has(date)) continue; // a rest day neither breaks nor extends a streak
    runStreak = isAllDone(date) ? runStreak + 1 : 0;
    if (runStreak > bestStreak) bestStreak = runStreak;
  }

  // Per-prayer best runs: the same, for one prayer at a time (e.g. "42-day Fajr streak"). A
  // prayer excused that day neither breaks nor extends its run.
  const isPrayerDone = (pid: PrayerId, date: string): boolean => {
    const s = logMap.get(date)?.prayers[pid]?.status;
    return s === 'completed' || s === 'kaza';
  };
  for (const pid of PRAYER_IDS) {
    let run = 0;
    for (let i = 0; i < effectiveDays; i++) {
      const date = shiftDateStr(statsCutoff, i);
      if (excused.has(date) || excusedHere(date, pid)) continue;
      run = isPrayerDone(pid, date) ? run + 1 : 0;
      if (run > perPrayer[pid].bestStreak) perPrayer[pid].bestStreak = run;
    }
  }

  // The running streaks are not cut at the window: "this month" read 1 on the day after a
  // period that began the month, however long the streak before it was. They go back to the
  // first tracked day (or the last fresh start). A best run is never below the running one.
  const trackedFrom = [resetDate, trackingStart].reduce<string | undefined>(
    (max, d) => (d && (!max || d > max) ? d : max),
    undefined
  );
  const running = await getRunningStreaks(userId, today, openFrom, trackedFrom ?? statsCutoff);
  const currentStreak = running.all;
  bestStreak = Math.max(bestStreak, currentStreak);
  for (const pid of PRAYER_IDS) {
    perPrayer[pid].currentStreak = running[pid];
    perPrayer[pid].bestStreak = Math.max(perPrayer[pid].bestStreak, running[pid]);
  }

  // Weekly mosque attendance trend — 7-day buckets ending "today", oldest
  // first, capped at the last 12 weeks so a 1-year view doesn't render 52 bars.
  // Below 14 days, bucket by DAY instead — weekly buckets on a short window
  // (e.g. "current month so far" on the 8th) produce one real 7-day week
  // plus a lopsided 1-day leftover, with x-axis labels a day apart that read
  // as a bug (reported directly by a user looking at exactly this case; see
  // the identical fix in salatDebt.service.ts's getDebtHistory).
  const weeklyMosqueTrend: SalatAnalyticsResult['weeklyMosqueTrend'] = [];
  const mosqueBucketIsDaily = effectiveDays < 14;
  // Up to 12 buckets that together cover the WHOLE window: 7-day weeks for
  // windows up to 12 weeks, wider buckets beyond that (e.g. ~31 days for a
  // year) so a 90d/1y/all-time view isn't silently just its last 12 weeks.
  const bucketDays = mosqueBucketIsDaily ? 1 : Math.max(7, Math.ceil(effectiveDays / 12));
  const totalWeeks = mosqueBucketIsDaily ? effectiveDays : Math.ceil(effectiveDays / bucketDays);
  for (let w = totalWeeks - 1; w >= 0; w--) {
    const weekEnd = shiftDateStr(today, -(w * bucketDays));
    const weekStart = mosqueBucketIsDaily ? weekEnd : shiftDateStr(weekEnd, -(bucketDays - 1));
    const clampedStart = weekStart < statsCutoff ? statsCutoff : weekStart;
    let weekMosque = 0;
    let weekPrayed = 0;
    for (let d = clampedStart; d <= weekEnd; d = shiftDateStr(d, 1)) {
      const log = logMap.get(d);
      if (!log) continue;
      for (const pid of PRAYER_IDS) {
        const entry = log.prayers[pid];
        if (entry?.status === 'completed' || entry?.status === 'kaza') {
          weekPrayed++;
          if (entry.location === 'mosque') weekMosque++;
        }
      }
    }
    weeklyMosqueTrend.push({
      weekStart: clampedStart,
      weekEnd,
      mosqueCount: weekMosque,
      prayedCount: weekPrayed,
      rate: weekPrayed > 0 ? Math.round((weekMosque / weekPrayed) * 100) : 0,
    });
  }

  const countDone = (dateStr: string): number => {
    const log = logMap.get(dateStr);
    let done = 0;
    for (const pid of PRAYER_IDS) {
      const s = log?.prayers[pid]?.status;
      if (excusedHere(dateStr, pid) || s === 'completed' || s === 'kaza') done++;
    }
    return done;
  };

  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const dateStr = shiftDateStr(today, -i);
    last7Days.push({ date: dateStr, completed: countDone(dateStr), total: 5 });
  }

  const calendarData = [];
  for (let i = calendarDays - 1; i >= 0; i--) {
    const dateStr = shiftDateStr(today, -i);
    calendarData.push({
      date: dateStr,
      completed: countDone(dateStr),
      total: 5,
      logged: logMap.has(dateStr),
    });
  }

  const completionRate =
    totalPossiblePrayers > 0 ? Math.round((prayedTotal / totalPossiblePrayers) * 100) : 0;

  return {
    periodDays: days, // the originally-requested window (before reset clamp)
    totalDays, // actual days counted = effectiveDays (after reset clamp)
    totalPossiblePrayers,
    completedCount,
    kazaCount,
    missedCount,
    prayedTotal,
    mosqueCount,
    jamaatCount,
    homeCount,
    tasbeehCount,
    naflDays,
    fridayCount,
    jumuahAttendedCount,
    completionRate,
    currentStreak,
    bestStreak,
    perPrayer,
    last7Days,
    calendarData,
    weeklyMosqueTrend,
    byWeekday,
    debtRepaidCount,
    missedReasons,
  };
}

export interface JourneyPhase {
  index: number;
  from: string; // inclusive start date (YYYY-MM-DD)
  to: string | null; // inclusive end date, null = ongoing
  days: number;
  done: number; // completed + kaza
  missed: number;
  kaza: number;
  completionRate: number;
  resetNote: string | null;
}

/** The date someone signed up, at their place (`offset` in minutes east of UTC). */
export function signUpDate(createdAt: Date, offset = 0): string {
  return new Date(createdAt.getTime() + offset * 60_000).toISOString().substring(0, 10);
}

export async function getSalatJourney(
  userId: string,
  userCreatedAt: Date,
  resetHistory: Array<{ date: string; note: string }>,
  today: string,
  /** The place's offset, for the date of sign-up (older apps: the UTC date). */
  timezoneOffset = 0,
  openDay?: string
): Promise<JourneyPhase[]> {
  const accountStart = signUpDate(userCreatedAt, timezoneOffset);

  // Build phase windows: [accountStart, r0), [r0, r1), …, [rN, today]
  const resets = [...resetHistory].sort((a, b) => a.date.localeCompare(b.date));
  const boundaries: string[] = [accountStart, ...resets.map((r) => r.date)];

  const phases: JourneyPhase[] = [];
  for (let i = 0; i < boundaries.length; i++) {
    const from = boundaries.at(i);
    if (!from) continue;
    const to = i < boundaries.length - 1 ? shiftDateStr(boundaries.at(i + 1) ?? from, -1) : null;
    const phaseEnd = to ?? today;
    if (from > today) continue; // skip future phases

    const dayCount = Math.max(
      0,
      Math.round(
        (new Date(phaseEnd + 'T12:00:00').getTime() - new Date(from + 'T12:00:00').getTime()) /
          86_400_000
      ) + 1
    );

    // Reuse existing analytics — pass `from` as the resetDate so it acts as cutoff. A closed
    // phase ends on `until`, whose prayers are over; only the running one ends on today.
    const stats = await getSalatAnalytics(
      userId,
      Math.max(1, dayCount),
      today,
      from,
      undefined,
      phaseEnd,
      openDay
    );
    const resetNote = i < resets.length ? resets.at(i)?.note || null : null;

    phases.push({
      index: i,
      from,
      to,
      days: stats.totalDays,
      done: stats.prayedTotal,
      missed: stats.missedCount,
      kaza: stats.kazaCount,
      completionRate: stats.completionRate,
      resetNote,
    });
  }

  return phases.reverse(); // newest first
}

export interface BounceBack {
  /** False until there are enough days on both sides to say something real. */
  available: boolean;
  /** % of days with all five prayers done, among the days that followed a day with a missed prayer. */
  afterSlipRate: number | null;
  /** The same, among the days that followed a day with all five done. */
  afterFullRate: number | null;
  /** Days that followed a day with a missed prayer / a day with all five done. */
  afterSlipDays: number;
  afterFullDays: number;
}

const BOUNCE_MIN_SAMPLE = 5;
const BOUNCE_WINDOW_DAYS = 90;

/**
 * How you recover: after a day with a missed prayer, how often is the next day
 * a full one, next to how often a full day follows a full day. It reads only the
 * Done / Kaza / Miss marks, never the time a button was tapped (many people fill
 * a day in at night, so tap times say nothing about when they prayed). Replaced
 * the Isha-time vs Fajr card, which read tap times (2026-11-29).
 *
 * Only finished days are used (before today, and the day after must be before
 * today too), only from the first day anything was logged, and rest days
 * (Rayhanah) on either side are left out. A past day with nothing logged is a
 * day with missed prayers, as everywhere in the analytics.
 */
export async function getBounceBack(userId: string, today?: string): Promise<BounceBack> {
  const end = await openDayFor(userId, today ?? todayDateString());
  const since = shiftDateStr(end, -BOUNCE_WINDOW_DAYS);
  const [logs, excused] = await Promise.all([
    SalatLog.find({ userId, date: { $gte: since, $lte: end } })
      .select('date prayers')
      .sort({ date: 1 }),
    getExcusedDaySet(userId, since, end),
  ]);
  // A prayer excused on the start or end day of a Rayhanah episode counts as done.
  const partialExcused = await getPartialExcusedMap(userId, since, end);
  const firstDay = await salatDebtService.getFirstDay(userId);
  const first = logs[0]?.date;
  const none: BounceBack = {
    available: false,
    afterSlipRate: null,
    afterFullRate: null,
    afterSlipDays: 0,
    afterFullDays: 0,
  };
  if (!first) return none;

  const byDate = new Map(logs.map((l) => [l.date, l]));
  const isFull = (date: string): boolean => {
    const log = byDate.get(date);
    if (!log) return false;
    return PRAYER_IDS.every((pid) => {
      if (partialExcused.get(date)?.has(pid)) return true;
      const st = log.prayers[pid]?.status;
      return st === 'completed' || st === 'kaza';
    });
  };

  let slipDays = 0;
  let slipThenFull = 0;
  let fullDays = 0;
  let fullThenFull = 0;
  // Both days must be over: `d` and `d + 1` before today.
  for (let d = first; shiftDateStr(d, 1) < end; d = shiftDateStr(d, 1)) {
    const next = shiftDateStr(d, 1);
    if (excused.has(d) || excused.has(next)) continue;
    // A new person's first day, when only a part of it was theirs, is no slip.
    const part = firstDay?.notCounted.length ? firstDay.date : null;
    if ([d, next].some((x) => x === part && !isFull(x))) continue;
    if (isFull(d)) {
      fullDays++;
      if (isFull(next)) fullThenFull++;
    } else {
      slipDays++;
      if (isFull(next)) slipThenFull++;
    }
  }

  return {
    available: slipDays >= BOUNCE_MIN_SAMPLE && fullDays >= BOUNCE_MIN_SAMPLE,
    afterSlipRate: slipDays ? Math.round((slipThenFull / slipDays) * 100) : null,
    afterFullRate: fullDays ? Math.round((fullThenFull / fullDays) * 100) : null,
    afterSlipDays: slipDays,
    afterFullDays: fullDays,
  };
}

export async function deleteAllUserSalatLogs(userId: string): Promise<{ deletedCount: number }> {
  const result = await SalatLog.deleteMany({ userId });
  await salatDebtService.deleteDebt(userId);
  return { deletedCount: result.deletedCount ?? 0 };
}
