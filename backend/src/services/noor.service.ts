import SalatLog, { PRAYER_IDS } from '../models/SalatLog.js';
import FastingLog from '../models/FastingLog.js';
import QuranLog from '../models/QuranLog.js';
import QuranProfile from '../models/QuranProfile.js';
import ZikrGoal from '../models/ZikrGoal.js';
import ZikrDaily from '../models/ZikrDaily.js';
import { getExcusedPrayersByDay } from './cycle.service.js';
import type { SecretArea } from '../models/SocialProfile.js';

/** Areas to leave out of a series: the "secret deeds" of someone seen by a
 * friend. Their own Noor is always computed with nothing left out. */
export type NoorMask = Partial<Record<SecretArea, boolean>>;

/**
 * Noor v2: the daily score behind the friends circle and the navbar capsules.
 * One formula for a day, used for today, past days, the weekly average and the
 * all-time total, so the numbers can never disagree with each other.
 *
 * A day starts at 0 and can only go UP as the day goes on (nothing is
 * pro-rated by the clock, so a score never falls while you do nothing wrong).
 *
 *   Ordinary day (max 100)
 *     50  fard prayers, 10 each (kaza of the day's prayer counts)
 *     15  zikr today vs your own daily goal
 *     15  Quran today (reading or listening) vs your own daily goal
 *     10  steadiness: 1 per day of your run of active days, up to 10, and only
 *         once you have done something TODAY (no head start for a long streak)
 *     10  extras, 5 each, best two of: fasting (completed), nafl prayer,
 *         salawat/istighfar
 *
 *   Excused day (Rayhanah, max 100) - prayer and fasting are paused, so:
 *     40  zikr vs goal   40  Quran (listening counts) vs goal
 *     10  steadiness     10  salawat/istighfar
 *
 * The day an episode starts or ends, when only some prayers are excused, gets the better of
 * the two: the prayers she prayed count, and it is never below a rest day (audit M10).
 *
 * An "active day" (for steadiness) is any day with a non-zero base score.
 */
const NOOR_WEIGHTS = {
  salatEach: 10,
  zikr: 15,
  quran: 15,
  steadyMax: 10,
  extraEach: 5,
  excused: { zikr: 40, quran: 40, salawat: 10 },
} as const;

export interface DayInputs {
  salatDone: number;
  zikr: number;
  zikrGoal: number;
  quran: number;
  quranGoal: number;
  fasted: boolean;
  nafl: boolean;
  salawat: boolean;
  excused: boolean;
}

export interface DayNoor {
  score: number;
  /** Number of distinct good acts done that day. A tie-break, not a score. */
  acts: number;
  /** Score before the steadiness bonus; > 0 means an active day. */
  base: number;
  /** Raw inputs of the day, kept for the weekly totals in the friends circle. */
  detail?: {
    salat: number;
    zikr: number;
    quran: number;
    fasted: boolean;
    goalMet: boolean;
    excused: boolean;
  };
}

const ratio = (n: number, goal: number): number => Math.min(1, goal > 0 ? n / goal : n > 0 ? 1 : 0);

/** Score for one day, given the length of the active-day run that ends on it. */
export function computeDayNoor(i: DayInputs, activeRun: number): DayNoor {
  let base: number;
  let extrasCount: number;
  if (i.excused) {
    extrasCount = i.salawat ? 1 : 0;
    base =
      Math.round(ratio(i.zikr, i.zikrGoal) * NOOR_WEIGHTS.excused.zikr) +
      Math.round(ratio(i.quran, i.quranGoal) * NOOR_WEIGHTS.excused.quran) +
      extrasCount * NOOR_WEIGHTS.excused.salawat;
  } else {
    const candidates = (i.fasted ? 1 : 0) + (i.nafl ? 1 : 0) + (i.salawat ? 1 : 0);
    extrasCount = Math.min(2, candidates);
    base =
      Math.min(5, i.salatDone) * NOOR_WEIGHTS.salatEach +
      Math.round(ratio(i.zikr, i.zikrGoal) * NOOR_WEIGHTS.zikr) +
      Math.round(ratio(i.quran, i.quranGoal) * NOOR_WEIGHTS.quran) +
      extrasCount * NOOR_WEIGHTS.extraEach;
  }
  const steady = base > 0 ? Math.min(NOOR_WEIGHTS.steadyMax, Math.max(1, activeRun)) : 0;
  const acts =
    (i.excused ? 0 : Math.min(5, i.salatDone)) +
    (i.zikr > 0 ? 1 : 0) +
    (i.quran > 0 ? 1 : 0) +
    extrasCount;
  return { score: base + steady, acts, base };
}

