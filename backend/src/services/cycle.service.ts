import CycleLog, { ICycleLog } from '../models/CycleLog.js';
import CycleProfile, { ICycleProfile } from '../models/CycleProfile.js';
import CycleDay, { ICycleDayContent } from '../models/CycleDay.js';
import FastingLog from '../models/FastingLog.js';
import {
  PRAYER_ORDER,
  excusedPrayersOn,
  excusedUntil,
  type CycleSchool,
  type EndMark,
  type FardPrayer,
  type StartMark,
} from '../utils/cycleExcusal.js';
import SocialProfile from '../models/SocialProfile.js';
import {
  encryptJson,
  decryptJson,
  decryptJsonForDisplay,
  fieldContexts,
} from '../utils/fieldCrypto.js';

const EMPTY_DAY_CONTENT: ICycleDayContent = { flow: null, symptoms: [], moods: [], garden: [] };

/**
 * Rayhanah Cycle — menstrual (hayd) & post-natal (nifas) tracking.
 *
 * Fiqh model (verified references live in the frontend education content):
 * - Salat during hayd/nifas is fully excused and never made up; missed
 *   Ramadan fasts ARE made up (Muslim 335).
 * - Everything else — dhikr, du'a, listening to Quran, knowledge, charity —
 *   remains open (Bukhari 305, Muslim 373).
 * - Bleeding beyond the madhab's maximum is istihada: prayer resumes with
 *   fresh wudu per prayer (Bukhari 306).
 */

const HAYD_MAX: Record<ICycleProfile['madhab'], number> = {
  hanafi: 10,
  majority: 15,
};
const NIFAS_MAX = 40; // Abu Dawud 311 (Shafi'i position of 60 noted in UI)

/** The list of fasts her days took begins with Ramadan 1448 (it starts about 8 February 2027).
 * Fasts of earlier years are the number she entered herself. The same day is in the website's
 * utils/fastsToMakeUp.ts. */
export const FIRST_FAST_LIST_DAY = '2027-02-01';

const DAY_STR_RE = /^\d{4}-\d{2}-\d{2}$/;

function shiftDateStr(dateStr: string, delta: number): string {
  const d = new Date(dateStr + 'T12:00:00.000Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round(
    (new Date(b + 'T12:00:00.000Z').getTime() - new Date(a + 'T12:00:00.000Z').getTime()) /
      86_400_000
  );
}

async function getOrCreateProfile(userId: string): Promise<ICycleProfile> {
  const existing = await CycleProfile.findOne({ userId });
  if (existing) return existing;
  try {
    return await CycleProfile.create({ userId });
  } catch (err) {
    // A first visit sends several requests at once: another one created it first.
    if ((err as { code?: number } | null)?.code !== 11000) throw err;
    const winner = await CycleProfile.findOne({ userId });
    if (!winner) throw err;
    return winner;
  }
}

