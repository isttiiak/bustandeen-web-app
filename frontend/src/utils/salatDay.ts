// Which days the salat screens read, write and send (time audit 2026-11-29). Prayers are
// stored by prayer date (dayModel.ts) whatever the day setting says.
//
// Maghrib mode is the one exception, until its own fix: its stored rows run from Maghrib
// to ʿAṣr under the date of that Maghrib, and the two kinds of row must not be mixed.
import { openPrayerDate, prayerDate } from './dayModel.js';
import { readSavedPlace } from './placeClock.js';
import { getDayStartMode, getTrackingDay } from './trackingDay.js';

const oldMaghribRows = () => getDayStartMode() === 'maghrib' && !!readSavedPlace();

/** The salat row of this moment: what "today" means for prayers. */
export function salatToday(now: Date = new Date()): string {
  return oldMaghribRows() ? getTrackingDay(now) : prayerDate(now);
}

/** The earliest salat row that is still open: only rows before it can be missed. */
export function salatOpenDay(now: Date = new Date()): string {
  return oldMaghribRows() ? getTrackingDay(now) : openPrayerDate(now);
}

/** The day parameters of every salat read: these reads run the missed-prayer sweep. */
export function salatDayQuery(now: Date = new Date()): string {
  const today = salatToday(now);
  const openDay = salatOpenDay(now);
  return openDay === today ? `today=${today}` : `today=${today}&openDay=${openDay}`;
}

/**
 * A salat statistics window: its cache key and its parameters. It ends on `until` (a past
 * month) or today, and stops counting misses at the earliest day still open, so Isha
 * prayed after midnight is not "missed" before the next Fajr.
 */
export function salatWindow(today = salatToday(), until?: string) {
  const openDay = salatOpenDay();
  const open = openDay < today ? openDay : null;
  return {
    key: [today, ...(until ? [until] : []), ...(open ? [{ open }] : [])],
    query: `today=${today}${until ? `&until=${until}` : ''}${open ? `&openDay=${open}` : ''}`,
  };
}