function shift(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().substring(0, 10);
}

const SALAWAT_DB_REGEX = 'salawat|ṣalawāt|durud|darood|salat.?.?ala|istighfar|astaghfir';

/**
 * Daily Noor for every day in `from`..`to` (inclusive), keyed by YYYY-MM-DD.
 * Loads a few extra days before `from` so the steadiness run is right on the
 * first day requested. Days with no activity are present with score 0.
 */
async function loadNoorSeries(
  userId: string,
  from: string,
  to: string,
  mask: NoorMask = {}
): Promise<Map<string, DayNoor>> {
  const loadFrom = shift(from, -NOOR_WEIGHTS.steadyMax);
  const [salatLogs, zikrRows, quranLogs, fastLogs, zikrGoalDoc, quranProfile, excusedBy] =
    await Promise.all([
      SalatLog.find({ userId, date: { $gte: loadFrom, $lte: to } }).select(
        'date prayers nafl tahajjud'
      ),
      ZikrDaily.aggregate([
        {
          $match: {
            userId,
            date: {
              $gte: new Date(loadFrom + 'T00:00:00.000Z'),
              $lt: new Date(shift(to, 1) + 'T00:00:00.000Z'),
            },
          },
        },
        {
          $group: {
            _id: '$date',
            total: { $sum: '$count' },
            salawat: {
              $sum: {
                $cond: [
                  {
                    $regexMatch: { input: '$zikrType', regex: SALAWAT_DB_REGEX, options: 'i' },
                  },
                  '$count',
                  0,
                ],
              },
            },
          },
        },
      ]) as Promise<Array<{ _id: Date; total: number; salawat: number }>>,
      QuranLog.find({ userId, date: { $gte: loadFrom, $lte: to } }).select('date pages ayat'),
      FastingLog.find({ userId, status: 'completed', date: { $gte: loadFrom, $lte: to } }).select(
        'date'
      ),
      ZikrGoal.findOne({ userId }),
      QuranProfile.findOne({ userId }).select('dailyGoalAyat'),
      getExcusedPrayersByDay(userId, loadFrom, to),
    ]);

  const zikrGoal = zikrGoalDoc?.dailyTarget ?? 100;
  const quranGoal = quranProfile?.dailyGoalAyat ?? 20;

  const salatByDay = new Map<string, number>();
  const naflDays = new Set<string>();
  for (const log of salatLogs) {
    let done = 0;
    for (const pid of PRAYER_IDS) {
      const st = log.prayers[pid]?.status;
      if (st === 'completed' || st === 'kaza') done++;
    }
    salatByDay.set(log.date, done);
    if (log.nafl?.completed || log.tahajjud) naflDays.add(log.date);
  }
  const zikrByDay = new Map<string, number>();
  const salawatDays = new Set<string>();
  for (const r of zikrRows) {
    // Bucket convention: the UTC date part equals the user's local date
    const k = new Date(r._id).toISOString().split('T')[0] ?? '';
    zikrByDay.set(k, (zikrByDay.get(k) ?? 0) + r.total);
    if ((r.salawat ?? 0) > 0) salawatDays.add(k);
  }
  const quranByDay = new Map(
    quranLogs.map((l) => [l.date, Math.round((l.ayat ?? 0) + (l.pages ?? 0) * 10)])
  );
  const fastDays = new Set(fastLogs.map((l) => l.date));

  const out = new Map<string, DayNoor>();
  let run = 0;
  for (let day = loadFrom; day <= to; day = shift(day, 1)) {
    const inputs: DayInputs = {
      salatDone: mask.salat ? 0 : (salatByDay.get(day) ?? 0),
      zikr: mask.zikr ? 0 : (zikrByDay.get(day) ?? 0),
      zikrGoal,
      quran: mask.quran ? 0 : (quranByDay.get(day) ?? 0),
      quranGoal,
      fasted: mask.fasting ? false : fastDays.has(day),
      nafl: mask.salat ? false : naflDays.has(day),
      salawat: mask.zikr ? false : salawatDays.has(day),
      excused: excusedBy.has(day),
    };
    // First learn whether the day is active (extends or resets the run), then
    // score it with the run length that ends on it.
    const partly = excusedBy.has(day) && excusedBy.get(day)!.size < PRAYER_IDS.length;
    const scored = (activeRun: number): DayNoor => {
      const rest = computeDayNoor(inputs, activeRun);
      if (!partly) return rest;
      const ordinary = computeDayNoor({ ...inputs, excused: false }, activeRun);
      return ordinary.base > rest.base ? ordinary : rest;
    };
    run = scored(1).base > 0 ? run + 1 : 0;
    const result = scored(run);
    if (day >= from) {
      out.set(day, {
        ...result,
        detail: {
          salat: inputs.salatDone,
          zikr: inputs.zikr,
          quran: inputs.quran,
          fasted: inputs.fasted,
          goalMet: inputs.zikrGoal > 0 && inputs.zikr >= inputs.zikrGoal,
          excused: inputs.excused,
        },
      });
    }
  }
  return out;
}

