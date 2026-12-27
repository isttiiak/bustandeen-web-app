import type { CycleActive, CycleSummary } from '../hooks/useCycle.js';
import { daysBetween } from './cycleStats.js';

// What the Rayhanah page asks, and whether a running period still excuses a day. Pure, so that
// every screen and the tests read the same rule.

type Log = CycleSummary['logs'][number];

/** The last day an episode excuses: its end, or the day she chose. null while it is open. */
function excusedUntil(
  ep: Pick<Log, 'endDate'> & { lastExcusedDay?: string | null | undefined }
): string | null {
  const chosen = ep.lastExcusedDay ?? null;
  if (chosen === null) return ep.endDate;
  return ep.endDate === null || chosen < ep.endDate ? chosen : ep.endDate;
}

/** Whether the running period excuses this date. Once she has chosen her last excused day, the
 * days after it are ordinary ones, although she goes on noting the bleeding. */
export function activeExcuses(active: CycleActive | null | undefined, date: string): boolean {
  if (!active || date < active.startDate) return false;
  return !active.lastExcusedDay || date <= active.lastExcusedDay;
}

/** Whether her period took the FAST of this date. A period that began after Maghrib did not take
 * that day's fast: it had ended by then. */
export function takesFast(summary: CycleSummary | undefined, date: string, today: string): boolean {
  if (!summary) return false;
  if (summary.fastEpisodes)
    return summary.fastEpisodes.some((e) => e.from <= date && date <= (e.to ?? today));
  return summary.logs.some((l) => {
    const end = excusedUntil(l) ?? (summary.active ? today : l.startDate);
    return l.startDate <= date && date <= end;
  });
}

/** Whether the RUNNING period takes the fast of this date: the rest card in place of the log. */
export function restsFromFast(summary: CycleSummary | undefined, date: string): boolean {
  const active = summary?.active;
  if (!active || !activeExcuses(active, date)) return false;
  return date !== active.startDate || takesFast(summary, date, date);
}

const lengthOf = (l: Log): number => daysBetween(l.startDate, excusedUntil(l)!) + 1;

/** Her usual number of days, from the finished periods she logged. null without any. */
export function usualLength(summary: CycleSummary, exceptId?: string): number | null {
  const days = summary.logs
    .filter((l) => l.type === 'hayd' && l.endDate && l._id !== exceptId)
    .map(lengthOf)
    .filter((n) => n >= 1 && n <= 15);
  return days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : null;
}

export interface LastDayQuestion {
  log: Log;
  /** Counted from the first day, today included while it is open. */
  dayCount: number;
  maxDays: number;
  /** Shorter than the longest length, or null. */
  usual: number | null;
  /** The last day she can choose. */
  latest: string;
}

const NIFAS_MAX = 40;
/** A finished period is asked about only while it is recent. */
const ASK_FINISHED_FOR_DAYS = 30;

/** The period whose last excused day she can choose: it passed the longest days of her school. */
export function lastDayQuestion(
  summary: CycleSummary | undefined,
  today: string
): LastDayQuestion | null {
  const log = summary?.logs[0];
  if (!summary || !log) return null;
  if (
    log.endDate === null ? !summary.active : daysBetween(log.endDate, today) > ASK_FINISHED_FOR_DAYS
  )
    return null;
  const latest = log.endDate ?? today;
  const dayCount = daysBetween(log.startDate, latest) + 1;
  const maxDays = log.type === 'nifas' ? NIFAS_MAX : summary.madhab === 'hanafi' ? 10 : 15;
  if (dayCount <= maxDays) return null;
  const usual = log.type === 'hayd' ? usualLength(summary, log._id) : null;
  return {
    log,
    dayCount,
    maxDays,
    usual: usual !== null && usual < maxDays ? usual : null,
    latest,
  };
}

/** She has not chosen yet: until then no day is counted as missed. */
export const lastDayUnanswered = (q: LastDayQuestion | null): boolean =>
  q !== null && !q.log.lastExcusedDay;

/** The same question while the period goes on: Home and the rest cards lead her to it. */
export const lastDayWaits = (summary: CycleSummary | undefined, today: string): boolean =>
  !!summary?.active && lastDayUnanswered(lastDayQuestion(summary, today));

/** Days past her usual length before "Is it still going?", and between two such questions. */
const ASK_AFTER = 2;

/** Whether to ask "Is it still going?": a period she forgot to end keeps excusing her days. */
export function asksStillGoing(summary: CycleSummary | undefined, today: string): boolean {
  const active = summary?.active;
  if (!summary || !active || active.type !== 'hayd') return false;
  // Past the longest days the other question takes over.
  if (active.beyondMax || active.lastExcusedDay) return false;
  const usual = usualLength(summary) ?? summary.prediction.avgPeriodDays;
  if (active.dayCount < usual + ASK_AFTER) return false;
  return !active.stillGoingOn || daysBetween(active.stillGoingOn, today) >= ASK_AFTER;
}
