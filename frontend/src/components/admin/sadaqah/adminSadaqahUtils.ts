import type { Donation } from '../../../types/api.js';

export function donorLabel(d: Donation): string {
  if (d.isAnonymous) return 'Anonymous';
  return d.donorName || '(no name)';
}

/** The card of one waiting donation, for the jump from the list. */
export const pendingCardId = (id: string): string => `pending-${id}`;
