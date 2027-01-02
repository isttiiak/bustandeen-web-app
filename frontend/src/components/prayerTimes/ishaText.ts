import { formatTime, type IshaPhase } from '@bustandeen/core';

/** When ʿIshāʾ ends, on Home and on the Prayer Times clock: better before the middle of the night, then until Fajr.
 * Far north in summer ʿIshāʾ can begin after the middle: then only its end is said. */
export function ishaEndText(
  isha: IshaPhase,
  t: (key: string, fallback: string, values: Record<string, string>) => string
): string {
  const time = formatTime(isha.end);
  if (isha.best) return t('home.ishaBetterBefore', 'Better before {{time}}', { time });
  return isha.middle
    ? t('home.ishaBetterEarlier', 'Better earlier, still valid until {{time}}', { time })
    : `${t('common.ends', 'Ends', {})} ${time}`;
}