export async function setMadhab(
  userId: string,
  madhab: ICycleProfile['madhab']
): Promise<ICycleProfile> {
  return await CycleProfile.findOneAndUpdate(
    { userId },
    { $set: { madhab, madhabChosen: true } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

/** Turning pregnancy ON needs a due date (so a week count can be shown);
 * turning it OFF always succeeds with no validation, same "revoking is never
 * blocked" principle as partner sync. */
export async function setPregnancy(
  userId: string,
  active: boolean,
  dueDate?: string
): Promise<ICycleProfile> {
  if (active && (!dueDate || !DAY_STR_RE.test(dueDate))) {
    const err = Object.assign(new Error('A valid due date is required to start pregnancy mode.'), {
      statusCode: 400,
    });
    throw err;
  }
  return await CycleProfile.findOneAndUpdate(
    { userId },
    { $set: { pregnancy: active ? { active: true, dueDate } : { active: false } } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

/** Weeks pregnant from a 40-week (280-day) gestation ending on `dueDate`,
 * clamped to a sane display range. Null if the numbers don't make sense. */
function weeksAlong(dueDate: string, today: string): number | null {
  const daysUntilDue = daysBetween(today, dueDate);
  const weeks = 40 - Math.ceil(daysUntilDue / 7);
  if (!Number.isFinite(weeks)) return null;
  return Math.max(0, Math.min(42, weeks));
}

interface CycleStatus {
  active: {
    type: 'hayd' | 'nifas';
    startDate: string;
    dayCount: number;
    maxDays: number;
    /** true once dayCount exceeds maxDays — show istihada guidance */
    beyondMax: boolean;
    /** Her choice past the longest days: prayers and fasts are open after this day. */
    lastExcusedDay: string | null;
    /** The day she last said it is still going. */
    stillGoingOn: string | null;
  } | null;
  prediction: {
    nextStart: string | null;
    avgCycleDays: number;
    avgPeriodDays: number;
    basedOnCycles: number;
  };
  madhab: ICycleProfile['madhab'];
  /** false: the default stands, she was never asked. */
  madhabChosen: boolean;
  partnerSync: { enabled: boolean; partnerUid: string | null };
  pregnancy: { active: boolean; dueDate: string | null; weeksAlong: number | null };
}

async function getStatus(userId: string, today: string): Promise<CycleStatus> {
  const [profile, logs] = await Promise.all([
    getOrCreateProfile(userId),
    CycleLog.find({ userId }).sort({ startDate: -1 }).limit(13),
  ]);

  const activeLog = logs.find((l) => l.endDate === null && l.startDate <= today) ?? null;
  const maxDays = activeLog?.type === 'nifas' ? NIFAS_MAX : HAYD_MAX[profile.madhab];

  let active: CycleStatus['active'] = null;
  if (activeLog) {
    const dayCount = daysBetween(activeLog.startDate, today) + 1;
    active = {
      type: activeLog.type,
      startDate: activeLog.startDate,
      dayCount,
      maxDays,
      beyondMax: dayCount > maxDays,
      lastExcusedDay: activeLog.lastExcusedDay ?? null,
      stillGoingOn: activeLog.stillGoingOn ?? null,
    };
  }

  // Predictions from completed hayd episodes only (nifas is not cyclical)
  const hayd = logs
    .filter((l) => l.type === 'hayd')
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const gaps: number[] = [];
  for (let i = 1; i < hayd.length; i++) {
    const prev = hayd.at(i - 1);
    const cur = hayd.at(i);
    if (!prev || !cur) continue;
    const g = daysBetween(prev.startDate, cur.startDate);
    if (g >= 15 && g <= 60) gaps.push(g); // ignore data-entry outliers
  }
  const lengths = hayd
    .filter((l) => l.endDate)
    .map((l) => daysBetween(l.startDate, excusedUntil(l) as string) + 1)
    .filter((n) => n >= 1 && n <= 15);

  const avgCycleDays = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : 28;
  const avgPeriodDays = lengths.length
    ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
    : 7;
  const lastStart = hayd.length ? hayd[hayd.length - 1]!.startDate : null;
  const isPregnant = !!profile.pregnancy?.active;
  // Predicting a "next period" while she's pregnant would be actively wrong
  // (periods stop during pregnancy) — suppress it rather than show a stale
  // or misleading forecast.
  const nextStart =
    !active && !isPregnant && lastStart ? shiftDateStr(lastStart, avgCycleDays) : null;

  return {
    active,
    prediction: {
      nextStart,
      avgCycleDays,
      avgPeriodDays,
      basedOnCycles: gaps.length,
    },
    madhab: profile.madhab,
    madhabChosen: profile.madhabChosen ?? false,
    partnerSync: {
      enabled: profile.partnerSyncEnabled,
      partnerUid: profile.partnerUid ?? null,
    },
    pregnancy: {
      active: isPregnant,
      dueDate: profile.pregnancy?.dueDate ?? null,
      weeksAlong:
        isPregnant && profile.pregnancy?.dueDate
          ? weeksAlong(profile.pregnancy.dueDate, today)
          : null,
    },
  };
}

export interface CycleSummary extends CycleStatus {
  logs: Array<{
    _id: string;
    type: string;
    startDate: string;
    endDate: string | null;
    startMark: StartMark | null;
    endMark: EndMark | null;
    lastExcusedDay: string | null;
  }>;
  /** The days on which her periods took the fast: ALL periods, unlike `logs`. `to` is null while
   * she is excused now. Her device picks the days of Ramadan, by her own Hijri dates. */
  fastEpisodes: Array<{ from: string; to: string | null }>;
  /** The start and end days that excuse only SOME prayers, with the prayers excused.
   * Kept for app versions that do not read `excusedDays` yet. */
  partialDays: Array<{ date: string; excused: FardPrayer[] }>;
  /** EVERY day that excuses a prayer, with the prayers excused: all five on the days inside
   * an episode, past episodes included, so a finished one keeps reading as excused. It
   * travels only in this response, which the client never saves on the device; do not copy
   * it into the salat responses, which are saved. */
  excusedDays: Array<{ date: string; excused: FardPrayer[] }>;
  /** Wellness notes for the last ~60 days (flow/symptoms/moods/garden) */
  days: Array<{
    date: string;
    flow: string | null;
    symptoms: string[];
    moods: string[];
    garden: string[];
  }>;
}

export async function getSummary(userId: string, today: string): Promise<CycleSummary> {
  const daysSince = shiftDateStr(today, -60);
  const [status, logs, days, fastEpisodes] = await Promise.all([
    getStatus(userId, today),
    CycleLog.find({ userId })
      .sort({ startDate: -1 })
      .limit(24)
      .select('type startDate endDate startMark endMark lastExcusedDay'),
    CycleDay.find({ userId, date: { $gte: daysSince, $lte: today } }).select('date enc'),
    getFastEpisodes(userId),
  ]);
  const earliest = logs.reduce((m, l) => (l.startDate < m ? l.startDate : m), today);
  const excusedDays = [...(await getExcusedPrayersByDay(userId, earliest, today))].map(
    ([date, excused]) => ({ date, excused: PRAYER_ORDER.filter((p) => excused.has(p)) })
  );
  return {
    ...status,
    partialDays: excusedDays.filter((d) => d.excused.length < PRAYER_ORDER.length),
    excusedDays,
    fastEpisodes,
    logs: logs.map((l) => ({
      _id: String(l._id),
      type: l.type,
      startDate: l.startDate,
      endDate: l.endDate,
      startMark: l.startMark
        ? {
            slot: l.startMark.slot,
            prayed: l.startMark.prayed ?? null,
            enough: l.startMark.enough ?? null,
          }
        : null,
      endMark: l.endMark ? { slot: l.endMark.slot, enough: l.endMark.enough ?? null } : null,
      lastExcusedDay: l.lastExcusedDay ?? null,
    })),
    days: days.map((d) => {
      // Display only: an unreadable note shows as empty here, and saving over it is refused (upsertDay).
      const content =
        decryptJsonForDisplay<ICycleDayContent>(d.enc, fieldContexts.cycleDay(userId, d.date)) ??
        EMPTY_DAY_CONTENT;
      return { date: d.date, ...content };
    }),
  };
}

/** The days on which a period began after Maghrib: the fast of such a day had ended by then. */
export async function lateStartDays(userId: string): Promise<Set<string>> {
  const rows = await CycleLog.find({ userId, 'startMark.slot': { $in: ['maghrib', 'isha'] } })
    .select('startDate')
    .lean();
  return new Set(rows.map((r) => r.startDate));
}

async function getFastEpisodes(userId: string): Promise<CycleSummary['fastEpisodes']> {
  const [rows, late] = await Promise.all([
    CycleLog.find({ userId })
      .sort({ startDate: 1 })
      .select('startDate endDate lastExcusedDay')
      .lean(),
    lateStartDays(userId),
  ]);
  const lateStarts = rows.map((r) => r.startDate).filter((d) => late.has(d));
  // "No, I did not complete it" is a broken fast: that day is still to be made up.
  const notKept = new Set(
    (lateStarts.length
      ? await FastingLog.find({ userId, date: { $in: lateStarts }, status: 'broken' })
          .select('date')
          .lean()
      : []
    ).map((l) => l.date)
  );
  return rows.flatMap((r) => {
    const kept = late.has(r.startDate) && !notKept.has(r.startDate);
    const from = kept ? shiftDateStr(r.startDate, 1) : r.startDate;
    const to = excusedUntil(r);
    return to !== null && to < from ? [] : [{ from, to }];
  });
}

export interface CycleHistory {
  logs: Array<{ type: 'hayd' | 'nifas'; startDate: string; endDate: string | null }>;
  days: Array<{ date: string; flow: string | null; symptoms: string[]; moods: string[] }>;
}

/** Everything she logged, oldest first, for the report and the CSV she makes on her own device.
 * The summary holds only the last 24 episodes and 60 days of notes, so a "full" export built
 * from it would leave the rest out. No prayer, school or garden data: a doctor may read it. */
export async function getHistory(userId: string, today: string): Promise<CycleHistory> {
  const [logs, days] = await Promise.all([
    CycleLog.find({ userId }).sort({ startDate: 1 }).select('type startDate endDate').lean(),
    CycleDay.find({ userId, date: { $lte: today } })
      .sort({ date: 1 })
      .select('date enc')
      .lean(),
  ]);
  return {
    logs: logs.map((l) => ({ type: l.type, startDate: l.startDate, endDate: l.endDate })),
    days: days.flatMap((d) => {
      const note = decryptJsonForDisplay<ICycleDayContent>(
        d.enc,
        fieldContexts.cycleDay(userId, d.date)
      );
      if (!note) return [];
      const { flow = null, symptoms = [], moods = [] } = note;
      return flow || symptoms.length || moods.length
        ? [{ date: d.date, flow, symptoms, moods }]
        : [];
    }),
  };
}

export interface CycleDayResult extends ICycleDayContent {
  date: string;
}

export async function upsertDay(
  userId: string,
  input: {
    date: string;
    flow?: string | null;
    symptoms?: string[];
    moods?: string[];
    garden?: string[];
  }
): Promise<CycleDayResult> {
  const existing = await CycleDay.findOne({ userId, date: input.date }).select('enc');
  // Strict: a note that exists but cannot be read throws, so it is never saved over as an empty day.
  const current =
    decryptJson<ICycleDayContent>(existing?.enc, fieldContexts.cycleDay(userId, input.date)) ??
    EMPTY_DAY_CONTENT;
  const next: ICycleDayContent = {
    flow: input.flow !== undefined ? input.flow : current.flow,
    symptoms: input.symptoms !== undefined ? input.symptoms : current.symptoms,
    moods: input.moods !== undefined ? input.moods : current.moods,
    garden: input.garden !== undefined ? input.garden : current.garden,
  } as ICycleDayContent;
  await CycleDay.findOneAndUpdate(
    { userId, date: input.date },
    {
      $set: { enc: encryptJson(next, fieldContexts.cycleDay(userId, input.date)) },
      $setOnInsert: { userId, date: input.date },
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
  return { date: input.date, ...next };
}

export async function startCycle(
  userId: string,
  date: string,
  type: 'hayd' | 'nifas',
  startMark?: StartMark,
  madhab?: ICycleProfile['madhab']
): Promise<{ ok: boolean; error?: string; log?: ICycleLog }> {
  if (!DAY_STR_RE.test(date)) return { ok: false, error: 'Invalid date' };

  const open = await CycleLog.findOne({ userId, endDate: null });
  if (open) return { ok: false, error: 'A cycle is already active — end it first.' };

  // No overlap with a completed episode. The new one is open, so it runs into any that ends
  // on this date or later, also one that starts after it.
  const overlapping = await CycleLog.findOne({ userId, endDate: { $gte: date } }).sort({
    startDate: 1,
  });
  if (overlapping) {
    return {
      ok: false,
      error:
        overlapping.startDate <= date
          ? 'That date is inside an already-logged cycle.'
          : 'Those dates overlap an already-logged cycle.',
    };
  }

  try {
    const log = await CycleLog.create({
      userId,
      type,
      startDate: date,
      endDate: null,
      startMark: startMark ?? null,
    });
    if (madhab) await setMadhab(userId, madhab);
    return { ok: true, log };
  } catch (err) {
    return duplicateCycleAnswer(err, userId);
  }
}

/**
 * A duplicate-key error from the cycle collection is an answer, not a crash:
 * either another request opened a cycle first (the one-open-cycle index) or a
 * cycle already starts on that day. Anything else is rethrown.
 */
async function duplicateCycleAnswer(
  err: unknown,
  userId: string
): Promise<{ ok: boolean; error?: string }> {
  if ((err as { code?: number } | null)?.code !== 11000) throw err;
  const open = await CycleLog.findOne({ userId, endDate: null }).select('_id');
  return {
    ok: false,
    error: open
      ? 'A cycle is already active — end it first.'
      : 'A cycle already starts on that date.',
  };
}

/**
 * Log a COMPLETED past episode in one step (history backfill) — start and end
 * together. Rejects overlap with any existing episode and future dates. A day
 * without an answer (she does not remember, or an older app) stays excused as a whole.
 */
export async function addPastCycle(
  userId: string,
  input: {
    startDate: string;
    endDate: string;
    type: 'hayd' | 'nifas';
    today: string;
    startMark?: StartMark;
    endMark?: EndMark;
    madhab?: ICycleProfile['madhab'];
  }
): Promise<{ ok: boolean; error?: string; log?: ICycleLog }> {
  const { startDate, endDate, type, today } = input;
  if (!DAY_STR_RE.test(startDate) || !DAY_STR_RE.test(endDate))
    return { ok: false, error: 'Invalid date' };
  if (endDate < startDate) return { ok: false, error: 'End date is before the start date.' };
  if (endDate >= today)
    return {
      ok: false,
      error: 'Past cycles must end before today — use "My period started" for a current one.',
    };
  const len = daysBetween(startDate, endDate) + 1;
  if (len > 60)
    return { ok: false, error: 'That episode is longer than 60 days — please split it.' };

  // Overlap check against every existing episode (incl. active)
  const clash = await CycleLog.findOne({
    userId,
    startDate: { $lte: endDate },
    $or: [{ endDate: null }, { endDate: { $gte: startDate } }],
  });
  if (clash) return { ok: false, error: 'Those dates overlap an already-logged cycle.' };

  const log = await CycleLog.create({
    userId,
    type,
    startDate,
    endDate,
    startMark: input.startMark ?? null,
    endMark: input.endMark ?? null,
  });
  if (input.madhab) await setMadhab(userId, input.madhab);
  return { ok: true, log };
}

/** Her chosen last excused day says nothing once it lies outside the episode. On its last day it
 * stays: that is her answer too, and she is not asked again. */
function dropSpentChoice(log: ICycleLog): void {
  const chosen = log.lastExcusedDay;
  if (chosen && (chosen < log.startDate || (log.endDate !== null && chosen > log.endDate)))
    log.lastExcusedDay = null;
}

export async function endCycle(
  userId: string,
  date: string,
  endMark?: EndMark
): Promise<{ ok: boolean; error?: string; log?: ICycleLog }> {
  if (!DAY_STR_RE.test(date)) return { ok: false, error: 'Invalid date' };

  const open = await CycleLog.findOne({ userId, endDate: null });
  if (!open) return { ok: false, error: 'No active cycle to end.' };
  if (date < open.startDate) return { ok: false, error: 'End date is before the start date.' };

  open.endDate = date;
  open.endMark = endMark ?? null;
  dropSpentChoice(open);
  await open.save();
  return { ok: true, log: open };
}

/**
 * Edit an episode's dates — or REOPEN it (endDate null) when it was ended too
 * early (Istiak: a sister marked the end, the flow returned hours later, and
 * the only path back was deleting the whole cycle WITH its daily notes).
 * Daily wellness notes live in CycleDay docs keyed by date, so editing or
 * reopening here never touches them.
 */
export async function editCycleLog(
  userId: string,
  logId: string,
  input: {
    startDate?: string;
    endDate?: string | null;
    /** Her answers for the dates being saved; without them a changed day has none. */
    startMark?: StartMark;
    endMark?: EndMark;
    /** Her last excused day past the longest days; null takes the choice back. */
    lastExcusedDay?: string | null;
    stillGoingOn?: string;
  }
): Promise<{ ok: boolean; error?: string; log?: ICycleLog }> {
  const log = await CycleLog.findOne({ userId, _id: logId });
  if (!log) return { ok: false, error: 'Cycle not found.' };

  const startDate = input.startDate ?? log.startDate;
  const endDate = input.endDate === undefined ? log.endDate : input.endDate;

  if (!DAY_STR_RE.test(startDate)) return { ok: false, error: 'Invalid start date' };
  if (endDate !== null && !DAY_STR_RE.test(endDate))
    return { ok: false, error: 'Invalid end date' };
  if (endDate !== null && endDate < startDate)
    return { ok: false, error: 'End date is before the start date.' };
  if (endDate !== null && daysBetween(startDate, endDate) + 1 > 60) {
    return { ok: false, error: 'That episode is longer than 60 days — please split it.' };
  }

  if (input.lastExcusedDay && input.lastExcusedDay < startDate)
    return { ok: false, error: 'The last excused day is before the start date.' };

  if (endDate === null) {
    // Reopening: only ONE cycle may be open, and only the most recent
    // episode can resume (a later episode would contradict it).
    const otherOpen = await CycleLog.findOne({ userId, endDate: null, _id: { $ne: log._id } });
    if (otherOpen) return { ok: false, error: 'Another cycle is already active.' };
    const later = await CycleLog.findOne({
      userId,
      _id: { $ne: log._id },
      startDate: { $gt: log.startDate },
    });
    if (later) return { ok: false, error: 'Only your most recent cycle can be reopened.' };
  }

  // Overlap check against every OTHER episode
  const clash = await CycleLog.findOne({
    userId,
    _id: { $ne: log._id },
    ...(endDate === null
      ? { $or: [{ endDate: null }, { endDate: { $gte: startDate } }] }
      : {
          startDate: { $lte: endDate },
          $or: [{ endDate: null }, { endDate: { $gte: startDate } }],
        }),
  });
  if (clash) return { ok: false, error: 'Those dates overlap another logged cycle.' };

  // Different dates no longer match the answers about when it began and ended.
  if (startDate !== log.startDate) log.startMark = null;
  if (endDate !== log.endDate) log.endMark = null;
  if (input.startMark) log.startMark = input.startMark;
  if (input.endMark && endDate !== null) log.endMark = input.endMark;
  log.startDate = startDate;
  log.endDate = endDate;
  if (input.lastExcusedDay !== undefined) log.lastExcusedDay = input.lastExcusedDay;
  if (input.stillGoingOn) log.stillGoingOn = input.stillGoingOn;
  dropSpentChoice(log);
  try {
    await log.save();
  } catch (err) {
    const answer = await duplicateCycleAnswer(err, userId);
    return { ok: false, error: answer.error?.replace('A cycle is', 'Another cycle is') };
  }
  return { ok: true, log };
}

export async function deleteLog(userId: string, logId: string): Promise<boolean> {
  const res = await CycleLog.deleteOne({ userId, _id: logId });
  return res.deletedCount > 0;
}

/**
 * Which of these users are excused (inside an active or logged episode) on
 * `date`? One query for the whole leaderboard. Used ONLY server-side for the
 * Noor substitution — the result must never appear in an API response.
 */
export async function getExcusedSet(userIds: string[], date: string): Promise<Set<string>> {
  if (!userIds.length) return new Set();
  const rows = await CycleLog.find({
    userId: { $in: userIds },
    startDate: { $lte: date },
    $or: [{ endDate: null }, { endDate: { $gte: date } }],
  }).select('userId endDate lastExcusedDay');
  return new Set(rows.filter((r) => (excusedUntil(r) ?? date) >= date).map((r) => r.userId));
}

/** All excused day-intervals for one user (for the all-time Noor walk). */
export async function getExcusedIntervals(
  userId: string
): Promise<Array<{ start: string; end: string | null }>> {
  const rows = await CycleLog.find({ userId }).select('startDate endDate lastExcusedDay');
  return rows.map((r) => ({ start: r.startDate, end: excusedUntil(r) }));
}

/**
 * Tells whether a date lies inside any episode, its start and end day included. For the
 * streaks of acts that are lifted from her or that the schools differ on (fasting, reciting
 * the Quran): such a day with nothing logged is no miss, so it neither breaks the streak nor
 * adds to it. A day on which she did log something counts as usual. Zikr is open to her in
 * every school, so its streak does not use this.
 *
 * Only for what the person sees themselves. A streak shown to friends must not use it: one
 * that survives a week of nothing would tell them why.
 */
export async function getRestDayTest(userId: string): Promise<(date: string) => boolean> {
  const intervals = await getExcusedIntervals(userId);
  return (date) => intervals.some((iv) => iv.start <= date && (iv.end === null || date <= iv.end));
}

/** Every episode with its answers, and the user's school: what the prayer-level rules read. */
async function loadExcusal(userId: string): Promise<{
  school: CycleSchool;
  episodes: Array<{
    startDate: string;
    endDate: string | null;
    startMark: StartMark | null;
    endMark: EndMark | null;
    lastExcusedDay: string | null;
  }>;
}> {
  const [rows, profile] = await Promise.all([
    CycleLog.find({ userId }).select('startDate endDate startMark endMark lastExcusedDay'),
    CycleProfile.findOne({ userId }).select('madhab'),
  ]);
  return {
    school: profile?.madhab ?? 'majority',
    episodes: rows.map((r) => ({
      startDate: r.startDate,
      endDate: r.endDate,
      startMark: r.startMark
        ? {
            slot: r.startMark.slot,
            prayed: r.startMark.prayed ?? null,
            enough: r.startMark.enough ?? null,
          }
        : null,
      endMark: r.endMark ? { slot: r.endMark.slot, enough: r.endMark.enough ?? null } : null,
      lastExcusedDay: r.lastExcusedDay ?? null,
    })),
  };
}

/** The prayers excused on each day from..to that is not an ordinary day: the whole day
 * (five prayers) or part of it (the start and end day of an episode with answers). */
export async function getExcusedPrayersByDay(
  userId: string,
  from: string,
  to: string
): Promise<Map<string, Set<FardPrayer>>> {
  const { school, episodes } = await loadExcusal(userId);
  const out = new Map<string, Set<FardPrayer>>();
  for (const ep of episodes) {
    const start = ep.startDate > from ? ep.startDate : from;
    const last = excusedUntil(ep) ?? to;
    const end = last < to ? last : to;
    for (let d = start; d <= end; d = nextDay(d)) {
      const excused = excusedPrayersOn(ep, d, school, to);
      if (excused.size > 0) out.set(d, excused);
    }
  }
  return out;
}

/**
 * The set of excused (Rayhanah rest) days between `from` and `to` inclusive: the days
 * on which ALL five prayers are excused. Salat is not owed and cannot be "missed" on
 * these days, so kaza accrual and the salat analytics leave them out. The start and
 * end day of an episode whose answers excuse only some prayers are ordinary days here:
 * see getPartialExcusedMap for their excused prayers. Server-side only: this never
 * goes into a response to anyone but the user.
 */
export async function getExcusedDaySet(
  userId: string,
  from: string,
  to: string
): Promise<Set<string>> {
  const days = new Set<string>();
  for (const [day, excused] of await getExcusedPrayersByDay(userId, from, to)) {
    if (excused.size === PRAYER_ORDER.length) days.add(day);
  }
  return days;
}

/** Days with only SOME prayers excused (the start and end day of an episode), by day. */
export async function getPartialExcusedMap(
  userId: string,
  from: string,
  to: string
): Promise<Map<string, Set<FardPrayer>>> {
  const partial = new Map<string, Set<FardPrayer>>();
  for (const [day, excused] of await getExcusedPrayersByDay(userId, from, to)) {
    if (excused.size < PRAYER_ORDER.length) partial.set(day, excused);
  }
  return partial;
}

function nextDay(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + 1);
  return dt.toISOString().slice(0, 10);
}

/**
 * Opt-in, revocable partner status-sharing. Sharing is deliberately narrow:
 * the partner must already be a mutual friend (reuses the existing, proven
 * friend graph rather than a new invite mechanism), and what's ever shared
 * is a single boolean ("on her cycle" / "not") — see statsForUser's use of
 * this in social.service.ts, which only ever reads `enabled`+`partnerUid`
 * and computes the boolean itself from data that already never leaves the
 * server unfiltered.
 */
export async function setPartnerSync(
  userId: string,
  input: { enabled: boolean; partnerUid?: string }
): Promise<{ ok: boolean; error?: string; enabled: boolean; partnerUid: string | null }> {
  if (!input.enabled) {
    // Revoking is always allowed, no validation — a partner must never be
    // able to block her from turning this off.
    await CycleProfile.findOneAndUpdate(
      { userId },
      { $set: { partnerSyncEnabled: false, partnerUid: null } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    return { ok: true, enabled: false, partnerUid: null };
  }

  const partnerUid = input.partnerUid;
  if (!partnerUid) {
    return { ok: false, error: 'Choose a friend to share with.', enabled: false, partnerUid: null };
  }
  if (partnerUid === userId) {
    return { ok: false, error: 'You cannot link yourself.', enabled: false, partnerUid: null };
  }

  const mine = await SocialProfile.findOne({ userId }).select('friends');
  if (!mine?.friends.includes(partnerUid)) {
    return {
      ok: false,
      error: 'You can only share with someone already on your friends list.',
      enabled: false,
      partnerUid: null,
    };
  }

  await CycleProfile.findOneAndUpdate(
    { userId },
    { $set: { partnerSyncEnabled: true, partnerUid } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  return { ok: true, enabled: true, partnerUid };
}

/**
 * Ends cycle-status sharing between two people, whichever of them turned it on.
 * Sharing belongs to one friendship: without this, the choice outlived it and
 * started again by itself when the two connected later. Called when a
 * friendship ends (unfriend, block) and when a new one begins, which also
 * covers choices left over from before this existed.
 */
export async function endPartnerShareBetween(a: string, b: string): Promise<void> {
  await CycleProfile.updateMany(
    {
      $or: [
        { userId: a, partnerUid: b },
        { userId: b, partnerUid: a },
      ],
    },
    { $set: { partnerSyncEnabled: false, partnerUid: null } }
  );
}

/**
 * Which of `uids` are currently sharing their cycle status with `viewerUid`?
 * One query for the whole leaderboard, mirroring getExcusedSet's shape —
 * called from social.service.ts right alongside it.
 */
export async function getPartnerShareSet(uids: string[], viewerUid: string): Promise<Set<string>> {
  if (!uids.length) return new Set();
  const rows = await CycleProfile.find({
    userId: { $in: uids },
    partnerSyncEnabled: true,
    partnerUid: viewerUid,
  }).select('userId');
  return new Set(rows.map((r) => r.userId));
}

export interface BodyStats {
  heightCm: number | null;
  weightKg: number | null;
  bmi: number | null;
}

export async function getBodyStats(userId: string): Promise<BodyStats> {
  const profile = await CycleProfile.findOne({ userId }).select('bodyStatsEncrypted');
  if (!profile?.bodyStatsEncrypted) return { heightCm: null, weightKg: null, bmi: null };
  const raw = decryptJsonForDisplay<{ heightCm?: number; weightKg?: number }>(
    profile.bodyStatsEncrypted,
    fieldContexts.bodyStats(userId)
  );
  const h = raw?.heightCm ?? null;
  const w = raw?.weightKg ?? null;
  const bmi = h && w ? Math.round((w / ((h / 100) * (h / 100))) * 10) / 10 : null;
  return { heightCm: h, weightKg: w, bmi };
}

export async function updateBodyStats(
  userId: string,
  input: { heightCm?: number | null; weightKg?: number | null }
): Promise<BodyStats> {
  const profile = await getOrCreateProfile(userId);
  const existing = profile.bodyStatsEncrypted
    ? (decryptJson<{ heightCm?: number; weightKg?: number }>(
        profile.bodyStatsEncrypted,
        fieldContexts.bodyStats(userId)
      ) ?? {})
    : {};
  const merged: { heightCm?: number; weightKg?: number } = { ...existing };
  // A number sets the value, null removes it, undefined leaves it untouched.
  if (input.heightCm !== undefined) {
    if (input.heightCm === null) delete merged.heightCm;
    else merged.heightCm = input.heightCm;
  }
  if (input.weightKg !== undefined) {
    if (input.weightKg === null) delete merged.weightKg;
    else merged.weightKg = input.weightKg;
  }
  // Nothing left to store: drop the ciphertext entirely rather than keep an
  // encrypted empty object.
  profile.bodyStatsEncrypted = Object.keys(merged).length
    ? encryptJson(merged, fieldContexts.bodyStats(userId))
    : undefined;
  await profile.save();
  const h = merged.heightCm ?? null;
  const w = merged.weightKg ?? null;
  const bmi = h && w ? Math.round((w / ((h / 100) * (h / 100))) * 10) / 10 : null;
  return { heightCm: h, weightKg: w, bmi };
}
