import { useAuthStore } from '../store/useAuthStore.js';

export { UNKNOWN } from '../utils/loadFailed.js';

/**
 * For queries that show a stand-in (all prayers open, no nafl) until the answer comes:
 * tells whether that is all there is. False for a guest, whose record is truly empty.
 */
export function useUnanswered(): (q: { data: unknown; isPlaceholderData: boolean }) => boolean {
  const signedIn = useAuthStore((s) => !!s.user);
  return (q) => signedIn && (q.data === undefined || q.isPlaceholderData);
}
