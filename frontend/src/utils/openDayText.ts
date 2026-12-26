import type { TFunction } from 'i18next';
import type { OpenDay } from './openDay.js';

// The words for a day the moon has not settled yet (utils/openDay.ts), with the native app's wording.

type Num = (n: number) => string;

/** "30 Ramaḍān or 1 Shawwāl", or "1 or 2 Shawwāl" for the day after it; a caller adds the year. */
export function openHijriDay(open: OpenDay, t: TFunction, num: Num): string {
  const or = t('hijriMonths.or', 'or');
  const ramadan = t('hijriMonths.8', 'Ramaḍān');
  const shawwal = t('hijriMonths.9', 'Shawwāl');
  return open === 'thirtieth'
    ? `${num(30)} ${ramadan} ${or} ${num(1)} ${shawwal}`
    : `${num(1)} ${or} ${num(2)} ${shawwal}`;
}

/** The two day numbers an open day may have, for a place too small for words: "30/1", "1/2". */
export const openNumbers = (open: OpenDay, num: Num): string =>
  (open === 'thirtieth' ? [30, 1] : [1, 2]).map(num).join('/');

/** What the end of Ramadan leaves open about today: never that it is Eid, nor that it is a day to fast. */
export const openNote = (t: TFunction, open: OpenDay): string =>
  open === 'thirtieth'
    ? t(
        'ramadan.thirtiethOrEid',
        'Today is the 30th fast or Eid. Follow your local moon announcement.'
      )
    : t('ramadan.maybeEid', 'Today may be Eid al-Fiṭr. Follow your local moon announcement.');
