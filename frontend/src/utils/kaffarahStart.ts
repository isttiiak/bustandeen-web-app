import type { FastingSummary } from '../hooks/useFasting.js';

/**
 * The start date suggested for a kaffarah of `days` days; the person confirms or changes it (owner, 2026-12-30).
 * Running already: its own start date, else the first day of the latest run. Stopped before it was finished: the
 * same, so that it can go on. Anything else is a new kaffarah and begins today: a finished one, or one of the
 * other kind, must not count towards it.
 */
export function kaffarahStart(
  summary: Pick<FastingSummary, 'profile' | 'kaffarah'> | undefined,
  days: number,
  today: string
): { date: string; fromLog: boolean } {
  const fresh = { date: today, fromLog: false };
  if (!summary || summary.profile.kaffarah.targetDays !== days) return fresh;
  const { active, startDate } = summary.profile.kaffarah;
  const { currentRun, runStart } = summary.kaffarah;
  if (!active && (currentRun === 0 || currentRun >= days)) return fresh;
  if (startDate) return { date: startDate, fromLog: false };
  return runStart ? { date: runStart, fromLog: true } : fresh;
}
