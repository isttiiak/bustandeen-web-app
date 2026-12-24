import { useMutation } from '@tanstack/react-query';
import api from '../lib/api.js';

/** Turns update emails off or on with the signed link from an email, so it
 *  works without signing in (/unsubscribe). `networkMode: 'always'`: offline,
 *  the page says so at once instead of waiting. */
export function useEmailUpdatesLink() {
  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: { token: string; on: boolean }) =>
      (await api.post<{ ok: boolean; on: boolean }>('/api/email/updates', input)).data,
  });
}
