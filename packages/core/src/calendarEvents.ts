// What happens on a calendar day: Islamic days, government holidays and national days, in that priority order (a day
// box shows the first ones, a month's list shows them all). Pure: the country's holiday lists and national days are
// passed in, because they are curated content that stays with each client, and so do all names; an Islamic day is its id.
//
// Moved from the website's frontend/src/utils/calendarEvents.ts in core 0.14.0, rule unchanged
// (fixtures/calendar.json, `events`).

import type { CalendarDay } from './calendarMonth.js';
import {
  NIGHT_SPECIAL_DAYS,
  RECURRING_SPECIAL_DAYS,
  specialDayIds,
  type SpecialDayId,
} from './specialDays.js';

/** The least a holiday needs: its civil date (YYYY-MM-DD). Clients add names and kind. */
export interface HolidayDate {
  date: string;
}

/** The least a national day needs: its month and day (MM-DD), the same every year. */
export interface NationalDate {
  monthDay: string;
}

/** A country's curated days. A year without a list has no entry, and so no holidays. */
export interface CountryDays<H extends HolidayDate, N extends NationalDate> {
  holidays: readonly { year: number; holidays: readonly H[] }[];
  national: readonly N[];
}

export type CalendarEvent<H extends HolidayDate, N extends NationalDate> =
  | { type: 'islamic'; id: SpecialDayId; night: boolean; recurring: boolean }
  | { type: 'holiday'; holiday: H }
  | { type: 'national'; day: N };

export interface CalendarEventFilters {
  islamic: boolean;
  holidays: boolean;
  national: boolean;
  /** Monday and Thursday fasts (off unless asked for: they mark most weeks twice). */
  monThu?: boolean;
  /** The White Days, 13 to 15 of each Hijri month (on unless turned off). */
  whiteDays?: boolean;
  /** Fridays (off unless asked for: a grid already shades the weekend). */
  fridays?: boolean;
}

// Fridays and Monday/Thursday fasts are weekly: as events they would mark most days, so they are left out unless
// asked for (CalendarEventFilters.fridays / monThu).
const shown = (id: SpecialDayId, f: CalendarEventFilters): boolean =>
  id === 'friday'
    ? !!f.fridays
    : id === 'fast_mon_thu'
      ? !!f.monThu
      : id === 'ayyam_al_bid'
        ? f.whiteDays !== false
        : true;

/**
 * A day's events, Islamic first (yearly days before the ones that come every
 * month or week), then government holidays, then national days. `local` is the
 * country's curated days; null without a country or when it has none.
 */
export function dayEvents<H extends HolidayDate, N extends NationalDate>(
  day: CalendarDay,
  filters: CalendarEventFilters,
  local: CountryDays<H, N> | null
): CalendarEvent<H, N>[] {
  const out: CalendarEvent<H, N>[] = [];
  if (filters.islamic) {
    const ids = specialDayIds(day.hijri, day.weekday).filter((id) => shown(id, filters));
    const yearly = ids.filter((id) => !RECURRING_SPECIAL_DAYS.has(id));
    for (const id of [...yearly, ...ids.filter((id) => RECURRING_SPECIAL_DAYS.has(id)).reverse()]) {
      out.push({
        type: 'islamic',
        id,
        night: NIGHT_SPECIAL_DAYS.has(id),
        recurring: RECURRING_SPECIAL_DAYS.has(id),
      });
    }
  }
  if (local && filters.holidays) {
    const year = local.holidays.find((y) => y.year === Number(day.ymd.slice(0, 4)));
    for (const holiday of year?.holidays ?? []) {
      if (holiday.date === day.ymd) out.push({ type: 'holiday', holiday });
    }
  }
  if (local && filters.national) {
    const md = day.ymd.slice(5);
    for (const nd of local.national)
      if (nd.monthDay === md) out.push({ type: 'national', day: nd });
  }
  return out;
}

/**
 * Events in the `days` given (e.g. the next 30), without the ones that come
 * every week or month (Ayyam al-Bid); the first ten days of Dhul Hijjah count
 * once, on the 1st.
 */
export function upcomingEvents<H extends HolidayDate, N extends NationalDate>(
  days: readonly CalendarDay[],
  filters: CalendarEventFilters,
  local: CountryDays<H, N> | null
): { day: CalendarDay; event: CalendarEvent<H, N> }[] {
  const out: { day: CalendarDay; event: CalendarEvent<H, N> }[] = [];
  for (const day of days) {
    for (const event of dayEvents(day, filters, local)) {
      if (event.type === 'islamic' && event.recurring) continue;
      if (event.type === 'islamic' && event.id === 'dhul_hijjah_first10' && day.hijri.day !== 1) {
        continue;
      }
      out.push({ day, event });
    }
  }
  return out;
}
