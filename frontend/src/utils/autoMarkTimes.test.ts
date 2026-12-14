// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { calcPrayerTimesForDay } from '@bustandeen/core';
import { autoMarkAt, closedPrayers, salatDayQuery } from './salatDay.js';

// "Auto-mark prayers": a prayer is over, and may be marked Done, when its time has ended.
const DHAKA = [23.81, 90.41] as const;
const today = calcPrayerTimesForDay(...DHAKA, '2026-12-14');
const tomorrow = calcPrayerTimesForDay(...DHAKA, '2026-12-15');
const MIN = 60_000;
const after = (d: Date, min = 1) => new Date(d.getTime() + min * MIN);
const before = (d: Date, min = 1) => after(d, -min);
const travel = (school: string, more = {}) =>
  localStorage.setItem(
    'bustandeen_musafir',
    JSON.stringify({ active: true, startedAt: '2026-12-13', school, ...more })
  );

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('bustandeen_location', `{"latitude":${DHAKA[0]},"longitude":${DHAKA[1]}}`);
});

describe('closedPrayers', () => {
  it.each([
    ['before sunrise', before(today.sunrise), []],
    ['after sunrise', after(today.sunrise), ['fajr']],
    ['before Asr', before(today.asr), ['fajr']],
    ['after Asr begins', after(today.asr), ['fajr', 'dhuhr']],
    ['10 minutes before sunset: Asr is still open', before(today.sunset, 10), ['fajr', 'dhuhr']],
    ['after sunset', after(today.sunset), ['fajr', 'dhuhr', 'asr']],
    ['after Isha begins', after(today.isha), ['fajr', 'dhuhr', 'asr', 'maghrib']],
    ['before the next Fajr', before(tomorrow.fajr), ['fajr', 'dhuhr', 'asr', 'maghrib']],
    ['after it, a new date', after(tomorrow.fajr), []],
  ])('%s', (_name, now, closed) => {
    expect(closedPrayers(now as Date)).toEqual(closed);
  });

  it('Isha is marked at the next Fajr', () => {
    expect(autoMarkAt('isha', after(today.isha))).toEqual(tomorrow.fajr);
  });

  it('nothing without a place', () => {
    localStorage.removeItem('bustandeen_location');
    expect(closedPrayers(after(today.isha))).toEqual([]);
    expect(autoMarkAt('fajr', after(today.isha))).toBeNull();
  });
});

describe('on a journey', () => {
  it('a prayer that may still be joined to the next waits for its time to end', () => {
    travel('majority');
    expect(closedPrayers(after(today.asr))).toEqual(['fajr']);
    expect(closedPrayers(after(today.sunset))).toEqual(['fajr', 'dhuhr', 'asr']);
    expect(closedPrayers(after(today.isha))).toEqual(['fajr', 'dhuhr', 'asr']);
    expect(salatDayQuery(after(today.isha))).toContain('&travel=1');
  });

  it('where joining is not followed, each ends in its own time', () => {
    travel('hanafi');
    expect(closedPrayers(after(today.isha))).toEqual(['fajr', 'dhuhr', 'asr', 'maghrib']);
  });

  it('the day it began after Asr: Dhuhr was an ordinary prayer', () => {
    travel('majority', { startedAt: '2026-12-14', startAfter: 'asr' });
    expect(closedPrayers(after(today.asr))).toEqual(['fajr', 'dhuhr']);
    expect(salatDayQuery(after(today.asr))).not.toContain('travel');
  });
});
