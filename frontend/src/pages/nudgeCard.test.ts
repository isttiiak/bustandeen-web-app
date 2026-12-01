// @vitest-environment jsdom
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { createInstance } from 'i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// A friend who nudged me: their card button is "Remembered you", it opens the
// card, and Done or Nudge back is what clears it.

const net = vi.hoisted(() => ({ posts: [] as Array<{ url: string; body: unknown }> }));
vi.mock('../lib/api.js', () => ({
  default: {
    get: vi.fn(async () => ({ data: { ok: true } })),
    post: vi.fn(async (url: string, body: unknown) => {
      net.posts.push({ url, body });
      return { data: { ok: true } };
    }),
  },
}));
vi.mock('../store/useAuthStore.js', () => {
  const state = () => ({ user: { uid: 'me' }, isDemoMode: false });
  return {
    useAuthStore: Object.assign((s: (x: unknown) => unknown) => s(state()), { getState: state }),
  };
});

import { CircleRow } from '../components/friends/CircleRow.js';
import { NudgeReceivedSheet } from '../components/friends/NudgeReceivedSheet.js';
import type { FriendStats } from '../hooks/useSocial.js';
import type { IncomingNudge } from '../hooks/useNudges.js';

const friend = (over: Partial<FriendStats> = {}): FriendStats =>
  ({
    uid: 'ali',
    displayName: 'Ali',
    isMe: false,
    visibility: 'streaks',
    activeDays: 0,
    weekDays: 7,
    canNudge: true,
    nudgeLeft: 7,
    ...over,
  }) as FriendStats;
const nudge: IncomingNudge = {
  fromUid: 'ali',
  displayName: 'Ali',
  count: 2,
  message: 'Thinking of you',
  nudgedAt: '2026-12-01T10:00:00.000Z',
  fresh: false,
};

const i18n = createInstance();
beforeAll(async () => {
  await i18n
    .use(initReactI18next)
    .init({ lng: 'en', resources: {}, interpolation: { escapeValue: false } });
});
afterEach(() => {
  cleanup();
  net.posts = [];
});

const wrap = (el: ReturnType<typeof createElement>) =>
  render(
    createElement(
      I18nextProvider,
      { i18n },
      createElement(
        QueryClientProvider,
        { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
        createElement(MemoryRouter, null, el)
      )
    )
  );
const row = (extra: Record<string, unknown>) =>
  createElement(CircleRow, {
    f: friend(),
    i: 0,
    board: 'today',
    allTimeLoading: false,
    onNudge: () => undefined,
    ...extra,
  });

describe('the friend card button', () => {
  it('is Nudge normally', () => {
    wrap(row({}));
    expect(screen.getByRole('button', { name: 'Nudge Ali' })).toBeTruthy();
    expect(screen.queryByText('Remembered you')).toBeNull();
  });

  it('becomes "Remembered you" and opens the card when the friend nudged me', () => {
    const open = vi.fn();
    wrap(row({ nudgedMe: nudge, onOpenNudge: open }));
    expect(screen.queryByRole('button', { name: 'Nudge Ali' })).toBeNull();
    act(() => screen.getByRole('button', { name: 'Ali remembered you. Open' }).click());
    expect(open).toHaveBeenCalledOnce();
  });

  it('rests with a countdown after I nudge, and says Nudged when all are used', () => {
    const soon = new Date(Date.now() + 4 * 60_000 + 30_000).toISOString();
    const { unmount } = wrap(row({ f: friend({ nudgeLeft: 5, nudgeNextAt: soon }) }));
    const waiting = screen.getByRole('button', { name: /You nudged Ali\. You can nudge again in/ });
    expect((waiting as HTMLButtonElement).disabled).toBe(true);
    unmount();
    wrap(row({ f: friend({ nudgeLeft: 0 }) }));
    expect(screen.getByText('Nudged')).toBeTruthy();
  });
});

describe('the nudge card', () => {
  const sheet = (f: FriendStats, onClose = vi.fn(), onNudgeBack = vi.fn()) => {
    wrap(createElement(NudgeReceivedSheet, { nudge, friend: f, onClose, onNudgeBack }));
    return { onClose, onNudgeBack };
  };

  it('shows who, how many times and the note', () => {
    sheet(friend());
    expect(screen.getByText('Ali has nudged you 2 times')).toBeTruthy();
    expect(screen.getByText('Thinking of you')).toBeTruthy();
  });

  it('Done marks it seen and closes', async () => {
    const { onClose } = sheet(friend());
    act(() => screen.getByRole('button', { name: 'Done' }).click());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(net.posts).toEqual([{ url: '/api/social/nudges/dismiss', body: { fromUids: ['ali'] } }]);
  });

  it('Nudge back marks it seen, closes and opens the compose sheet for that friend', async () => {
    const f = friend();
    const { onClose, onNudgeBack } = sheet(f);
    act(() => screen.getByRole('button', { name: 'Nudge back' }).click());
    await waitFor(() => expect(onNudgeBack).toHaveBeenCalledWith(f));
    expect(onClose).toHaveBeenCalled();
    expect(net.posts[0]?.url).toBe('/api/social/nudges/dismiss');
  });

  it('Nudge back waits while my own nudge to them is resting, and when all are used', () => {
    const soon = new Date(Date.now() + 3 * 60_000).toISOString();
    const first = sheet(friend({ nudgeNextAt: soon }));
    expect((screen.getByRole('button', { name: 'Nudge back' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(screen.getByText(/You can send the next nudge in/)).toBeTruthy();
    expect(first.onNudgeBack).not.toHaveBeenCalled();
    cleanup();
    sheet(friend({ nudgeLeft: 0 }));
    expect((screen.getByRole('button', { name: 'Nudge back' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(screen.getByText(/used all your nudges/)).toBeTruthy();
  });
});
