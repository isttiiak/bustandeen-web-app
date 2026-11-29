// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { loadZoneLookup } from '../utils/placeClock.js';
import { calcPrayerTimesForDay } from '../utils/prayerTimes.js';
import { prayersDue } from '../utils/salatDay.js';
import { setDayStartModeLocal, type DayStartMode } from '../utils/trackingDay.js';
import { insightsDay } from './useInsights.js';
import { circleQuery } from './useSocial.js';
import { resetDays } from './useStatsResets.js';

// Time audit j, M12, M21: what each request says about its days.

const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];
const at = (iso: string) => new Date(iso);
const place = (saved: string) => localStorage.setItem('bustandeen_location', saved);

beforeEach(async () => {
  localStorage.clear();
  await loadZoneLookup();
  place('{"latitude":23.81,"longitude":90.41}');
});

describe('insights: the earliest day that is not over, of prayers, fasts and counts', () => {
  it.each([
    ['Fri 00:30', '2026-12-04T00:30:00+06:00', '2026-12-03'],
    ['Fri 03:30', '2026-12-04T03:30:00+06:00', '2026-12-03'],
    ['Fri 13:00', '2026-12-04T13:00:00+06:00', '2026-12-04'],
    ['Fri 20:00', '2026-12-04T20:00:00+06:00', '2026-12-04'],
  ])('%s in every setting', (_l, iso, expected) => {
    for (const mode of MODES) {
      setDayStartModeLocal(mode);
      expect(insightsDay(at(iso))).toBe(expected);
    }
  });

  it('no place, before noon: yesterday is still open', () => {
    localStorage.removeItem('bustandeen_location');
    expect(insightsDay(new Date(2026, 11, 4, 8))).toBe('2026-12-03');
    expect(insightsDay(new Date(2026, 11, 4, 13))).toBe('2026-12-04');
  });
});

describe('prayers due: the real times at the place', () => {
  const t = calcPrayerTimesForDay(23.81, 90.41, '2026-12-04');
  it.each([
    ['a minute before Dhuhr', t.dhuhr.getTime() - 60_000, 1],
    ['a minute after Dhuhr', t.dhuhr.getTime() + 60_000, 2],
    ['a minute after Maghrib', t.maghrib.getTime() + 60_000, 4],
    ['after Isha', t.isha.getTime() + 60_000, 5],
    ['00:30, the evening is still open', Date.parse('2026-12-05T00:30:00+06:00'), 5],
    ['a minute before Fajr', t.fajr.getTime() - 60_000, 5],
    ['a minute after Fajr', t.fajr.getTime() + 60_000, 1],
  ])('%s', (_l, ms, n) => {
    for (const mode of MODES) {
      setDayStartModeLocal(mode);
      expect(prayersDue(new Date(ms))).toBe(n);
    }
  });

  it('unknown without a place, or where the sun does not set', () => {
    place('{"latitude":69.65,"longitude":18.96}');
    expect(prayersDue(at('2026-06-21T12:00:00Z'))).toBeNull();
    localStorage.removeItem('bustandeen_location');
    expect(prayersDue(at('2026-12-04T12:00:00Z'))).toBeNull();
  });
});

describe('the friends circle', () => {
  it('sends the prayer date beside the counter day', () => {
    setDayStartModeLocal('maghrib');
    expect(circleQuery(at('2026-12-04T20:00:00+06:00'))).toMatchObject({
      today: '2026-12-05',
      salatDay: '2026-12-04',
      params: 'today=2026-12-05&salatDay=2026-12-04&prayersDue=5',
    });
    setDayStartModeLocal('midnight');
    expect(circleQuery(at('2026-12-04T00:30:00+06:00'))).toMatchObject({
      today: '2026-12-04',
      salatDay: '2026-12-03',
    });
  });

  it('Fajr mode: one day, as before', () => {
    setDayStartModeLocal('fajr');
    const q = circleQuery(at('2026-12-04T03:30:00+06:00'));
    expect([q.today, q.salatDay]).toEqual(['2026-12-03', '2026-12-03']);
  });

  it('no place: no count of due prayers is claimed', () => {
    localStorage.removeItem('bustandeen_location');
    expect(circleQuery(new Date(2026, 11, 4, 20)).params).not.toContain('prayersDue');
  });
});

describe('a fresh start', () => {
  it.each([
    ['fajr', '2026-12-04T00:30:00+06:00', ['2026-12-03', '2026-12-03', '2026-12-04']],
    ['midnight', '2026-12-04T00:30:00+06:00', ['2026-12-04', '2026-12-03', '2026-12-04']],
    ['maghrib', '2026-12-04T20:00:00+06:00', ['2026-12-05', '2026-12-04', '2026-12-04']],
  ] as const)('%s mode at %s', (mode, iso, [today, salatDay, fastDay]) => {
    setDayStartModeLocal(mode);
    expect(resetDays(at(iso))).toEqual({ today, salatDay, fastDay });
  });
});
