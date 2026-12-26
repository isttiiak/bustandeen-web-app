import axios from 'axios';
import { ymdNoon } from '@bustandeen/core';
import { getHijriOffsetSource, readHijriInputs } from './islamicCalendar.js';
import { openDay } from './openDay.js';

/** The code on the server's refusal of a fast on a ḥarām day (backend `FAST_DAY_HARAM_CODE`). */
const FAST_DAY_HARAM_CODE = 'fast_day_haram';

/**
 * The person's own Hijri date of a fast's day, as their settings give it now, and whether it is certain (their own
 * offset, or a day their country's announced records fix) or a forecast. Sent with every logged fast and worked out
 * at the tap, so a queued fast keeps the day the person saw. The server refuses a fast only on a day that is ḥarām
 * by a CERTAIN date (native app task P7-02), never by a forecast: a forecast 1 Shawwāl can be a real 30th fast.
 */
export function hijriDayOf(date: string): {
  year: number;
  month: number;
  day: number;
  certain: boolean;
} {
  const s = getHijriOffsetSource(ymdNoon(date));
  return {
    year: s.hijri.year,
    month: s.hijri.month,
    day: s.hijri.day,
    // Core calls the person's own offset certain; a possible 30th is not, or that fast would be refused as Eid.
    certain: s.certain && openDay(readHijriInputs(), date) === null,
  };
}

/** The server refused the fast because its day is ḥarām by the person's own certain Hijri date. */
export const isHaramDayRefusal = (e: unknown): boolean =>
  axios.isAxiosError(e) &&
  e.response?.status === 400 &&
  (e.response.data as { code?: unknown } | undefined)?.code === FAST_DAY_HARAM_CODE;
