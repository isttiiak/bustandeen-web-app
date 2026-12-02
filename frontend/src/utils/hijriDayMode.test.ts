// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { getIslamicDay } from './islamicCalendar.js';
import { fastDate, prayerDate } from './dayModel.js';
import { loadZoneLookup } from '@bustandeen/core';
import { calcPrayerTimesForDay } from './prayerTimes.js';
import { suggestStartAfter } from './musafir.js';
import { salatDayQuery, salatOpenDay, salatToday, salatWindow } from './salatDay.js';
import { getTrackingDay, setDayStartModeLocal, type DayStartMode } from './trackingDay.js';

// Time audit a, b, M4, M5: the Hijri day (stored as `maghrib`) is the Islamic day, named
// after the daylight that follows its sunset, and it moves no prayer. Before, it was named
// after the date on which the sun set, and Friday's Fajr, Dhuhr and Asr were stored under
// Thursday.

const PLACES = {
  Dhaka: [23.81, 90.41],
  London: [51.5, -0.12],
  NewYork: [40.71, -74],
  Auckland: [-36.85, 174.76],
  Glasgow: [55.86, -4.25],
  Tromso: [69.65, 18.96],
} as const;
type Place = keyof typeof PLACES;
const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];

const place = (p: Place) => {
  const [lat, lng] = PLACES[p];
  localStorage.setItem('bustandeen_location', `{"latitude":${lat},"longitude":${lng}}`);
};
const maghribOf = (p: Place, day: string) =>
  calcPrayerTimesForDay(PLACES[p][0], PLACES[p][1], day).maghrib.getTime();
const at = (iso: string) => new Date(iso);

beforeEach(async () => {
  localStorage.clear();
  await loadZoneLookup();
  place('Dhaka');
  setDayStartModeLocal('maghrib');
});

describe('Hijri day, Dhaka, around Friday 4 December 2026', () => {
  it.each([
    ['Thu 17:00, before Maghrib', '2026-12-03T17:00:00+06:00', '2026-12-03', '2026-12-03'],
    ['Thu 20:00, Isha', '2026-12-03T20:00:00+06:00', '2026-12-04', '2026-12-03'],
    ['Fri 00:30, Isha still open', '2026-12-04T00:30:00+06:00', '2026-12-04', '2026-12-03'],
    ['Fri 03:30', '2026-12-04T03:30:00+06:00', '2026-12-04', '2026-12-03'],
    ['Fri 05:30, Fajr', '2026-12-04T05:30:00+06:00', '2026-12-04', '2026-12-04'],
    ["Fri 13:00, Jumu'ah", '2026-12-04T13:00:00+06:00', '2026-12-04', '2026-12-04'],
    ['Fri 17:45, after Maghrib', '2026-12-04T17:45:00+06:00', '2026-12-05', '2026-12-04'],
  ])('%s', (_label, iso, counter, prayer) => {
    expect(getTrackingDay(at(iso))).toBe(counter);
    expect(salatToday(at(iso))).toBe(prayer);
    expect(salatOpenDay(at(iso))).toBe(prayer);
  });

  it('changes at Maghrib, to the minute, and moves no prayer there', () => {
    const m = maghribOf('Dhaka', '2026-12-04');
    const [before, after] = [new Date(m - 60_000), new Date(m + 60_000)];
    expect([getTrackingDay(before), getTrackingDay(after)]).toEqual(['2026-12-04', '2026-12-05']);
    expect([salatToday(before), salatToday(after)]).toEqual(['2026-12-04', '2026-12-04']);
  });
});

describe('it is the Islamic day everywhere', () => {
  it.each([
    ['London', '2026-12-04T16:30:00Z'],
    ['London', '2026-03-29T00:30:00Z'], // the clocks go forward
    ['London', '2026-10-25T01:30:00+01:00'], // and back
    ['NewYork', '2026-03-08T07:30:00Z'],
    ['NewYork', '2026-11-01T06:30:00Z'],
    ['Auckland', '2026-12-04T08:00:00Z'],
    ['Glasgow', '2026-06-21T23:30:00Z'],
    ['Tromso', '2026-06-21T12:00:00Z'],
  ] as const)('%s at %s', (p, iso) => {
    place(p);
    expect(getTrackingDay(at(iso))).toBe(getIslamicDay(at(iso)));
  });

  it('no day is skipped or repeated over a year of hours', () => {
    place('London');
    let last = getTrackingDay(at('2026-01-01T12:00:00Z'));
    for (let h = 1; h < 365 * 24; h++) {
      const day = getTrackingDay(new Date(Date.parse('2026-01-01T12:00:00Z') + h * 3_600_000));
      if (day === last) continue;
      expect(Date.parse(day) - Date.parse(last)).toBe(86_400_000);
      last = day;
    }
  });

  it("without a place it is the phone's date", () => {
    localStorage.removeItem('bustandeen_location');
    const now = new Date(2026, 11, 4, 20, 0);
    expect(getTrackingDay(now)).toBe('2026-12-04');
    expect(salatToday(now)).toBe('2026-12-04');
  });
});

describe('the setting moves no prayer', () => {
  const MOMENTS = [
    '2026-12-04T00:30:00+06:00',
    '2026-12-04T03:30:00+06:00',
    '2026-12-04T13:00:00+06:00',
    '2026-12-04T20:00:00+06:00',
    '2027-02-08T04:00:00+06:00', // the first suhoor of Ramadan 1448
    '2027-03-10T13:00:00+06:00', // Eid
  ];

  it.each(MOMENTS)('%s: one prayer date and one fast date in all three modes', (iso) => {
    const days = MODES.map((mode) => {
      setDayStartModeLocal(mode);
      return [salatToday(at(iso)), salatOpenDay(at(iso)), fastDate(at(iso))].join(' ');
    });
    expect(new Set(days).size).toBe(1);
    expect(salatToday(at(iso))).toBe(prayerDate(at(iso)));
  });

  it('a journey that starts on Friday at 14:00 follows Friday Fajr (M5)', () => {
    const now = at('2026-12-04T14:00:00+06:00');
    expect(suggestStartAfter(salatToday(now), now)).toBe('fajr');
  });
});

describe('what the server is told', () => {
  const now = at('2026-12-04T13:00:00+06:00');

  it('only the Hijri day mode says its rows are by prayer date', () => {
    expect(salatDayQuery(now)).toBe('today=2026-12-04&begun=2&prayerDates=1');
    expect(salatWindow().query).toMatch(/&prayerDates=1$/);
    for (const mode of ['fajr', 'midnight'] as const) {
      setDayStartModeLocal(mode);
      expect(salatDayQuery(now)).toBe('today=2026-12-04&begun=2');
      expect(salatWindow().query).not.toContain('prayerDates');
    }
  });
});
