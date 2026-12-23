import type { QueryClient } from '@tanstack/react-query';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminReauthStore } from '../store/useAdminReauthStore.js';

/**
 * Drops everything that belongs to one admin the moment they are no longer
 * the one signed in (Log out, a session that ended, another admin signing in
 * from another tab): the loaded data, so the next admin in this tab never sees
 * it, and a password prompt still waiting, so they cannot confirm the previous
 * admin's delete. Returns the unsubscribe function.
 */
export function forgetAdminOnSignOut(queryClient: QueryClient): () => void {
  return useAdminStore.subscribe((now, before) => {
    if (!before.email || now.email === before.email) return;
    useAdminReauthStore.getState().settle(false);
    queryClient.clear();
  });
}
