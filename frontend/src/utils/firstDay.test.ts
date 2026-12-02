import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '../test/memoryStorage.js';
import { firstDayOpen } from './firstDay.js';
import { calcPrayerTimesForDay } from './prayerTimes.js';
import { loadZoneLookup } from '@bustandeen/core';
import { salatDayQuery, salatWindow } from './salatDay.js';
import { setDayStartModeLocal, type DayStartMode } from './trackingDay.js';

// A new person's first day (owner, 2026-11-30) is counted from the first prayer that begins
// after they start: every salat read says how many of the prayer date's five have begun.

const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];
const PLACES = {
  Dhaka: '{"latitude":23.81,"longitude":90.41}',
  London: '{"latitude":51.5,"longitude":-0.12}',
  NewYork: '{"latitude":40.71,"longitude":-74}',
  Tromso: '{"latitude":69.65,"longitude":18.96}',
};
const place = (p: keyof typeof PLACES) => localStorage.setItem('bustandeen_location', PLACES[p]);
const dhaka = (day: string) => calcPrayerTimesForDay(23.81, 90.41, day);
const begun = (query: string) => new URLSearchParams(query).get('begun');

beforeEach(async () => {
  vi.stubGlobal('localStorage', new MemoryStorage());
  vi.useFakeTimers();
  await loadZoneLookup();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('begun, sent with every salat read', () => {
  const min = 60_000;
  const t = dhaka('2026-12-04');
  it.each([
    ['Fri 00:30: the evening before, all begun', Date.parse('2026-12-04T00:30:00+06:00'), '5'],
    ['Fri 03:30', Date.parse('2026-12-04T03:30:00+06:00'), '5'],
    ['one minute before Fajr', t.fajr.getTime() - min, '5'],
    ['one minute after Fajr', t.fajr.getTime() + min, '1'],
    ["Friday after Jumu'ah began", Date.parse('2026-12-04T13:00:00+06:00'), '2'],
    ['one minute before Maghrib', t.maghrib.getTime() - min, '3'],
    ['one minute after Maghrib', t.maghrib.getTime() + min, '4'],
    ['Fri 20:00', Date.parse('2026-12-04T20:00:00+06:00'), '5'],
    ['first night of Ramadan, 00:30', Date.parse('2027-02-08T00:30:00+06:00'), '5'],
    ['Eid, 08:00', Date.parse('2027-03-10T08:00:00+06:00'), '1'],
  ])('%s', (_l, ms, n) => {
    place('Dhaka');
    vi.setSystemTime(ms);
    for (const mode of MODES) {
      setDayStartModeLocal(mode);
      expect(begun(salatDayQuery())).toBe(n);
      expect(begun(salatWindow().query)).toBe(n);
    }
  });

  it.each([
    ['London, clocks go forward', 'London', '2026-03-29T13:30:00+01:00', '2'],
    ['London, clocks go back', 'London', '2026-10-25T12:30:00Z', '2'],
    [
      'a place far from the phone (Dhaka): New York, 13:00',
      'NewYork',
      '2026-12-04T13:00:00-05:00',
      '2',
    ],
  ] as const)('%s', (_l, p, iso, n) => {
    place(p);
    vi.setSystemTime(Date.parse(iso));
    expect(begun(salatDayQuery())).toBe(n);
  });

  it('no place, or a sun that does not set: not known', () => {
    vi.setSystemTime(Date.parse('2026-12-04T08:00:00+06:00'));
    expect(begun(salatDayQuery())).toBe('none');
    place('Tromso');
    vi.setSystemTime(Date.parse('2026-06-21T12:00:00Z'));
    expect(begun(salatDayQuery())).toBe('none');
  });

  it('is no part of the statistics cache key', () => {
    place('Dhaka');
    vi.setSystemTime(Date.parse('2026-12-04T13:00:00+06:00'));
    const noon = salatWindow().key;
    vi.setSystemTime(Date.parse('2026-12-04T17:45:00+06:00'));
    expect(salatWindow().key).toEqual(noon);
  });
});

describe('what the tracker shows as open on the first day', () => {
  const debt = {
    firstDay: { date: '2026-12-03', notCounted: ['fajr' as const, 'dhuhr' as const] },
  };
  it('the prayers that are not counted, on that date only', () => {
    expect(firstDayOpen(debt, '2026-12-03', 'fajr')).toBe(true);
    expect(firstDayOpen(debt, '2026-12-03', 'asr')).toBe(false);
    expect(firstDayOpen(debt, '2026-12-04', 'fajr')).toBe(false);
  });
  it('an older reply, or no first day: nothing', () => {
    expect(firstDayOpen(undefined, '2026-12-03', 'fajr')).toBe(false);
    expect(firstDayOpen({}, '2026-12-03', 'fajr')).toBe(false);
    expect(firstDayOpen({ firstDay: null }, '2026-12-03', 'fajr')).toBe(false);
  });
});
