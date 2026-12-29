import { createElement, type FunctionComponent } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// The Salat screens match the phone app (owner, 2026-12-27): a past day says nothing before
// her days are known, and discreet mode leaves no hint in the tracker or the statistics.

vi.hoisted(() => {
  const mem = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, String(v)),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
    };
  };
  globalThis.localStorage = mem() as unknown as Storage;
  globalThis.sessionStorage = mem() as unknown as Storage;
});
const session = vi.hoisted(() => ({
  user: { uid: 'u2', gender: 'female' } as { uid: string; gender?: string } | null,
  isDemoMode: false,
}));
vi.mock('../store/useAuthStore.js', () => ({
  useAuthStore: Object.assign(
    (pick?: (s: typeof session) => unknown) => (pick ? pick(session) : session),
    { getState: () => session, subscribe: () => () => undefined }
  ),
}));
const ui = vi.hoisted(() => ({ discreetMode: true, salatCalendarFlowers: false }));
vi.mock('../store/useUiStore.js', () => ({
  useUiStore: Object.assign((pick: (s: typeof ui) => unknown) => pick(ui), {
    getState: () => ui,
    subscribe: () => () => undefined,
  }),
}));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('../components/SalatSettings.js', () => ({ default: () => null }));
vi.mock('../components/salat/MusafirStartSheet.js', () => ({ default: () => null }));
vi.mock('../components/SignInSheet.js', () => ({ default: () => null }));
vi.mock('../components/ChartInfoModal.js', () => ({
  default: () => null,
  InfoButton: () => null,
}));
const settings = vi.hoisted(() => ({ known: true }));
vi.mock('../utils/prefsPulled.js', async (original) => ({
  ...(await original<object>()),
  prefsPulled: () => settings.known,
}));

const { default: SalatTracker } = await import('./SalatTracker.js');
const { default: SalatAnalytics } = await import('./SalatAnalytics.js');
const { SalatJourneyView } = await import('../components/salat/SalatJourneyView.js');
const { default: RamadanSalatCard } = await import('../components/RamadanSalatCard.js');
const { salatToday } = await import('../utils/salatDay.js');

const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const TODAY = '2026-10-15';
const PAST = '2026-10-10';
type Status = Record<string, { status: string; auto?: boolean; tasbeeh?: boolean }>;

let qc: QueryClient;
const seedLog = (date: string, over: Status = {}) =>
  qc.setQueryData(['salat', 'log', date], {
    date,
    prayers: { ...Object.fromEntries(FIVE.map((p) => [p, { status: 'pending' }])), ...over },
    nafl: { completed: false, types: [], rakat: 2 },
  });
const seedDays = (days: Record<string, string[]> = {}) =>
  qc.setQueryData(['cycle', 'summary', salatToday()], {
    active: null,
    excusedDays: Object.entries(days).map(([date, excused]) => ({ date, excused })),
  });
const cells = ['09', '10', '11', '12', '13', '14', '15'].map((d) => ({
  date: `2026-10-${d}`,
  completed: 3,
  total: 5,
  logged: true,
}));
const seedWeek = () =>
  qc.setQueryData(['salat', 'analytics', 7, TODAY], { last7Days: cells, calendarData: cells });

function render(
  el: FunctionComponent<never>,
  { url = '/salat', props = {} }: { url?: string; props?: object } = {}
) {
  return renderToString(
    createElement(
      QueryClientProvider,
      { client: qc },
      createElement(MemoryRouter, { initialEntries: [url] }, createElement(el as never, props))
    )
  );
}
/** One prayer's part of the page: from its test id to the next one's. */
const rowOf = (html: string, id: string) =>
  html
    .split('data-testid="prayer-row-')
    .find((s) => s.startsWith(`${id}"`))
    ?.split('</div>')[0];

