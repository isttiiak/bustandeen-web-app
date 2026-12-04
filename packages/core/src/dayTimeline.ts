// The day timeline of the Prayer Times page: the five prayers, the forbidden windows, the nafl windows and sunset,
// as dated entries in time order. Moved from the website's frontend/src/components/prayerTimes/timeline.ts with no
// rule change. It gives ids, kinds and instants only: labels, notes and hadith stay with each host, keyed by id.
import { addDaysYmd, placeYmd, type SavedPlace } from './placeClock.js';
import {
  calcPrayerTimesForDay,
  getForbiddenWindows,
  getPrayerEndTime,
  type PrayerTimesResult,
} from './prayerTimes.js';

export type DayTimelinePrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type DayTimelineForbiddenId = 'forbidden-sunrise' | 'forbidden-zenith' | 'forbidden-sunset';
export type DayTimelineNaflId = 'ishraq-duha' | 'awwabin' | 'tahajjud';
export type DayTimelineEventId = 'sunset';
export type DayTimelineId =
  DayTimelinePrayerId | DayTimelineForbiddenId | DayTimelineNaflId | DayTimelineEventId;

export interface DayTimelinePrayer {
  kind: 'prayer';
  id: DayTimelinePrayerId;
  time: Date;
  /** ʿIshāʾ: its best end, the Islamic midnight (halfway from ʿIshāʾ to the Fajr that closes the night). */
  endTime: Date;
  /** ʿIshāʾ only, and only before Fajr: the window's final end, that Fajr. */
  finalEndTime?: Date;
}
export interface DayTimelineEvent {
  kind: 'event';
  id: DayTimelineEventId;
  time: Date;
}
export interface DayTimelineForbidden {
  kind: 'forbidden';
  id: DayTimelineForbiddenId;
  start: Date;
  end: Date;
}
export interface DayTimelineNafl {
  kind: 'nafl';
  id: DayTimelineNaflId;
  start: Date;
  end: Date;
}
export type DayTimelineEntry =
  DayTimelinePrayer | DayTimelineEvent | DayTimelineForbidden | DayTimelineNafl;

const DAY_MS = 86_400_000;

function entryTime(e: DayTimelineEntry): number {
  return e.kind === 'prayer' || e.kind === 'event' ? e.time.getTime() : e.start.getTime();
}

/**
 * The day timeline for `times` (the saved place's day) at the instant `now`.
 *
 * - Ishrāq/Ḍuḥā: from the end of the sunrise window (sunrise + 20 min) to the start of the Istiwāʾ window.
 * - Forbidden windows: exactly `getForbiddenWindows` (sunrise to +20 min, 10 min before Ẓuhr to Ẓuhr, the 17 min
 *   before sunset), so Home and this timeline cannot drift apart.
 * - Awwābīn: Maghrib to ʿIshāʾ.
 * - Before Fajr the night that is ending is shown: ʿIshāʾ comes from yesterday's place day (when the place is
 *   known), the night closes at today's Fajr, and ʿIshāʾ's `finalEndTime` is that Fajr. After Fajr the night is
 *   tonight's, closing at today's Fajr + 24 h.
 * - Tahajjud: the last third of that night. ʿIshāʾ's best end: its middle (the Islamic midnight).
 *
 * Entries are sorted by start (prayers and events by their time); equal times keep the order above.
 */
export function dayTimeline(
  times: PrayerTimesResult,
  place: SavedPlace | null,
  now: Date
): DayTimelineEntry[] {
  // Before today's Fajr we are still in last night's ʿIshāʾ/Tahajjud window.
  const isBeforeFajr = now < times.fajr;
  let ishaTime: Date;
  let nightEnd: Date; // the Fajr that closes this night
  if (isBeforeFajr && place) {
    const yesterday = addDaysYmd(placeYmd(place.latitude, place.longitude, now), -1);
    ishaTime = calcPrayerTimesForDay(place.latitude, place.longitude, yesterday).isha;
    nightEnd = times.fajr;
  } else {
    ishaTime = times.isha;
    nightEnd = new Date(times.fajr.getTime() + DAY_MS);
  }

  const nightDuration = nightEnd.getTime() - ishaTime.getTime();
  const tahajjudStart = new Date(ishaTime.getTime() + (nightDuration * 2) / 3);
  const islamicMidnight = new Date((ishaTime.getTime() + nightEnd.getTime()) / 2);

  const [sunriseWindow, zenithWindow, sunsetWindow] = getForbiddenWindows(times);

  const entries: DayTimelineEntry[] = [
    { kind: 'prayer', id: 'fajr', time: times.fajr, endTime: getPrayerEndTime('fajr', times) },
    {
      kind: 'forbidden',
      id: 'forbidden-sunrise',
      start: sunriseWindow!.start,
      end: sunriseWindow!.end,
    },
    { kind: 'nafl', id: 'ishraq-duha', start: sunriseWindow!.end, end: zenithWindow!.start },
    {
      kind: 'forbidden',
      id: 'forbidden-zenith',
      start: zenithWindow!.start,
      end: zenithWindow!.end,
    },
    { kind: 'prayer', id: 'dhuhr', time: times.dhuhr, endTime: getPrayerEndTime('dhuhr', times) },
    { kind: 'prayer', id: 'asr', time: times.asr, endTime: getPrayerEndTime('asr', times) },
    {
      kind: 'forbidden',
      id: 'forbidden-sunset',
      start: sunsetWindow!.start,
      end: sunsetWindow!.end,
    },
    { kind: 'event', id: 'sunset', time: times.sunset },
    {
      kind: 'prayer',
      id: 'maghrib',
      time: times.maghrib,
      endTime: getPrayerEndTime('maghrib', times),
    },
    { kind: 'nafl', id: 'awwabin', start: times.maghrib, end: times.isha },
    {
      kind: 'prayer',
      id: 'isha',
      time: ishaTime,
      endTime: islamicMidnight,
      ...(isBeforeFajr ? { finalEndTime: nightEnd } : {}),
    },
    { kind: 'nafl', id: 'tahajjud', start: tahajjudStart, end: nightEnd },
  ];

  return entries.sort((a, b) => entryTime(a) - entryTime(b));
}
