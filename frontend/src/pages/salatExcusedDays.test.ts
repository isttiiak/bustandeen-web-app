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
const ui = vi.hoisted(() => ({ discreetMode: false, salatCalendarFlowers: false }));
vi.mock('../store/useUiStore.js', () => ({
  useUiStore: (pick: (s: typeof ui) => unknown) => pick(ui),
}));
vi.mock('../utils/prefsPulled.js', async (original) => ({
  ...(await original<object>()),
  prefsPulled: () => true,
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
const { default: SalatWeekStrip } = await import('../components/salat/SalatWeekStrip.js');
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
function Chips({
  since = back(20),
  days = [...cells, { date: back(12), completed: 2 }],
}: {
  since?: string | null;
  days?: { date: string; completed: number }[];
}) {
  return createElement(MissedDayChips, {
    calendarDataMap: new Map(days.map((c) => [c.date, c.completed])),
    excused: useExcusedDates(),
    since,
    t: ((k: string) => k) as never,
    setSelectedDate: () => {},
    setExpandedPrayer: () => {},
    setCalendarOpen: () => {},
  });
}

beforeEach(() => {
  session.user = { gender: 'female' };
  Object.assign(ui, { discreetMode: false, salatCalendarFlowers: false });
});

describe('the heat map', () => {
  it('shows excused days as full ones at first, with no mark or legend', () => {
    const html = render(calendar());
    for (const d of EXCUSED) expect(html).toContain(`aria-label="${d}: 5/5"`);
    expect(html).not.toMatch(/excus|brand-pink/i);
  });

  it('never marks them in discreet mode, whatever she chose', () => {
    Object.assign(ui, { discreetMode: true, salatCalendarFlowers: true });
    expect(render(calendar())).not.toMatch(/excus|brand-pink/i);
  });

  it('marks every excused day when she asked for it, and explains the mark', () => {
    ui.salatCalendarFlowers = true;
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

describe('the week strip', () => {
  const strip = () =>
    render(
      createElement(SalatWeekStrip, {
        calendarOpen: false,
        selectedDate: back(0),
        setCalMonth: () => {},
        setCalendarOpen: () => {},
        setExpandedPrayer: () => {},
        setSelectedDate: () => {},
        excusedDates: new Set(EXCUSED),
        known: true,
        weekDays: cells.slice(-7),
      })
    );
  // Every other day of the week was prayed in full, so all seven dots must look the same.
  const dots = (html: string) => new Set(html.match(/w-2 h-2 rounded-full [^"]+/g));

  it('has a flower-coloured dot on an excused day', () => {
    expect(strip()).toContain('bg-brand-pink');
    expect(dots(strip()).size).toBe(2);
  });

  it('shows an ordinary full day in discreet mode', () => {
    ui.discreetMode = true;
    expect(strip()).not.toMatch(/excus|brand-pink/i);
    expect(dots(strip()).size).toBe(1);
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

  // The count starts on `since`: the day the person began, or their last reset.
  const ninety = Array.from({ length: 90 }, (_, i) => ({ date: back(i), completed: 0 }));
  const offered = (since: string | null, days = ninety) =>
    chips(render(createElement(Chips, { since, days }), []));

  it('offer nothing to an account made today', () => {
    expect(offered(back(0))).toBe(0);
  });

  it('offer only the days from a reset on, the day itself included', () => {
    expect(offered(back(4))).toBe(offered(back(4), ninety.slice(0, 5)));
    expect(offered(back(4), ninety.slice(4))).toBe(1);
    expect(offered(back(4), ninety.slice(5))).toBe(0);
  });

  it('never offer a partly marked day from before it, but do offer one after', () => {
    const days = [
      { date: back(8), completed: 3 },
      { date: back(3), completed: 3 },
    ];
    expect(offered(back(5), days)).toBe(1);
    expect(offered(back(9), days)).toBe(2);
  });

  it('offer nothing while the start of the count is not known', () => {
    expect(offered(null)).toBe(0);
  });
});

describe('the summary', () => {
  const summary = (data: SalatAnalytics, excused = EXCUSED) =>
    render(createElement(SalatAnalyticsSummary, { data, days: 10, debt: undefined }), excused);

  it('says how many days are left out, and does not blame a fresh start for them', () => {
    expect(summary(analytics())).not.toMatch(/excus|resetNote/i); // flowers off: no note
    ui.salatCalendarFlowers = true;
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
  it('neither the summary with the excused days nor the salat statistics are saved on the device', () => {
    const today = { salat: salatToday(), fasting: salatToday() };
    const saved = (key: unknown[]) => shouldPersistQuery(key, 'success', false, today);
    expect(saved(['cycle', 'summary', salatToday()])).toBe(false);
    expect(saved(['salat', 'analytics', 30])).toBe(false);
  });
});
