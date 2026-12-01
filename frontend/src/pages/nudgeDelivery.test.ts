// @vitest-environment jsdom
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { createInstance } from 'i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// How a nudge reaches someone with the app open: the opening dialog once, a
// toast for later arrivals, and the nudge keeps waiting until it is opened.

const net = vi.hoisted(() => ({
  nudges: [] as Array<Record<string, unknown>>,
  posts: [] as Array<{ url: string; body: unknown }>,
}));
vi.mock('../lib/api.js', () => ({
  default: {
    get: vi.fn(async () => ({ data: { ok: true, nudges: net.nudges } })),
    post: vi.fn(async (url: string, body: unknown) => {
      net.posts.push({ url, body });
      return { data: { ok: true } };
    }),
  },
}));
vi.mock('../store/useAuthStore.js', () => {
  const state = () => ({ user: { uid: 'me' }, isDemoMode: false });
  const useAuthStore = Object.assign((select: (s: unknown) => unknown) => select(state()), {
    getState: state,
  });
  return { useAuthStore };
});

import NudgeDialog from '../components/friends/NudgeDialog.js';

const nudge = (fromUid: string, name: string, over: Record<string, unknown> = {}) => ({
  fromUid,
  displayName: name,
  count: 1,
  message: '',
  nudgedAt: '2026-12-01T10:00:00.000Z',
  fresh: true,
  ...over,
});

const i18n = createInstance();
beforeAll(async () => {
  // jsdom has no matchMedia; the toaster asks it about reduced motion
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
  await i18n
    .use(initReactI18next)
    .init({ lng: 'en', resources: {}, interpolation: { escapeValue: false } });
});
afterEach(() => {
  cleanup();
  net.nudges = [];
  net.posts = [];
});

function mount(qc: QueryClient) {
  return render(
    createElement(
      I18nextProvider,
      { i18n },
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(MemoryRouter, null, createElement(Toaster), createElement(NudgeDialog))
      )
    )
  );
}
const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('nudge delivery while the app is open', () => {
  it('the opening dialog shows a fresh nudge; closing it tells the server but keeps the nudge waiting', async () => {
    net.nudges = [nudge('ali', 'Ali', { message: 'Come back soon' })];
    mount(client());
    await screen.findByTestId('nudge-dialog');
    expect(screen.getByText('Ali nudged you')).toBeTruthy();
    expect(screen.getByText('Come back soon')).toBeTruthy();

    act(() => screen.getByRole('button', { name: 'Dismiss' }).click());
    await waitFor(() => expect(screen.queryByTestId('nudge-dialog')).toBeNull());
    // "notified", never "dismiss": the friend's card still holds it
    expect(net.posts).toEqual([
      { url: '/api/social/nudges/notified', body: { fromUids: ['ali'] } },
    ]);
  });

  it('a nudge already announced does not open the dialog again', async () => {
    net.nudges = [nudge('ali', 'Ali', { fresh: false })];
    mount(client());
    await waitFor(() => expect(net.posts).toEqual([]));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByTestId('nudge-dialog')).toBeNull();
  });

  it('a nudge that arrives later is a toast with View, not a window', async () => {
    const qc = client();
    mount(qc);
    await waitFor(() => expect(qc.getQueryState(['social', 'nudges'])?.status).toBe('success'));

    net.nudges = [nudge('sara', 'Sara')];
    await act(async () => {
      await qc.invalidateQueries({ queryKey: ['social', 'nudges'], exact: true });
    });

    await screen.findByText('Sara remembered you');
    expect(screen.getByRole('button', { name: 'View' })).toBeTruthy();
    expect(screen.queryByTestId('nudge-dialog')).toBeNull();
    await waitFor(() =>
      expect(net.posts).toEqual([
        { url: '/api/social/nudges/notified', body: { fromUids: ['sara'] } },
      ])
    );

    // the same nudge on the next poll is not announced twice
    await act(async () => {
      await qc.invalidateQueries({ queryKey: ['social', 'nudges'], exact: true });
    });
    expect(screen.getAllByText('Sara remembered you')).toHaveLength(1);
  });
});
