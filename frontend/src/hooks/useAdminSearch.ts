import { useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';
import { searchHeader } from '../utils/adminSearch.js';

interface AdminFound {
  kind: 'user' | 'donation' | 'zikr' | 'feedback';
  /** The uid of a user, the id of anything else. */
  id: string;
  title: string;
  detail: string;
}

/** Shorter text matches nearly everything; the server refuses it too. */
export const SEARCH_MIN = 2;

/** People, donations, requests and messages this admin may open. */
export function useAdminFind(text: string) {
  return useQuery<AdminFound[]>({
    queryKey: ['admin', 'search', text],
    queryFn: async ({ signal }) =>
      (
        await api.get<{ results: AdminFound[] }>('/api/admin/search', {
          headers: searchHeader(text),
          signal,
        })
      ).data.results,
    enabled: text.length >= SEARCH_MIN,
    staleTime: 10_000,
  });
}
