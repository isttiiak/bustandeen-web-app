// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Time audit d, f, M1, M3: Ramadan and a fast are civil dates at the place, and a fast's
// ruling is its own date's. None of it follows the day setting, and after Maghrib the
// ruling of today's fast is still today's.

const h = vi.hoisted(() => ({
  upserts: [] as { date: string }[],
  tarawih: [] as { night: string; tarawih: boolean }[],
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'en' } }),
  initReactI18next: { type: '3rdParty', init: () => undefined },
}));
vi.mock('../hooks/useFasting.js', () => ({
  useFastingHistory: () => ({ data: [] }),
  useUpsertFastingLog: () => ({ mutate: (v: { date: string }) => h.upserts.push(v) }),
  useClearFastingLog: () => ({ mutate: () => undefined }),
  useTarawihNights: () => ({ data: [] }),
  useSetTarawih: () => ({
    mutate: (v: { night: string; tarawih: boolean }) => h.tarawih.push(v),
  }),
}));
vi.mock('../hooks/useCycle.js', () => ({ useCycleSummary: () => ({ data: undefined }) }));
vi.mock('../hooks/useSalatLog.js', () => ({ useSalatLog: () => ({ data: undefined }) }));
vi.mock('../hooks/useNafl.js', () => ({ useNaflDay: () => ({ data: undefined }) }));
vi.mock('../hooks/useAnalytics.js', () => ({ useAnalytics: () => ({ data: undefined }) }));
vi.mock('../hooks/useQuran.js', () => ({ useQuranSummary: () => ({ data: undefined }) }));
vi.mock('../components/SignInSheet.js', () => ({ useSignInGate: () => ({ canSave: () => true }) }));
vi.mock('./celebrate.js', () => ({ celebrateFast: () => undefined }));

import { useRamadanPage } from '../components/ramadan/useRamadanPage.js';
import { isRamadanNow } from '../components/salat/salatParts.js';
import { getDayRuling } from './fastingRules.js';
import { quickFastPlan } from './fastingQuick.js';
import { getHijriToday, setHijriAdjustment } from './islamicCalendar.js';
import {
  loadZoneLookup,
  placeYmd,
  calcPrayerTimesForDay,
  nightDate,
  setDayStartModeLocal,
  type DayStartMode,
} from '@bustandeen/core';
import { getRamadanWindow, nightFastDate } from './ramadan.js';
import trackerState from '../components/salat/useSalatTrackerState.ts?raw';
import fastingPage from '../pages/FastingTracker.tsx?raw';
import quickSections from '../components/home/QuickSections.tsx?raw';
import ramadanAnalytics from '../pages/RamadanAnalytics.tsx?raw';

const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];
const DHAKA = JSON.stringify({ latitude: 23.81, longitude: 90.41, name: 'Dhaka' });
const at = (iso: string) => vi.setSystemTime(new Date(iso));

beforeEach(async () => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.setItem('bustandeen_location', DHAKA);
  await loadZoneLookup();
  h.upserts.length = 0;
  h.tarawih.length = 0;
});
afterEach(() => vi.useRealTimers());

// Umm al-Qura: 1 Ramadan 1448 = Mon 8 Feb 2027, and Eid = Tue 9 Mar or Wed 10 Mar.
const lastDay = () => {
  at('2027-02-20T12:00:00+06:00');
  return getRamadanWindow().days.slice(-1)[0]!.date;
};
const dayAfter = (d: string) =>
  new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

describe.each(MODES)('Ramadan in %s mode', (mode) => {
  beforeEach(() => setDayStartModeLocal(mode));

  it.each(['00:30', '03:30', '05:00', '05:30', '12:00', '17:40', '17:50', '23:30'])(
    '1 Ramadan at %s is day 1',
    (time) => {
      at(`2027-02-08T${time}:00+06:00`);
      expect(getRamadanWindow()).toMatchObject({ active: true, todayNumber: 1 });
    }
  );

  it('the evening before is not Ramadan yet, and one day away', () => {
    at('2027-02-07T20:00:00+06:00');
    expect(getRamadanWindow()).toMatchObject({ active: false, daysUntil: 1 });
  });

  it('Eid is not Ramadan at any hour', () => {
    const eid = dayAfter(lastDay());
    for (const time of ['00:30', '05:30', '12:00', '20:00']) {
      at(`${eid}T${time}:00+06:00`);
      expect(getRamadanWindow().active).toBe(false);
    }
  });

  it.each(['00:30', '04:00', '12:00', '17:00', '19:00', '23:30'])(
    'the page logs the fast of the calendar date at %s',
    (time) => {
      at(`2027-02-10T${time}:00+06:00`);
      renderHook(() => useRamadanPage()).result.current.logToday('intended');
      expect(h.upserts[0]!.date).toBe('2027-02-10');
    }
  );

  it.each([
    ['2027-02-10T20:30:00+06:00', '2027-02-11'],
    ['2027-02-11T00:30:00+06:00', '2027-02-11'],
    ['2027-02-11T03:30:00+06:00', '2027-02-11'],
    ['2027-02-11T14:00:00+06:00', '2027-02-11'],
  ])('at %s the night is %s, and marking it makes no fast', (iso, night) => {
    at(iso);
    expect(nightDate()).toBe(night);
    const page = renderHook(() => useRamadanPage()).result.current;
    expect(page.naflDay).toBe(night); // nafl count by the same Hijri day (P7-06)
    page.toggleTarawih();
    expect(h.tarawih).toEqual([{ night, tarawih: true }]);
    expect(h.upserts).toEqual([]);
  });

  it('tarawih shows on the first night, through the last, and not on Eid night', () => {
    at('2027-02-07T16:00:00+06:00');
    expect(isRamadanNow()).toBe(false);
    at('2027-02-07T20:30:00+06:00');
    expect(isRamadanNow()).toBe(true);
    const last = lastDay();
    at(`${last}T01:00:00+06:00`);
    expect(isRamadanNow()).toBe(true);
    at(`${last}T20:30:00+06:00`);
    expect(isRamadanNow()).toBe(false);
  });
});

