/** How the 3 fasts of a broken oath are counted: the schools differ (Quran 5:89, issue 590). */
export type OathCount = 'in_a_row' | 'apart';

/** Days of fasting for a broken oath (Quran 5:89). */
export const OATH_DAYS = 3;

export interface KaffarahSettings {
  targetDays: number;
  startDate?: string | null;
  oathCount?: OathCount | null;
}

export interface KaffarahCount {
  /** The days that count now. With a start date, at most `targetDays`. */
  currentRun: number;
  /** True when a gap before `today` broke the run, so that `currentRun` is 0. */
  runStale: boolean;
  /** First day of the latest run, broken or not: what a start date is suggested from. */
  runStart: string | null;
}

/** The next calendar day of a YYYY-MM-DD date (no time zone). */
function nextDay(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().substring(0, 10);
}

/** Whether every day after `from` and before `to` is an excused one. */
function onlyExcusedBetween(
  from: string,
  to: string,
  isExcused: (date: string) => boolean
): boolean {
  for (let d = nextDay(from); d < to; d = nextDay(d)) if (!isExcused(d)) return false;
  return true;
}

/**
 * Counts a kaffarah from its completed fasts (`dates`, oldest first).
 *
 * The 60-day expiation must be consecutive (Ṣaḥīḥ al-Bukhārī 1936): a gap restarts the count. The one recognised
 * exception is ḥayḍ/nifās: the majority position is that a mandatory Sharīʿah-imposed break does NOT restart it,
 * she resumes where she left off once purified. Any other gap (illness, travel, forgetfulness) still breaks the
 * chain; the UI advises consulting a scholar for disputed cases. An announced Eid is such a gap whether or not a
 * fast was logged on it.
 *
 * The 3 days of an oath are counted the same way, unless the person chose that they may be apart: then every
 * kaffarah fast from the start date counts.
 *
 * With a start date a kaffarah that reached its days stays complete. Without one (started before v5.254.0 or in an
 * app that does not send it) nothing says which kaffarah an old fast was for, so an old finished one must not make
 * a new one look complete: the count then follows the latest run only.
 */
export function countKaffarah(
  dates: readonly string[],
  { targetDays, startDate, oathCount }: KaffarahSettings,
  today: string,
  isExcused: (date: string) => boolean
): KaffarahCount {
  const counted = startDate ? dates.filter((d) => d >= startDate) : dates;

  let run = 0;
  let runStart: string | null = null;
  let last: string | null = null;
  let finished = false;
  for (const date of counted) {
    if (last === null || !onlyExcusedBetween(last, date, isExcused)) {
      run = 0;
      runStart = date;
    }
    run++;
    last = date;
    if (startDate && run >= targetDays) finished = true;
  }

  if (startDate && targetDays === OATH_DAYS && oathCount === 'apart') {
    return { currentRun: Math.min(counted.length, targetDays), runStale: false, runStart };
  }
  if (finished) return { currentRun: targetDays, runStale: false, runStart };

  // A still-ongoing or just-ended cycle after the last fast does not count against her.
  const runStale = last !== null && !onlyExcusedBetween(last, today, isExcused);
  return { currentRun: runStale ? 0 : run, runStale, runStart };
}
