import { useCallback } from 'react';
import { create } from 'zustand';

/**
 * What an admin has written and not sent yet, so leaving a page and coming
 * back does not lose it. In memory only: a draft can hold a person's name and
 * address, so it never goes into browser storage, and it is dropped when the
 * admin signs out (lib/adminForget.ts).
 */
const useAdminDraftStore = create<{ drafts: Record<string, unknown> }>(() => ({ drafts: {} }));

export const clearAdminDrafts = () => useAdminDraftStore.setState({ drafts: {} });

/** useState for a draft. `empty` must be a constant: setting it again removes the draft. */
export function useAdminDraft<T>(
  key: string,
  empty: T
): [T, (next: T | ((current: T) => T)) => void] {
  const value = useAdminDraftStore((s) => (key in s.drafts ? (s.drafts[key] as T) : empty));
  const setValue = useCallback(
    (next: T | ((current: T) => T)) =>
      useAdminDraftStore.setState(({ drafts }) => {
        const { [key]: current = empty, ...others } = drafts;
        const now = typeof next === 'function' ? (next as (c: T) => T)(current as T) : next;
        return { drafts: now === empty ? others : { ...others, [key]: now } };
      }),
    [key, empty]
  );
  return [value, setValue];
}
