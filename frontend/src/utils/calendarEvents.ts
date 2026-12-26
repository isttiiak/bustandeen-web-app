// What happens on a calendar day (Library calendar). The rules (which events,
// in which order) live in @bustandeen/core (calendarEvents.ts) since core
// 0.14.0, shared with the native app; this file adds the website's curated
// holidays and national days. Names of Islamic days come from i18n
// (`specialDays.<id>.name`) in the screen, the others from the curated data.

import {
  dayEvents as coreDayEvents,
  upcomingEvents as coreUpcomingEvents,
  type CalendarEvent as CoreCalendarEvent,
  type CalendarEventFilters,
} from '@bustandeen/core';
import {
  BD_HOLIDAY_YEARS,
  BD_NATIONAL_DAYS,
  type Holiday,
  type HolidayYear,
  type NationalDay,
} from '../data/calendar/bd.js';
import { NATIONAL_DAYS } from '../data/calendar/nationalDays.js';
import type { CalendarDay } from './calendarMonth.js';

export type CalendarEvent = CoreCalendarEvent<Holiday, NationalDay>;

export interface EventFilters extends CalendarEventFilters {
  /** ISO country of the calendar (profile, else saved place); holidays and national days need one. */
  country: string | null;
}

interface CountryCalendar {
  holidays: readonly HolidayYear[];
  national: readonly NationalDay[];
}

/**
 * Countries with curated holidays or national days; others show Islamic days
 * only. Bangladesh has both; the others national days only (nationalDays.ts).
 */
const COUNTRY_CALENDARS: Readonly<Record<string, CountryCalendar>> = {
  ...Object.fromEntries(
    Object.entries(NATIONAL_DAYS).map(([code, c]) => [code, { holidays: [], national: c.days }])
  ),
  BD: { holidays: BD_HOLIDAY_YEARS, national: BD_NATIONAL_DAYS },
};

const localDays = (country: string | null): CountryCalendar | null =>
  (country && COUNTRY_CALENDARS[country]) || null;

/** Whether a country has curated government holiday lists. */
export const hasHolidays = (country: string | null) => holidayYears(country).length > 0;

/** Whether a country has curated national days. */
export const hasNationalDays = (country: string | null) =>
  !!country && (COUNTRY_CALENDARS[country]?.national.length ?? 0) > 0;

/** Holiday list years a country has (the screen says when a year is missing). */
export function holidayYears(country: string | null): number[] {
  return country ? (COUNTRY_CALENDARS[country]?.holidays.map((y) => y.year) ?? []) : [];
}

/**
 * Years among `days` that have no holiday list yet, for a country that has
 * lists (e.g. 2027 before the government publishes it). Empty for a country
 * without any list: the settings already say none is available.
 */
export function missingHolidayYears(
  country: string | null,
  days: readonly CalendarDay[]
): number[] {
  const have = holidayYears(country);
  if (!have.length) return [];
  const years = [...new Set(days.map((d) => Number(d.ymd.slice(0, 4))))];
  return years.filter((y) => !have.includes(y));
}

/** Where a country's holiday lists come from (newest year first). */
export function holidaySources(
  country: string | null
): { year: number; title: string; url: string }[] {
  const lists = country ? (COUNTRY_CALENDARS[country]?.holidays ?? []) : [];
  return [...lists]
    .sort((a, b) => b.year - a.year)
    .flatMap((y) => y.sources.map((s) => ({ year: y.year, ...s })));
}

/** A day's events: Islamic, then government holidays, then national days. */
export const dayEvents = (day: CalendarDay, filters: EventFilters): CalendarEvent[] =>
  coreDayEvents(day, filters, localDays(filters.country));

/** Events in the `days` given (e.g. the next 30), without the weekly and monthly ones. */
export const upcomingEvents = (
  days: readonly CalendarDay[],
  filters: EventFilters
): { day: CalendarDay; event: CalendarEvent }[] =>
  coreUpcomingEvents(days, filters, localDays(filters.country));

/** Whether a day is a government holiday (its number is shown in the holiday colour). */
export const isHoliday = (events: readonly CalendarEvent[]) =>
  events.some((e) => e.type === 'holiday');
