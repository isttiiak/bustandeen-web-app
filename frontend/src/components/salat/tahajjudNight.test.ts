// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tahajjudNight } from './tahajjudNight.js';
import { calcPrayerTimesForDay } from '../../utils/prayerTimes.js';
import { loadZoneLookup } from '../../utils/placeClock.js';
import { setDayStartModeLocal, type DayStartMode } from '../../utils/trackingDay.js';

// Time audit g: from Isha to Fajr the card is Tonight's (the coming date), beside the
// still-open Isha; at any other time it is the night of the date on screen.

const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];
// Saved as text: the place is a fixed city, not anyone's.
const place = (saved: string) => localStorage.setItem('bustandeen_location', saved);
const DHAKA = '{"latitude":23.81,"longitude":90.41}';

beforeEach(async () => {
  localStorage.clear();
  await loadZoneLookup();
  place(DHAKA);
});
afterEach(() => vi.useRealTimers());

describe.each(MODES)('%s mode, Dhaka', (mode) => {
  beforeEach(() => setDayStartModeLocal(mode));

  it.each([
    ['Thu 19:30, after Isha', '2026-12-03T19:30:00+06:00'],
    ['Thu 23:30', '2026-12-03T23:30:00+06:00'],
    ['Fri 00:30', '2026-12-04T00:30:00+06:00'],
    ['Fri 03:30', '2026-12-04T03:30:00+06:00'],
  ])('%s is the night of Friday', (_l, iso) => {
    expect(tahajjudNight('2026-12-03', true, new Date(iso))).toEqual({
      night: '2026-12-04',
      tonight: true,
    });
  });

  it('opens at Isha and closes at Fajr, to the minute', () => {
    const thu = calcPrayerTimesForDay(23.81, 90.41, '2026-12-03');
    const fri = calcPrayerTimesForDay(23.81, 90.41, '2026-12-04');
    const tonight = (ms: number) => tahajjudNight('2026-12-03', true, new Date(ms)).tonight;
    expect(tonight(thu.isha.getTime() - 60_000)).toBe(false);
    expect(tonight(thu.isha.getTime() + 60_000)).toBe(true);
    expect(tonight(fri.fajr.getTime() - 60_000)).toBe(true);
    expect(tonight(fri.fajr.getTime() + 60_000)).toBe(false);
  });

  it('in the day it is the night of the date on screen, so it can be marked late', () => {
    expect(tahajjudNight('2026-12-04', true, new Date('2026-12-04T10:00:00+06:00'))).toEqual({
      night: '2026-12-04',
      tonight: false,
    });
  });

  it('a past date shows its own night, also at night', () => {
    expect(tahajjudNight('2026-12-01', false, new Date('2026-12-04T03:30:00+06:00'))).toEqual({
      night: '2026-12-01',
      tonight: false,
    });
  });
});

describe('elsewhere', () => {
  it('Isha after civil midnight (Glasgow in May): still Maghrib at 00:05', () => {
    place('{"latitude":55.86,"longitude":-4.25}');
    localStorage.setItem('bustandeen_calc_method', 'MuslimWorldLeague');
    expect(tahajjudNight('2026-05-03', true, new Date('2026-05-04T00:05:00+01:00')).tonight).toBe(
      false
    );
    expect(tahajjudNight('2026-05-03', true, new Date('2026-05-04T00:30:00+01:00'))).toEqual({
      night: '2026-05-04',
      tonight: true,
    });
  });

  it.each([
    ['2026-03-08', '2026-03-08T03:30:00-04:00'],
    ['2026-11-01', '2026-11-01T03:30:00-05:00'],
  ])('New York on a DST change, from a phone on Dhaka time: %s', (night, iso) => {
    place('{"latitude":40.71,"longitude":-74}');
    expect(tahajjudNight('2026-01-01', true, new Date(iso))).toEqual({ night, tonight: true });
  });

  it('no Isha or Fajr (polar summer): the date on screen', () => {
    place('{"latitude":69.65,"longitude":18.96}');
    expect(tahajjudNight('2026-06-21', true, new Date('2026-06-21T23:00:00Z')).tonight).toBe(false);
  });

  it('no saved place: the date on screen, by the phone', () => {
    localStorage.removeItem('bustandeen_location');
    expect(tahajjudNight('2026-12-04', true, new Date('2026-12-04T03:30:00+06:00'))).toEqual({
      night: '2026-12-04',
      tonight: false,
    });
  });
});
