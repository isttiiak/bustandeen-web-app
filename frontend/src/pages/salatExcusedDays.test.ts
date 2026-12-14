import { createElement, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SalatAnalytics } from '../hooks/useSalatLog.js';

// Rayhanah days on the salat screens, after the period too (owner, 2026-12-14): a flower in
// the heat map instead of an empty or a red cell, never a day offered as kaza, and no "0%".
// The dates come from the cycle summary only, which is never saved on the device.

const session = vi.hoisted(() => ({ user: { gender: 'female' } as { gender: string } | null }));
vi.mock('../store/useAuthStore.js', () => ({
  useAuthStore: Object.assign((pick: (s: typeof session) => unknown) => pick(session), {
    getState: () => session,
  }),
}));
vi.mock('../store/useUiStore.js', () => ({
  useUiStore: (pick: (s: { discreetMode: boolean }) => unknown) => pick({ discreetMode: false }),
}));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, o?: Record<string, unknown>) =>
      o && typeof o === 'object' ? `${key} ${o['date'] ?? o['days'] ?? ''}` : key,
    i18n: { language: 'en' },
  }),
}));

const { SalatPrayerCalendar } = await import('../components/salat/SalatPrayerCalendar.js');
const { SalatAnalyticsSummary } = await import('../components/salat/SalatAnalyticsSummary.js');
const { MissedDayChips } = await import('../components/salat/salatParts.js');
const { useExcusedDates } = await import('../hooks/useExcusedDays.js');
const { shouldPersistQuery } = await import('../utils/persistPolicy.js');
const { salatToday } = await import('../utils/salatDay.js');

const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const back = (n: number) =>
  new Date(Date.parse(`${salatToday()}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const EXCUSED = [back(6), back(5), back(4)];
/** Ten days; the last three before the excused ones were prayed in full. */
const cells = Array.from({ length: 10 }, (_, i) => {
  const date = back(9 - i);
  const rest = EXCUSED.includes(date);
  return { date, completed: rest ? 0 : 5, total: 5, logged: !rest };
});
const analytics = (over: Partial<SalatAnalytics> = {}) =>
  ({
    periodDays: 10,
    totalDays: 7,
    totalPossiblePrayers: 35,
    completionRate: 100,
    currentStreak: 7,
    bestStreak: 7,
    naflDays: 0,
    completedCount: 35,
    kazaCount: 0,
    missedCount: 0,
    mosqueCount: 0,
    jamaatCount: 0,
    fridayCount: 0,
    calendarData: cells,
    ...over,
  }) as SalatAnalytics;

function render(el: ReactElement, excused: string[] | null = EXCUSED): string {
  const qc = new QueryClient();
  if (excused)
    qc.setQueryData(['cycle', 'summary', salatToday()], {
      active: null,
      excusedDays: excused.map((date) => ({ date, excused: FIVE })),
    });
  return renderToString(
    createElement(QueryClientProvider, { client: qc }, createElement(MemoryRouter, null, el))
  );
}
const calendar = () =>
  createElement(SalatPrayerCalendar, {
    data: analytics(),
    todayStr: salatToday(),
    dayLabels: ['F', 'S', 'S', 'M', 'T', 'W', 'T'],
    chartInfo: { prayerCalendar: { title: 'c', body: '' } },
    setInfoTopic: () => {},
  });
function Chips() {
  return createElement(MissedDayChips, {
    calendarDataMap: new Map(
      [...cells, { date: back(12), completed: 2 }].map((c) => [c.date, c.completed])
    ),
    excused: useExcusedDates(),
    t: ((k: string) => k) as never,
    setSelectedDate: () => {},
    setExpandedPrayer: () => {},
    setCalendarOpen: () => {},
  });
}

beforeEach(() => {
  session.user = { gender: 'female' };
});

describe('the heat map', () => {
  it('marks every excused day, and explains the mark', () => {
    const html = render(calendar());
    for (const d of EXCUSED) {
      expect(html).toContain(`aria-label="salatAnalytics.calendarTipExcused ${d}"`);
      expect(html).not.toContain(`aria-label="${d}: 0/5"`);
    }
    expect(html).toContain('salatTracker.excusedPrayer');
  });

  it('shows no such mark or legend to someone with no excused days', () => {
    const html = render(calendar(), []);
    expect(html).toContain(`aria-label="${EXCUSED[0]}: 0/5"`);
    expect(html).not.toMatch(/excused/i);
  });
});

describe('the kaza shortcuts', () => {
  const chips = (html: string) => html.match(/<button/g)?.length ?? 0;

  it('offer the missed day and never an excused one', () => {
    expect(chips(render(createElement(Chips)))).toBe(1);
  });

  it('wait until her excused days are known', () => {
    expect(chips(render(createElement(Chips), null))).toBe(0);
  });

  it('do not wait for anyone else', () => {
    session.user = { gender: 'male' };
    expect(chips(render(createElement(Chips), null))).toBe(4);
  });
});

describe('the summary', () => {
  const summary = (data: SalatAnalytics, excused = EXCUSED) =>
    render(createElement(SalatAnalyticsSummary, { data, days: 10, debt: undefined }), excused);

  it('says how many days are left out, and does not blame a fresh start for them', () => {
    const html = summary(analytics());
    expect(html).toContain('salatAnalytics.excusedDaysNote 3');
    expect(html).not.toContain('salatAnalytics.resetNote');
  });

  it('gives no rate when every day was excused', () => {
    const html = summary(analytics({ totalDays: 0, totalPossiblePrayers: 0, completionRate: 0 }));
    expect(html).not.toMatch(/>0%</);
    expect(html).toContain('>-<');
  });
});

describe('privacy', () => {
  it('the summary with the excused days is never saved on the device; the salat answers are', () => {
    expect(shouldPersistQuery(['cycle', 'summary', salatToday()], 'success', false)).toBe(false);
    expect(shouldPersistQuery(['salat', 'analytics', 30], 'success', false)).toBe(true);
  });
});
