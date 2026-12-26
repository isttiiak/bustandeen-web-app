// Ramadan window resolution — fully client-side via getHijriDate (umalqura +
// the user's ±2 day moon-sighting adjustment), consistent with every other
// hijri-dependent feature (CLAUDE.md convention).
import { getHijriDate, readHijriInputs, type HijriDaySource } from './islamicCalendar.js';
import { openRamadan, type OpenRamadan } from './openDay.js';
import { fastDate } from '@bustandeen/core';

/** Core's window, with the 30th that is only possible until Shawwāl is announced (utils/openDay.ts). */
export type RamadanWindow = OpenRamadan;

/**
 * Resolve the current Ramadan (if we're inside it) or the next one: core's ramadanWindow
 * (@bustandeen/core fasting.ts) from the fast date, with the person's Hijri settings.
 */
export function getRamadanWindow(): RamadanWindow {
  // No Islamic calendar in this browser: no window, as before.
  if (!getHijriDate())
    return {
      active: false,
      todayNumber: null,
      days: [],
      daysUntil: 0,
      hijriYear: null,
      possible30: null,
    };
  const w = openRamadan(fastDate(), readHijriInputs());

  // DEV/PREVIEW ONLY: `?preview=live` pretends we are inside Ramadan so the
  // live tracker can be designed and reviewed outside the month. It never
  // changes what is logged — the day grid still carries the real Ramadan
  // dates, and the flag has to be typed into the URL by hand.
  const previewLive =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'live';
  if (!previewLive || w.active || !w.days.length) return w;
  return { ...w, active: true, todayNumber: 1, daysUntil: 0 };
}

/** What "Expected around" rests on (v5.178.0), as the Ramadan calendars say it:
 *  - `announced`: the country's record of this Ramadan's start;
 *  - `forecast`: the country's latest record carried forward;
 *  - `manual`: Umm al-Qura with the user's own day adjustment;
 *  - `ummAlQura`: no record, Umm al-Qura alone. */
export type RamadanStartBasis =
  { kind: 'announced' | 'forecast'; country: string } | { kind: 'manual' | 'ummAlQura' };

/** `source`: the Hijri source of Ramadan's first day (getHijriOffsetSource). */
export function ramadanStartBasis(source: HijriDaySource, hijriYear: number): RamadanStartBasis {
  if (source.source === 'manual') return { kind: 'manual' };
  const r = source.record;
  if (source.source !== 'country' || !r) return { kind: 'ummAlQura' };
  const announced = r.hijriYear === hijriYear && r.hijriMonth === 9;
  return { kind: announced ? 'announced' : 'forecast', country: r.country };
}

/**
 * The fast whose night it is now (audit R10). A Ramadan night comes before
 * its day: the 21st night begins at Maghrib on the evening of the 20th fast
 * (Bukhārī 2017: seek it in the odd nights of the last ten). So tarawih and
 * the odd-night marks belong to the fast that FOLLOWS the night: after
 * Maghrib it is tomorrow's fast, from midnight to Maghrib it is today's (its
 * night was last night). The same in every tracking-day mode, which only
 * moves the tracker's day, not the night.
 *
 * `placeDate`: the place's civil date now; `maghrib`: Maghrib on that date.
 */
export function nightFastDate(now: Date, placeDate: string, maghrib: Date): string {
  if (Number.isNaN(maghrib.getTime()) || now < maghrib) return placeDate;
  const d = new Date(`${placeDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
