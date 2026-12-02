// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import rayhanahPage from '../components/cycle/useRayhanahPage.ts?raw';
import homeData from '../components/home/useHomeData.ts?raw';
import ramadanPage from '../components/ramadan/useRamadanPage.ts?raw';
import tracker from '../components/salat/useSalatTrackerState.ts?raw';
import adhkar from '../pages/AdhkarLibrary.tsx?raw';
import { useDayKeyed } from '../hooks/useDayKeyed.js';
import { useLiveDay } from '../hooks/useLiveDay.js';
import { counterDay, counterDayRange } from './dayModel.js';
import { getFridayHour } from './fridayHour.js';
import { loadZoneLookup } from '@bustandeen/core';
import { calcPrayerTimesForDay } from './prayerTimes.js';
import { prayerDateTimes, salatToday } from './salatDay.js';
import { adhkarWindow, canKazaFromHome, currentPrayer, openAdhkar } from './todayTimeline.js';
import { type DayStartMode } from './trackingDay.js';

// Time audit M6, M13, M14, M15, M16, M20: the edges of the day on the screens.

const PLACES = {
  Dhaka: [23.81, 90.41],
  London: [51.5, -0.12],
  Glasgow: [55.86, -4.25],
  NewYork: [40.71, -74],
  Auckland: [-36.85, 174.76],
  Tromso: [69.65, 18.96],
} as const;
type Place = keyof typeof PLACES;
const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];
const place = (p: Place) =>
  localStorage.setItem(
    'bustandeen_location',
    `{"latitude":${PLACES[p][0]},"longitude":${PLACES[p][1]}}`
  );
const times = (p: Place, day: string) => calcPrayerTimesForDay(PLACES[p][0], PLACES[p][1], day);

beforeEach(async () => {
  localStorage.clear();
  await loadZoneLookup();
});
afterEach(() => vi.useRealTimers());

describe("the Friday hour is the place's Friday (M13)", () => {
  it.each(['London', 'Dhaka', 'NewYork', 'Auckland'] as const)('%s', (p) => {
    place(p);
    // The tests' phone is on Dhaka time, so New York's Friday evening is its Saturday.
    const fri = times(p, '2026-12-04');
    const at = new Date(fri.maghrib.getTime() - 10 * 60_000);
    expect(getFridayHour(fri.asr, fri.maghrib, at).active).toBe(true);
    const sat = times(p, '2026-12-05');
    const later = new Date(sat.maghrib.getTime() - 10 * 60_000);
    expect(getFridayHour(sat.asr, sat.maghrib, later).active).toBe(false);
  });
});

describe("Home's prayers have the times of their own date (M14, M15)", () => {
  it('Glasgow in May: after midnight it is still Maghrib until Isha begins', () => {
    place('Glasgow');
    localStorage.setItem('bustandeen_calc_method', 'MuslimWorldLeague');
    const t = times('Glasgow', '2026-05-03');
    expect(t.isha.getTime()).toBeGreaterThan(Date.parse('2026-05-04T00:00:00+01:00'));
    const now = new Date(t.isha.getTime() - 60_000);
    const shown = prayerDateTimes(now)!;
    expect(salatToday(now)).toBe('2026-05-03');
    expect(currentPrayer(shown, now)).toBe('maghrib');
    expect(adhkarWindow(shown, now)).toBe('evening');
    expect(openAdhkar(shown, now)?.until.getTime()).toBe(t.isha.getTime());
    expect(currentPrayer(shown, new Date(t.isha.getTime() + 60_000))).toBe('isha');
  });

  it('and its Maghrib is not offered as Kaza until then', () => {
    place('Glasgow');
    localStorage.setItem('bustandeen_calc_method', 'MuslimWorldLeague');
    const t = times('Glasgow', '2026-05-03');
    const ask = (ms: number) =>
      canKazaFromHome({
        prayer: 'maghrib',
        status: 'pending',
        times: prayerDateTimes(new Date(ms))!,
        now: new Date(ms),
        excused: false,
        travelling: false,
      });
    expect(ask(t.isha.getTime() - 60_000)).toBe(false);
    expect(ask(t.isha.getTime() + 60_000)).toBe(true);
  });

  it.each(['2026-12-04T00:30:00+06:00', '2026-12-04T03:30:00+06:00'])(
    'Dhaka at %s: the Isha saved began last evening, not tonight',
    (iso) => {
      place('Dhaka');
      const now = new Date(iso);
      const isha = prayerDateTimes(now)!.isha;
      expect(isha).toEqual(times('Dhaka', '2026-12-03').isha);
      expect(isha.getTime()).toBeLessThan(now.getTime());
    }
  );

  it('no place: no times', () => {
    expect(prayerDateTimes()).toBeNull();
  });
});