beforeAll(() => void vi.useFakeTimers({ toFake: ['Date'] }));
beforeEach(() => {
  vi.setSystemTime(new Date(`${TODAY}T16:30:00+06:00`)); // Asr has begun, Maghrib has not
  localStorage.clear();
  localStorage.setItem(
    'bustandeen_location',
    JSON.stringify({ latitude: 23.8103, longitude: 90.4125, name: 'Dhaka' })
  );
  session.user = { uid: 'u2', gender: 'female' };
  Object.assign(ui, { discreetMode: true });
  settings.known = true;
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => onlineManager.setOnline(true));

describe('a past day before her days are known', () => {
  const past = () => render(SalatTracker as never, { url: `/salat?date=${PAST}` });

  it('says that it needs a connection, with no buttons and no "Not logged"', () => {
    onlineManager.setOnline(false);
    seedLog(PAST);
    const html = past();
    expect(html).toContain('salatTracker.dayNeedsConnection');
    expect(html).toContain('common.tryAgain');
    expect(html).not.toMatch(/salatTracker\.(notLogged|kaza|miss|legendMissed)"?[ <]/);
    expect(html).not.toContain('role="group"');
  });

  it('waits while they are being read, without the message', () => {
    seedLog(PAST);
    const html = past();
    expect(html).toContain('loading-spinner');
    expect(html).not.toContain('salatTracker.dayNeedsConnection');
  });

  it('opens as before once they are there', () => {
    seedLog(PAST);
    seedDays();
    const html = past();
    expect(html).not.toContain('salatTracker.dayNeedsConnection');
    expect(html).toContain('role="group"');
  });

  it('never holds today back', () => {
    onlineManager.setOnline(false);
    seedLog(TODAY);
    expect(render(SalatTracker as never)).toContain('role="group"');
  });

  it('never holds a brother back: he can mark a past day without a connection', () => {
    session.user = { uid: 'u1', gender: 'male' };
    onlineManager.setOnline(false);
    const html = past();
    expect(html).not.toContain('salatTracker.dayNeedsConnection');
    expect(html).toContain('role="group"');
  });

  it('gives no dot to a past day of the week strip, only to today', () => {
    seedLog(TODAY);
    seedWeek();
    const dots = () => render(SalatTracker as never).match(/w-2 h-2 rounded-full bg-data/g) ?? [];
    expect(dots()).toHaveLength(1);
    seedDays();
    expect(dots()).toHaveLength(7);
  });
});

describe('discreet mode in the tracker', () => {
  const both = () => {
    seedLog(TODAY, { dhuhr: { status: 'completed', auto: true, tasbeeh: true } });
    seedDays({ [TODAY]: ['fajr', 'maghrib'] });
  };

  it('draws a prayer that was done exactly as an excused one', () => {
    both();
    const html = render(SalatTracker as never);
    const plain = (id: string) =>
      rowOf(html, id)
        ?.split(id)
        .join('ID')
        .replace(/<svg.*?<\/svg>/gs, '')
        .replace(/>[^<>]*ID[^<>]*</gi, '>NAME<')
        .replace(/>(Fajr|Dhuhr|Zuhr)</g, '>NAME<');
    expect(plain('dhuhr')).toBeTruthy();
    expect(plain('dhuhr')).toBe(plain('fajr'));
    expect(html).not.toMatch(/autoMark\.|excus/i);
  });

  it('draws an excused prayer whose time has not come as the other ones', () => {
    both();
    const html = render(SalatTracker as never);
    // Maghrib (excused) and Isha: both "not yet", both with their time.
    expect(html.match(/salatTracker\.notYet/g)).toHaveLength(2);
    expect(html).not.toContain('prayer-row-maghrib');
  });

  it('keeps the full cards when it is off, and for a brother', () => {
    both();
    ui.discreetMode = false;
    expect(render(SalatTracker as never)).not.toContain('prayer-row-');
    ui.discreetMode = true;
    session.user = { uid: 'u1', gender: 'male' };
    qc = new QueryClient(); // a brother has no such days
    seedLog(TODAY, { dhuhr: { status: 'completed' } });
    expect(render(SalatTracker as never)).not.toContain('prayer-row-');
  });

  it('leaves no gap where Nafl and Tahajjud are on a wholly excused day', () => {
    seedLog(TODAY);
    seedDays({ [TODAY]: FIVE });
    expect(render(SalatTracker as never)).toContain('tahajjud.');
    ui.discreetMode = false;
    expect(render(SalatTracker as never)).not.toContain('tahajjud.');
  });

  it('draws the rows of the Ramadan page alike too', () => {
    both();
    const html = render(RamadanSalatCard as never, {
      props: { date: TODAY, naflDay: TODAY, excused: false, excusedIds: ['fajr', 'maghrib'] },
    });
    for (const id of ['fajr', 'dhuhr', 'maghrib', 'isha'])
      expect(html).toContain(`prayer-row-${id}`);
    expect(html).not.toContain('prayer-row-asr'); // open: its buttons are there
    expect(html.match(/salatTracker\.notYet/g)).toHaveLength(2);
  });
});

describe('discreet mode in the statistics', () => {
  const stat = { completed: 3, kaza: 0, missed: 1, pending: 0, mosque: 0, jamat: 0, tasbeeh: 0 };
  const data = {
    periodDays: 15,
    totalDays: 7,
    totalPossiblePrayers: 35,
    completionRate: 90,
    currentStreak: 1,
    bestStreak: 2,
    completedCount: 30,
    kazaCount: 1,
    missedCount: 4,
    mosqueCount: 1,
    jamaatCount: 0,
    fridayCount: 0,
    perPrayer: Object.fromEntries(
      FIVE.map((p) => [p, { ...stat, currentStreak: 0, bestStreak: 0 }])
    ),
    byWeekday: Array.from({ length: 7 }, () => ({ completed: 3, total: 5 })),
    weeklyMosqueTrend: [{ week: '2026-10-09', rate: 20, mosque: 1, total: 5 }],
    calendarData: cells,
    missedReasons: {},
  };
  const page = () => {
    qc.setQueryDefaults(['salat', 'analytics'], { initialData: data });
    return render(SalatAnalytics as never, { url: '/salat/analytics' });
  };
  const NUMBERS = /salatAnalytics\.(resetNote|totalSummary|prayedFormula|completionFormula)\b/;
  const CARDS = /salatAnalytics\.(byWeekday|mosqueTrend)/;

  it('shows the numbers of days and all cards when it is off', () => {
    ui.discreetMode = false;
    seedDays();
    const html = page();
    expect(html).toMatch(NUMBERS);
    expect(html).toMatch(CARDS);
  });

  it('shows neither when it is on', () => {
    seedDays();
    const html = page();
    expect(html).not.toMatch(NUMBERS);
    expect(html).not.toMatch(CARDS);
    expect(html).toContain('salatAnalytics.countsFromStart');
    expect(html).toContain('salatAnalytics.completionFormulaPlain');
  });

  it('counts as on until her days and the setting are known', () => {
    ui.discreetMode = false;
    expect(page()).not.toMatch(CARDS);
    seedDays();
    settings.known = false;
    expect(page()).not.toMatch(CARDS);
  });

  it.each([['male'], [undefined]])('never for an account that says %s', (gender) => {
    session.user = { uid: 'u1', ...(gender ? { gender } : {}) };
    settings.known = false;
    expect(page()).toMatch(CARDS);
  });

  it('gives no number of days in the Journey', () => {
    const phase = {
      index: 0,
      from: '2026-09-01',
      to: null,
      days: 40,
      done: 30,
      kaza: 1,
      missed: 2,
      completionRate: 80,
    };
    const journey = () =>
      render(SalatJourneyView as never, {
        props: {
          journeyPhases: [phase],
          journeyLoading: false,
          chartInfo: { journey: { title: 'j', body: '' } },
          setInfoTopic: () => undefined,
        },
      });
    seedDays();
    expect(journey()).not.toContain('salatAnalytics.journeyDays');
    ui.discreetMode = false;
    expect(journey()).toContain('salatAnalytics.journeyDays');
  });
});