/** The Friday on or before `day` (the app's week runs Friday to Thursday). */
export function weekStartFriday(day: string): string {
  const dow = new Date(day + 'T12:00:00Z').getUTCDay(); // 0 Sun .. 5 Fri .. 6 Sat
  return shift(day, -((dow + 2) % 7));
}

/** Totals for the days of this Fri-Thu week BEFORE today (today's chips are added by the caller). */
interface WeekTotals {
  salat: number;
  zikr: number;
  quran: number;
  fasts: number;
  activeDays: number;
  /** Days of the week so far, including today. */
  days: number;
}

export interface NoorSummary {
  today: DayNoor;
  weekPast: WeekTotals;
  /** Average daily Noor this Fri-Thu week so far (days with nothing count 0). */
  week: number;
  /** Average of the user's active days in the previous 14, or null with fewer than 3. */
  usual: number | null;
}

export async function getNoorSummary(
  userId: string,
  today: string,
  mask: NoorMask = {}
): Promise<NoorSummary> {
  const weekStart = weekStartFriday(today);
  const from = shift(today, -14);
  const series = await loadNoorSeries(userId, from, today, mask);
  const todayNoor = series.get(today) ?? { score: 0, acts: 0, base: 0 };

  let weekSum = 0;
  let weekDays = 0;
  const weekPast: WeekTotals = { salat: 0, zikr: 0, quran: 0, fasts: 0, activeDays: 0, days: 0 };
  for (let d = weekStart; d <= today; d = shift(d, 1)) {
    const day = series.get(d);
    weekSum += day?.score ?? 0;
    weekDays++;
    if (d === today || !day?.detail) continue;
    const x = day.detail;
    // A day excused by the cycle is shown like any other active day (privacy):
    // prayer and fasting are filled in from the real effort, as for today.
    weekPast.salat += x.excused
      ? Math.max(x.salat, Math.round(5 * Math.min(1, day.score / 100)))
      : x.salat;
    weekPast.fasts += (x.excused ? x.goalMet : x.fasted) ? 1 : 0;
    weekPast.zikr += x.zikr;
    weekPast.quran += x.quran;
    if (day.base > 0) weekPast.activeDays++;
  }
  weekPast.days = weekDays;

  const past: number[] = [];
  for (let d = from; d < today; d = shift(d, 1)) {
    const s = series.get(d)?.score ?? 0;
    if (s > 0) past.push(s);
  }
  const usual = past.length >= 3 ? Math.round(past.reduce((a, b) => a + b, 0) / past.length) : null;

  return { today: todayNoor, weekPast, week: weekDays ? Math.round(weekSum / weekDays) : 0, usual };
}

/** Sum of daily Noor over the last 365 days. `mask` leaves out the areas a
 * friend keeps secret (the All time tab, U3), never the user's own. */
export async function getAllTimeNoor(
  userId: string,
  end: string,
  mask: NoorMask = {}
): Promise<number> {
  const series = await loadNoorSeries(userId, shift(end, -364), end, mask);
  let total = 0;
  for (const v of series.values()) total += v.score;
  return total;
}
