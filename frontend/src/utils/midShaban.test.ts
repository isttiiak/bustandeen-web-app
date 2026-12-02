// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bn from '../locales/bn/common.json';
import en from '../locales/en/common.json';
import { REFERENCES } from '../data/references/registry.js';
import { dayEvents } from './calendarEvents.js';
import type { CalendarDay } from './calendarMonth.js';
import { SPECIAL_DAYS, getIslamicDay, getTodaySpecialDays } from './islamicCalendar.js';
import { loadZoneLookup } from '@bustandeen/core';
import { calcPrayerTimesForDay } from './prayerTimes.js';
import { specialDayIds } from './specialDayRules.js';
import { setDayStartModeLocal, type DayStartMode } from './trackingDay.js';

// Time audit M26 (owner, 2026-11-30): the night is the one between 14 and 15 Sha'ban, so
// only 15 is marked. 14 was marked too, and there the calendar said the night begins at
// Maghrib on the 13th. 15 Sha'ban 1448 is Saturday 23 January 2027 (Umm al-Qura).
const ID = 'shab_e_barat';
const PLACES = {
  Dhaka: [23.81, 90.41],
  London: [51.5, -0.12],
  NewYork: [40.71, -74],
  Oslo: [59.91, 10.75],
  Tromso: [69.65, 18.96],
} as const;
type Place = keyof typeof PLACES;

const place = (p: Place) => {
  const [lat, lng] = PLACES[p];
  localStorage.setItem('bustandeen_location', `{"latitude":${lat},"longitude":${lng}}`);
};
const timeOf = (p: Place, day: string, name: 'fajr' | 'maghrib') =>
  calcPrayerTimesForDay(PLACES[p][0], PLACES[p][1], day)[name].getTime();
const marked = (moment: number | string) => {
  vi.setSystemTime(new Date(moment));
  return getTodaySpecialDays().some((d) => d.id === ID);
};
const MIN = 60_000;

beforeEach(async () => {
  localStorage.clear();
  await loadZoneLookup();
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Laylat al-Bara'ah is marked on 15 Sha'ban only", () => {
  it('no other day of the year has it', () => {
    const days: string[] = [];
    for (let month = 1; month <= 12; month++)
      for (let day = 1; day <= 30; day++)
        if (specialDayIds({ month, day }, 3).includes(ID)) days.push(`${day}/${month}`);
    expect(days).toEqual(['15/8']);
  });

  it('14 stays a White Day, and a Friday stays a Friday', () => {
    expect(specialDayIds({ month: 8, day: 14 }, 5)).toEqual(['friday', 'ayyam_al_bid']);
  });

  it('the calendar shows one entry, whose night begins on the evening of 14', () => {
    const on = (ymd: string, hijri: { day: number; month: number; year: number }) =>
      dayEvents({ ymd, hijri, weekday: 6 } as CalendarDay, {
        country: null,
        islamic: true,
        holidays: false,
        national: false,
      }).filter((e) => e.type === 'islamic' && e.id === ID);
    expect(on('2027-01-22', { day: 14, month: 8, year: 1448 })).toEqual([]);
    expect(on('2027-01-23', { day: 15, month: 8, year: 1448 })).toMatchObject([{ night: true }]);
  });
});

describe.each<DayStartMode>(['fajr', 'midnight', 'maghrib'])('today, %s mode', (mode) => {
  beforeEach(() => setDayStartModeLocal(mode));

  it.each<Place>(['Dhaka', 'London', 'NewYork', 'Oslo', 'Tromso'])(
    '%s: from Maghrib on 22 January to Maghrib on 23 January',
    (p) => {
      place(p);
      const [start, end] = [timeOf(p, '2027-01-22', 'maghrib'), timeOf(p, '2027-01-23', 'maghrib')];
      const [friFajr, satFajr] = [timeOf(p, '2027-01-22', 'fajr'), timeOf(p, '2027-01-23', 'fajr')];
      // The whole day before is not marked, Friday noon too
      for (const t of [friFajr - MIN, friFajr + MIN, friFajr + 6 * 60 * MIN, start - MIN])
        expect(marked(t), new Date(t).toISOString()).toBe(false);
      for (const t of [start + MIN, satFajr - MIN, satFajr + MIN, end - MIN])
        expect(marked(t), new Date(t).toISOString()).toBe(true);
      expect(marked(end + MIN)).toBe(false);
    }
  );

  it.each([
    ['2027-01-22T00:30:00+06:00', false],
    ['2027-01-22T03:30:00+06:00', false],
    ['2027-01-23T00:30:00+06:00', true],
    ['2027-01-23T03:30:00+06:00', true],
    ['2027-01-24T00:30:00+06:00', false],
  ])('Dhaka, %s: %s', (iso, want) => {
    place('Dhaka');
    expect(marked(iso)).toBe(want);
  });

  it('a year whose night has a clock change (London, 28 March 2021)', () => {
    place('London');
    expect(marked(timeOf('London', '2021-03-27', 'maghrib') - MIN)).toBe(false);
    expect(marked(timeOf('London', '2021-03-27', 'maghrib') + MIN)).toBe(true);
    expect(marked('2021-03-28T00:59:00Z')).toBe(true);
    expect(marked('2021-03-28T01:01:00Z')).toBe(true);
    expect(marked(timeOf('London', '2021-03-28', 'maghrib') + MIN)).toBe(false);
  });

  it('no saved place: the date of 15, on the phone', () => {
    expect(marked('2027-01-22T20:00:00+06:00')).toBe(false);
    expect(marked('2027-01-23T00:30:00+06:00')).toBe(true);
    expect(marked('2027-01-23T20:00:00+06:00')).toBe(true);
    expect(marked('2027-01-24T00:30:00+06:00')).toBe(false);
    expect(getIslamicDay()).toBe('2027-01-24');
  });
});

describe('the Ibn Rajab reference, whose link does not mention him', () => {
  it('is gone from the event in both languages, and from the reference map', () => {
    const day = SPECIAL_DAYS.find((d) => d.id === ID)!;
    const texts = [day.references, en.specialDays[ID].references, bn.specialDays[ID].references];
    for (const t of texts) expect(JSON.stringify(t)).not.toMatch(/8907|Ma'ārif|মা'আরিফ/);
    expect(day.references).toHaveLength(1);
    for (const l of [en, bn]) expect(Object.keys(l.specialDays[ID].references)).toEqual(['0']);
    expect(REFERENCES.filter((r) => r.url?.includes('answers/8907'))).toEqual([]);
  });
});
