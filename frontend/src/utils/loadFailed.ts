import type { UseQueryResult } from '@tanstack/react-query';

export type LoadQuery = Pick<
  UseQueryResult<unknown>,
  'data' | 'isError' | 'isPending' | 'fetchStatus' | 'refetch'
>;

/**
 * There is nothing to show and none is on its way: the request failed, or it
 * waits for a connection (React Query pauses it when the browser is offline,
 * which is not `isError`). A screen must say so, never show 0 or "none yet".
 * An older answer is still shown, and a query that is off (a guest) is not a failure.
 */
export function loadFailed(q: Omit<LoadQuery, 'refetch'>): boolean {
  return q.data === undefined && (q.isError || (q.isPending && q.fetchStatus === 'paused'));
}

/** Stands where a number would, while the number is not known. */
export const UNKNOWN = '–';
