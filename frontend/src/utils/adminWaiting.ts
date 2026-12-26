const HOUR = 3_600_000;

const age = (at: string, now: number): string => {
  const hours = Math.max(0, Math.floor((now - Date.parse(at)) / HOUR));
  if (hours < 1) return 'under 1 h';
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day' : `${days} days`;
};

/** How long something has waited, and how urgent that is: a day, three days. */
export function waitingTime(
  at: string,
  now = Date.now()
): { text: string; level: 'new' | 'day' | 'late' } {
  const waited = now - Date.parse(at);
  return {
    text: age(at, now),
    level: waited >= 72 * HOUR ? 'late' : waited >= 24 * HOUR ? 'day' : 'new',
  };
}

/** "3 h ago", for the recent activity. */
export const howLongAgo = (at: string, now = Date.now()): string => `${age(at, now)} ago`;
