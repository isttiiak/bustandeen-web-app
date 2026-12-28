// Which days the salat screens read, write and send (time audit 2026-11-29). Prayers are
// stored by prayer date (dayModel.ts) whatever the day setting says.
import {
  openPrayerDate,
  prayerDate,
  readSavedPlace,
  calcPrayerTimesForDay,
  type PrayerTimesResult,
  getDayStartMode,
  addDaysYmd,
} from '@bustandeen/core';
import type { PrayerId } from '../hooks/useSalatLog.js';
import {
  getMusafir,
  getMusafirHistory,
  jamAllowed,
  musafirAppliesTo,
  wasTravelPrayer,
} from './musafir.js';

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

/**
 * When "Auto-mark prayers" marks a prayer of the running prayer date: the moment its time is
 * over. ʿAṣr's is the real sunset, not the earlier end the app shows, and ʿIshāʾ's is the next
 * Fajr. A traveller who may join two prayers can still pray the first in the second's time, so
 * it waits for that one. Null without a place.
 */
export function autoMarkAt(prayer: PrayerId, now: Date = new Date()): Date | null {
  const t = prayerDateTimes(now);
  const loc = readSavedPlace();
  if (!t || !loc) return null;
  const day = salatToday(now);
  const trip = getMusafir();
  const mayJoin = (a: PrayerId, b: PrayerId) =>
    !!trip &&
    jamAllowed(trip.school) &&
    musafirAppliesTo(trip, day, a) &&
    musafirAppliesTo(trip, day, b);
  const nextFajr = () =>
    calcPrayerTimesForDay(loc.latitude, loc.longitude, addDaysYmd(day, 1)).fajr;
  const ends: Record<PrayerId, () => Date> = {
    fajr: () => t.sunrise,
    dhuhr: () => (mayJoin('dhuhr', 'asr') ? t.sunset : t.asr),
    asr: () => t.sunset,
    maghrib: () => (mayJoin('maghrib', 'isha') ? nextFajr() : t.isha),
    isha: nextFajr,
  };
  const end = ends[prayer]();
  return Number.isNaN(end.getTime()) ? null : end;
}

/** The running date's prayers whose time is over. ʿIshāʾ is over with the date itself. */
export function closedPrayers(now: Date = new Date()): PrayerId[] {
  return (['fajr', 'dhuhr', 'asr', 'maghrib'] as const).filter((p) => {
    const end = autoMarkAt(p, now);
    return end !== null && end <= now;
  });
}

/** What the server needs for "Auto-mark prayers"; it has no place and does no marking for
 * anyone who has not turned the mode on. */
const autoMark = (now: Date) => {
  const closed = closedPrayers(now);
  // Also when the journey ended later today: this Friday's Dhuhr was still no Jumu'ah.
  const travel = wasTravelPrayer(getMusafir(), getMusafirHistory(), salatToday(now), 'dhuhr');
  return `${closed.length > 0 ? `&closed=${closed.join(',')}` : ''}${travel ? '&travel=1' : ''}`;
};

/** The day parameters of every salat read: these reads run the missed-prayer sweep. */
export function salatDayQuery(now: Date = new Date()): string {
  const today = salatToday(now);
  const openDay = salatOpenDay(now);
  return `today=${today}${openDay === today ? '' : `&openDay=${openDay}`}${begun(now)}${prayerDates()}${autoMark(now)}`;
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
    query: `today=${today}${until ? `&until=${until}` : ''}${open ? `&openDay=${open}` : ''}${begun(now)}${prayerDates()}${autoMark(now)}`,
  };
}
