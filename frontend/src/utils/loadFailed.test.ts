import { describe, expect, it } from 'vitest';
import { QueryClient, QueryObserver, onlineManager } from '@tanstack/react-query';
import { loadFailed } from './loadFailed.js';

const q = (over: Partial<Parameters<typeof loadFailed>[0]>) => ({
  data: undefined,
  isError: false,
  isPending: true,
  fetchStatus: 'fetching' as const,
  ...over,
});

describe('loadFailed', () => {
  it('is false while the first answer is on its way, and for a query that is off (a guest)', () => {
    expect(loadFailed(q({}))).toBe(false);
    expect(loadFailed(q({ fetchStatus: 'idle' }))).toBe(false);
  });
  it('is true after an error, also while it is asked again', () => {
    expect(loadFailed(q({ isError: true, isPending: false, fetchStatus: 'idle' }))).toBe(true);
    expect(loadFailed(q({ isError: true, isPending: false }))).toBe(true);
  });
  it('is false with an older answer, or an answer that is null', () => {
    expect(loadFailed(q({ data: {}, isError: true, isPending: false }))).toBe(false);
    expect(loadFailed(q({ data: null, isPending: false, fetchStatus: 'idle' }))).toBe(false);
  });
  it('is true when React Query waits for a connection, which is not an error to it', () => {
    onlineManager.setOnline(false);
    const stop = new QueryObserver(new QueryClient(), {
      queryKey: ['x'],
      queryFn: () => 1,
    });
    const off = stop.subscribe(() => undefined);
    const result = stop.getCurrentResult();
    expect(result.isError).toBe(false);
    expect(loadFailed(result)).toBe(true);
    off();
    onlineManager.setOnline(true);
  });
});