describe('tarawih follows the same Hijri date as the rest of the app', () => {
  it('the manual adjustment', () => {
    setHijriAdjustment(-1);
    at('2027-02-07T20:30:00+06:00');
    expect(isRamadanNow()).toBe(false);
    at('2027-02-08T20:30:00+06:00');
    expect(isRamadanNow()).toBe(true);
  });

  it("the country's moon sighting", () => {
    localStorage.setItem('bustandeen_hijri_country', 'BD');
    localStorage.setItem(
      'bustandeen_moon_sighting',
      JSON.stringify([
        {
          id: 'x',
          country: 'BD',
          hijriYear: 1448,
          hijriMonth: 9,
          startDate: '2027-02-09',
          effectiveFrom: '2027-02-09',
          offset: -1,
          note: '',
        },
      ])
    );
    at('2027-02-07T20:30:00+06:00');
    expect(isRamadanNow()).toBe(false);
    at('2027-02-08T20:30:00+06:00');
    expect(isRamadanNow()).toBe(true);
  });

  it('no place: the calendar date', () => {
    localStorage.removeItem('bustandeen_location');
    at('2027-02-08T12:00:00+06:00');
    expect(isRamadanNow()).toBe(true);
    expect(getRamadanWindow().active).toBe(true);
  });
});

describe("a fast's ruling is its own date's, before and after Maghrib", () => {
  const ruling = (d: string) => getDayRuling(new Date(`${d}T12:00:00`));
  /** The civil date of a Hijri day, searched from `from`. */
  const find = (from: string, month: number | null, day: number) => {
    for (let d = from; ; d = dayAfter(d)) {
      at(`${d}T12:00:00+06:00`);
      const x = getHijriToday()!;
      if ((month === null || x.month === month) && x.day === day) return d;
    }
  };

  it.each(['12:00', '20:00'])('at %s', (time) => {
    const arafah = find('2027-05-01', 12, 9);
    at(`${arafah}T${time}:00+06:00`);
    expect(ruling(arafah).level).toBe('normal');
    expect(ruling(arafah).recommended[0]!.id).toBe('arafah');

    const tashriq = find('2027-05-01', 12, 13);
    at(`${tashriq}T${time}:00+06:00`);
    expect(ruling(tashriq).haram?.id).toBe('tashriq');

    const twelfth = find('2026-11-01', null, 12);
    at(`${twelfth}T${time}:00+06:00`);
    expect(ruling(twelfth).recommended.map((r) => r.id)).not.toContain('ayyam_bid');
    expect(quickFastPlan(ruling(twelfth))).not.toMatchObject({ voluntaryKind: 'ayyam_bid' });

    // The last sure fast, then the 30th that is only possible: neither changes at Maghrib.
    const last = lastDay();
    const sure = new Date(Date.parse(`${last}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    at(`${sure}T${time}:00+06:00`);
    expect(ruling(sure).level).toBe('ramadan');
    at(`${last}T${time}:00+06:00`);
    expect(ruling(last)).toMatchObject({ level: 'open', open: 'thirtieth' });
  });

  it('the night is the same one the Ramadan page names, hour by hour', () => {
    for (let i = 0; i < 72; i++) {
      const now = new Date(Date.parse('2027-03-07T00:00:00Z') + i * 3_600_000);
      const d = placeYmd(23.81, 90.41, now);
      const { maghrib } = calcPrayerTimesForDay(23.81, 90.41, d);
      expect(nightDate(now)).toBe(nightFastDate(now, d, maghrib));
    }
  });

  it('the Salat tracker marks the night and never writes a fast', () => {
    expect(trackerState).toContain('setTarawih.mutate({ night, tarawih: !tarawihTonight })');
    expect(trackerState).not.toContain('useUpsertFastingLog');
  });

  it('the Fasting page and the Home card ask for that date and no other', () => {
    for (const src of [fastingPage, quickSections]) {
      expect(src).toContain('getDayRuling(');
      expect(src).not.toContain('getHijriToday');
    }
    expect(ramadanAnalytics).not.toContain('getTrackingDay');
  });
});
