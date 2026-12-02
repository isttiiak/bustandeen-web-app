// Which days the salat screens read, write and send (time audit 2026-11-29). Prayers are
// stored by prayer date (dayModel.ts) whatever the day setting says.
import { openPrayerDate, prayerDate } from './dayModel.js';
import { readSavedPlace } from '@bustandeen/core';
import { calcPrayerTimesForDay, type PrayerTimesResult } from './prayerTimes.js';
import { getDayStartMode } from './trackingDay.js';

/** The salat row of this moment: what "today" means for prayers. */
export function salatToday(now: Date = new Date()): string {
  return prayerDate(now);
}

/** The earliest salat row that is still open: only rows before it can be missed. */
export function salatOpenDay(now: Date = new Date()): string {
  return openPrayerDate(now);
}

/**
 * Until v5.196.0 the Hijri day mode stored Fajr to ʿAṣr under the date before. This tells
 * the server that this app does not: the first time it marks the switch, so the two dates
 * around it are not counted as missed.
 */
const prayerDates = () => (getDayStartMode() === 'maghrib' ? '&prayerDates=1' : '');

/**
 * How many of today's five have begun. A person who starts now owes none of those: their
 * first day is counted from the next prayer (owner, 2026-11-30). Only the first read of a
 * new person is kept; `none`: no place, so the app does not count that day.
 */
const begun = (now: Date) => `&begun=${prayersDue(now) ?? 'none'}`;

/** The day parameters of every salat read: these reads run the missed-prayer sweep. */
export function salatDayQuery(now: Date = new Date()): string {
  const today = salatToday(now);
  const openDay = salatOpenDay(now);
  return `today=${today}${openDay === today ? '' : `&openDay=${openDay}`}${begun(now)}${prayerDates()}`;
}

/** The times of the prayer date at the place: before Fajr they are last evening's. Null
 * without a place. */
export function prayerDateTimes(now: Date = new Date()): PrayerTimesResult | null {
  const loc = readSavedPlace();
  if (!loc) return null;
  try {
    return calcPrayerTimesForDay(loc.latitude, loc.longitude, salatToday(now));
  } catch {
    return null;
  }
}

/** How many of the prayer date's five have begun at the place; null when that is not known
 * (no place, or a sun that does not set). */
export function prayersDue(now: Date = new Date()): number | null {
  const t = prayerDateTimes(now);
  if (!t) return null;
  const begins = [t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha];
  if (begins.some((d) => Number.isNaN(d.getTime()))) return null;
  return begins.filter((d) => d <= now).length;
}

/**
 * A salat statistics window: its cache key and its parameters. It ends on `until` (a past
 * month) or today, and stops counting misses at the earliest day still open, so Isha
 * prayed after midnight is not "missed" before the next Fajr.
 */
export function salatWindow(today = salatToday(), until?: string) {
  const now = new Date();
  const openDay = salatOpenDay(now);
  const open = openDay < today ? openDay : null;
  return {
    key: [today, ...(until ? [until] : []), ...(open ? [{ open }] : [])],
    query: `today=${today}${until ? `&until=${until}` : ''}${open ? `&openDay=${open}` : ''}${begun(now)}${prayerDates()}`,
  };
}
