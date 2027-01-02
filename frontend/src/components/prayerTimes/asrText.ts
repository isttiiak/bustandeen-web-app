import { formatTime, type AsrPhase } from '@bustandeen/core';

/** When ʿAṣr ends, on Home and on the Prayer Times clock: both ends while its best time runs, then sunset. */
export function asrEndText(
  asr: AsrPhase,
  t: (key: string, fallback: string, values: Record<string, string>) => string
): string {
  return asr.best
    ? t('home.asrBestUntil', 'Best until {{best}}, ends at sunset {{sunset}}', {
        best: formatTime(asr.bestEnd),
        sunset: formatTime(asr.end),
      })
    : t('home.ishaLate', 'Best time has passed, still valid until {{time}}', {
        time: formatTime(asr.end),
      });
}