describe('the counter day as a range of moments (M20)', () => {
  it.each(['Dhaka', 'London', 'Glasgow', 'NewYork', 'Auckland'] as const)(
    '%s: every hour of a year is in its own day',
    (p) => {
      place(p);
      for (const mode of MODES) {
        for (let h = 0; h < 365 * 24; h += 5) {
          const t = new Date(Date.parse('2026-01-01T00:30:00Z') + h * 3_600_000);
          const { start, end } = counterDayRange(mode, counterDay(mode, t));
          if (!(start <= t && t < end)) throw new Error(`${p} ${mode} ${t.toISOString()}`);
        }
      }
    }
  );

  it('Tromso, where the sun stops setting: always one span of at most 36 hours', () => {
    place('Tromso');
    for (const mode of MODES) {
      for (let d = 0; d < 365; d++) {
        const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
        const { start, end } = counterDayRange(mode, day);
        const hours = (end.getTime() - start.getTime()) / 3_600_000;
        if (!(hours > 0 && hours <= 36)) throw new Error(`${mode} ${day} ${hours}`);
      }
    }
  });

  it('without a place: the phone midnight to midnight', () => {
    const { start, end } = counterDayRange('fajr', '2026-12-04');
    expect([start, end]).toEqual([new Date(2026, 11, 4), new Date(2026, 11, 5)]);
  });
});

describe('a screen left open follows the day (M16)', () => {
  it('the live day changes by itself within a minute, and at once on return', () => {
    vi.useFakeTimers();
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    let day = 'a';
    const seen: string[] = [];
    const Probe = () => {
      seen.push(useLiveDay(() => day));
      return null;
    };
    const root = createRoot(document.createElement('div'));
    act(() => root.render(createElement(Probe)));
    day = 'b';
    act(() => void vi.advanceTimersByTime(60_000));
    expect(seen[seen.length - 1]).toBe('b');
    day = 'c';
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(seen[seen.length - 1]).toBe('c');
    act(() => root.unmount());
  });

  it('a finished routine of the old day is never read as the new day’s', () => {
    vi.useFakeTimers();
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    let day = 'old';
    const stored: Record<string, string> = { old: 'finished', new: 'empty' };
    const effects: string[] = [];
    const getDay = () => day;
    const Probe = () => {
      const k = useDayKeyed(getDay, (d) => stored[d]!);
      useEffect(() => void effects.push(`${k.day} ${k.value}`), [k.day, k.value]);
      return null;
    };
    const root = createRoot(document.createElement('div'));
    act(() => root.render(createElement(Probe)));
    day = 'new';
    act(() => void vi.advanceTimersByTime(60_000));
    expect(effects).toEqual(['old finished', 'new empty']);
    act(() => root.unmount());
  });

  it('no special day, Friday or routine is fixed when the screen opens', () => {
    expect(homeData).not.toMatch(
      /useMemo\(\(\) => (getTodaySpecialDays|isFriday|getTodaySadaqahVirtueDay)\(\), \[\]\)/
    );
    expect(adhkar).toContain('useDayKeyed<AdhkarCounts>(getTrackingDay');
    expect(tracker).toContain('visibilitychange');
    expect(ramadanPage).not.toMatch(/return null;\s*\}\s*\}, \[\]\);/);
  });
});

describe('Rayhanah ended yesterday (M6)', () => {
  it('asks for the fasts up to that day only', () => {
    expect(rayhanahPage).toContain('ramadanDaysIn(startedOn, date)');
    expect(rayhanahPage).not.toContain('ramadanDaysIn(startedOn, today)');
  });
});
