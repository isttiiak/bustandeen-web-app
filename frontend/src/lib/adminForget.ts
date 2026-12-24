import type { QueryClient } from '@tanstack/react-query';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminReauthStore } from '../store/useAdminReauthStore.js';
import { useAdminConfirmStore } from '../store/useAdminConfirmStore.js';
import { clearAdminDrafts } from '../store/useAdminDraftStore.js';

/**
 * Drops everything that belongs to one admin the moment they are no longer
 * the one signed in (Log out, another admin signing in): the loaded data and
 * the drafts, so the next admin in this tab never sees them, and a question
 * still waiting, so they cannot confirm the previous admin's delete.
 *
 * A session that only ended keeps all that, out of sight, for the same admin
 * (see `held` in useAdminStore). Once they are back, the lists load again:
 * those requests were refused in between. Returns the unsubscribe function.
 */
export function forgetAdminOnSignOut(queryClient: QueryClient): () => void {
  return useAdminStore.subscribe((now, before) => {
    if (before.email && now.email !== before.email) {
      useAdminReauthStore.getState().settle(false);
      useAdminConfirmStore.getState().settle(false);
      clearAdminDrafts();
      queryClient.clear();
    } else if (now.status !== before.status) {
      // Without a sign-in there is nothing left to confirm with a password.
      if (now.status === 'signedOut') useAdminReauthStore.getState().settle(false);
      if (now.status === 'ready' && before.held) void queryClient.invalidateQueries();
    }
  });
}
