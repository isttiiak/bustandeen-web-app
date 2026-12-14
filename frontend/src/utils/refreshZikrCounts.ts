import type { QueryClient } from '@tanstack/react-query';
import { useZikrStore } from '../store/useZikrStore.js';

/** The server changed zikr counts by itself ("Auto-mark prayers"): send what is waiting
 * here, then read the counts again. */
export async function refreshZikrCounts(qc: QueryClient): Promise<void> {
  await useZikrStore.getState().flush();
  await useZikrStore.getState().hydrate();
  await qc.invalidateQueries({ queryKey: ['analytics'] });
}
