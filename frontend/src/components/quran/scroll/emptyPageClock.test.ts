// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// The reading clock ran on a muṣḥaf page that could not be loaded (Istiak, 2026-12-28):
// the surah's text was there, but nothing to read was on screen.

const h = vi.hoisted(() => ({
  paused: undefined as boolean | undefined,
  /** Lets the page through, or refuses it */
  answer: undefined as { yes: () => void; no: () => void } | undefined,
}));
vi.mock('react-i18next', () => {
  const t = (k: string) => k;
  const i18n = { language: 'en' };
  return {
    useTranslation: () => ({ t, i18n }),
    initReactI18next: { type: '3rdParty', init: () => undefined },
  };
});
vi.mock('../../../hooks/useQuranReadingSession.js', () => ({
  useQuranReadingSession: (o: { paused?: boolean }) => {
    h.paused = o.paused;
    return { activeSec: 0, isPaused: !!o.paused, addAyat: () => undefined };
  },
}));
vi.mock('../../../utils/mushafFont.js', async (original) => ({
  ...(await original<object>()),
  loadMushafFont: () => Promise.resolve(),
}));
vi.mock('../../../utils/mushaf.js', async (original) => ({
  ...(await original<object>()),
  loadMushafIndex: () => Promise.resolve(Array.from({ length: 604 }, () => [112, 1])),
  loadMushafPage: () =>
    new Promise((resolve, reject) => {
      h.answer = {
        yes: () => resolve([{ parts: [{ surah: 112, ayah: 1, begins: true, words: ['a', 'b'] }] }]),
        no: () => reject(new Error('503')),
      };
    }),
}));

import QuranReader from '../../../pages/QuranReader.js';

const open = () =>
  render(
    createElement(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      createElement(
        MemoryRouter,
        { initialEntries: ['/quran/read/112'] },
        createElement(
          Routes,
          null,
          createElement(Route, { path: '/quran/read/:surah', element: createElement(QuranReader) })
        )
      )
    )
  );

beforeEach(() => {
  h.paused = undefined;
  h.answer = undefined;
  localStorage.clear();
  localStorage.setItem('bustandeen_quran_view', 'page');
  localStorage.setItem('bustandeen_quran_page_look', 'mushaf');
  // Our own text comes from its file; nothing else is on the network.
  vi.stubGlobal('fetch', (url: string) => {
    const own = /^\/quran\/uthmani\/\d+\.json$/.test(url);
    return own
      ? Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')))
      : Promise.reject(new Error('offline'));
  });
  const watcher = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  vi.stubGlobal('ResizeObserver', watcher);
  vi.stubGlobal('IntersectionObserver', watcher);
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  Element.prototype.scrollTo = () => undefined;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('stands still while the page loads and when it cannot be had, and runs once it is there', async () => {
  const { findByText } = open();
  await waitFor(() => expect(h.answer).toBeDefined());
  expect(h.paused).toBe(true);

  h.answer!.no();
  const retry = await findByText('common.retry');
  expect(h.paused).toBe(true);

  h.answer = undefined;
  fireEvent.click(retry);
  await waitFor(() => expect(h.answer).toBeDefined());
  expect(h.paused).toBe(true);
  h.answer!.yes();
  await waitFor(() => expect(h.paused).toBe(false));
});

it('runs when the missing page is read as our text instead', async () => {
  const { findByText } = open();
  await waitFor(() => expect(h.answer).toBeDefined());
  h.answer!.no();
  fireEvent.click(await findByText('quranReader.mushaf.readText'));
  await waitFor(() => expect(h.paused).toBe(false));
});
