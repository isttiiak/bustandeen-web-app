import { describe, expect, it, vi } from 'vitest';

// The hooks module reaches the API client and the auth store, which read the
// browser's storage when imported: these tests only need the answer parser.
vi.mock('../lib/api.js', () => ({ default: {} }));
vi.mock('../store/useAuthStore.js', () => ({ useAuthStore: () => null }));
vi.mock('../i18n.js', () => ({ default: { t: (k: string) => k } }));

import { nudgeFailure } from './useNudges.js';

const reply = (data: unknown) => ({ response: { data } });

describe('nudgeFailure', () => {
  it('a short wait carries what is left and when to try again', () => {
    expect(
      nudgeFailure(
        reply({ ok: false, reason: 'cooldown', left: 5, nextAt: '2026-11-30T10:05:00Z' })
      )
    ).toEqual({ failure: 'wait', status: { left: 5, nextAt: '2026-11-30T10:05:00Z' } });
  });

  it('the day limit says nothing is left', () => {
    expect(nudgeFailure(reply({ ok: false, reason: 'limit', left: 0, nextAt: null }))).toEqual({
      failure: 'limit',
      status: { left: 0, nextAt: null },
    });
  });

  it('"unavailable" has no status, and an unknown failure is a plain error', () => {
    expect(nudgeFailure(reply({ ok: false, reason: 'unavailable' }))).toEqual({
      failure: 'unavailable',
      status: null,
    });
    expect(nudgeFailure(new Error('offline'))).toEqual({ failure: 'error', status: null });
  });
});
