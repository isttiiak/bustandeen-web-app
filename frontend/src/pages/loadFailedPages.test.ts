import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { createInstance } from 'i18next';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// The stores read localStorage and sessionStorage when they are first imported.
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
vi.mock('../store/useAuthStore.js', () => {
  const state = () => ({ user: { uid: 'u1', gender: 'female' }, isDemoMode: false });
  const useAuthStore = Object.assign(
    (select?: (s: unknown) => unknown) => (select ? select(state()) : state()),
    {
      getState: state,
      setState: () => undefined,
      subscribe: () => () => undefined,
    }
  );
  return { useAuthStore };
});
vi.mock('../store/useUiStore.js', () => {
  const state = () => ({ discreetMode: false, reduceMotion: false, hideBmi: false });
  const useUiStore = Object.assign((select: (s: unknown) => unknown) => select(state()), {
    getState: state,
    setState: () => undefined,
    subscribe: () => () => undefined,
  });
  return { useUiStore };
});
// Portaled even while closed, which a server render cannot do.
vi.mock('../components/SignInSheet.js', () => ({
  SignInSheet: () => null,
  default: () => null,
  useSignInGate: () => ({ isGuest: false, canSave: () => true, sheet: null }),
}));
vi.mock('../components/fasting/FastingSettingsSheet.js', () => ({ default: () => null }));
vi.mock('../components/fasting/FastingTypeSheet.js', () => ({ default: () => null }));
vi.mock('../components/fasting/FastingMakruhModal.js', () => ({ default: () => null }));
vi.mock('../components/QuranSettings.js', () => ({ default: () => null }));
vi.mock('../components/CycleEditModal.js', () => ({ default: () => null }));
vi.mock('../components/RayhanahSettingsDrawer.js', () => ({ default: () => null }));
vi.mock('../components/ChartInfoModal.js', () => ({ default: () => null, InfoButton: () => null }));
vi.mock('../components/ConfirmDialog.js', () => ({ default: () => null }));

import AreaOverview from '../components/journey/AreaOverview.js';
import CycleAnalytics from './CycleAnalytics.js';
import FastingAnalytics from './FastingAnalytics.js';
import FastingTracker from './FastingTracker.js';
import Friends from './Friends.js';
import QuranAnalytics from './QuranAnalytics.js';
import QuranBookmarks from './QuranBookmarks.js';
import QuranHabit from './QuranHabit.js';
import QuranKhatam from './QuranKhatam.js';
import RamadanAnalytics from './RamadanAnalytics.js';
import RamadanTracker from './RamadanTracker.js';

// The browser copy no longer keeps these answers, so a reload without a connection has
// nothing to show. The screens then said "No friends yet", 0 fasts, "Begin a khatam".

const i18n = createInstance();
beforeAll(async () => {
  await i18n.use(initReactI18next).init({ lng: 'en', resources: {} });
  // In Ramadan 1448 (from 8 February 2027), so that both Ramadan pages show the month.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2027-02-20T16:00:00+06:00'));
});
afterAll(() => void vi.useRealTimers());
afterEach(() => onlineManager.setOnline(true));

function render(page: ComponentType, online: boolean): string {
  onlineManager.setOnline(online);
  return renderToString(
    createElement(
      I18nextProvider,
      { i18n },
      createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        createElement(MemoryRouter, null, createElement(page))
      )
    )
  );
}

const overview = (area: 'salat' | 'zikr' | 'quran' | 'fasting') => () =>
  createElement(AreaOverview, { area });

/** Page, what it says, and what it must not say. */
const PAGES: Array<[string, ComponentType, string, string[]]> = [
  ['Friends', Friends, 'friends.loadFailed', ['friends.noFriendsTitle']],
  [
    'Quran',
    QuranHabit,
    'quranHabit.loadFailed',
    ['quranHabit.noGoalYet', 'quranHabit.beginKhatam', '>0<'],
  ],
  ['Khatam', QuranKhatam, 'quranHabit.loadFailed', ['loading-spinner']],
  ['saved', QuranBookmarks, 'quranBookmarks.loadFailed', ['No saved āyāt yet']],
  ['Quran statistics', QuranAnalytics, 'quranHabit.loadFailed', ['topSurahsEmpty', '>0<']],
  ['Fasting', FastingTracker, 'fasting.loadFailed', ['>0<']],
  ['Fasting statistics', FastingAnalytics, 'fasting.loadFailed', ['No fasts logged yet', '>0<']],
  ['Ramadan', RamadanTracker, 'fasting.loadFailed', ['0 fasted', 'Your month', '>0<']],
  ['Ramadan statistics', RamadanAnalytics, 'fasting.loadFailed', ['notLogged', '>0<']],
  ['cycle statistics', CycleAnalytics, 'rayhanah.loadError', ['>0<']],
  ['Salat journey', overview('salat'), 'salatAnalytics.loadError', ['0%', 'freshStart.never']],
  ['Zikr journey', overview('zikr'), 'zikrAnalytics.couldNotLoad', ['freshStart.never']],
  ['Quran journey', overview('quran'), 'quranHabit.loadFailed', ['freshStart.never']],
  ['Fasting journey', overview('fasting'), 'fasting.loadFailed', ['freshStart.never']],
];

describe('a page that could not load its answers says so', () => {
  it.each(PAGES)('%s', (_name, page, says, never) => {
    const html = render(page, false);
    expect(html).toContain('data-testid="load-failed"');
    expect(html).toContain(says);
    for (const text of never) expect(html).not.toContain(text);
  });

  it.each(PAGES)('%s: not while the first answer is still on its way', (_name, page) => {
    expect(render(page, true)).not.toContain('data-testid="load-failed"');
  });

  it('Fasting: "Manage" stays closed, so an unknown number cannot be saved as 0', () => {
    for (const online of [false, true]) {
      const button = render(FastingTracker, online).match(
        /<button[^>]*aria-label="Manage make-up fasts and vows"[^>]*>/
      )?.[0];
      expect(button).toMatch(/ disabled=""/);
    }
  });

  it('Quran: a dua cannot be switched while it is not known whether it is saved', () => {
    const buttons = render(QuranHabit, false).match(
      /<button[^>]*aria-label="quranHabit\.saveDuaAriaLabel"[^>]*>/g
    );
    expect(buttons?.length).toBeGreaterThan(5);
    for (const b of buttons ?? []) expect(b).toMatch(/ disabled=""/);
  });
});
