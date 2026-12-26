/** Calendar quarters as the public report names them: '2026-Q3'. */

const nameOf = (year: number, quarter: number): string => `${year}-Q${quarter}`;

/** The quarter `back` quarters before the one that `now` is in. */
function quarterBefore(now: Date, back: number): string {
  const count = now.getFullYear() * 4 + Math.floor(now.getMonth() / 3) - back;
  return nameOf(Math.floor(count / 4), (count % 4) + 1);
}

/** The newest one whose numbers can no longer change. */
export const lastFinishedQuarter = (now = new Date()): string => quarterBefore(now, 1);

/** This quarter and the ones before it, newest first. */
export const recentQuarters = (count: number, now = new Date()): string[] =>
  Array.from({ length: count }, (_, i) => quarterBefore(now, i));

export const quarterHasEnded = (quarter: string, now = new Date()): boolean =>
  quarter < quarterBefore(now, 0);

/** "Jul to Sep 2026" */
export function quarterMonths(quarter: string): string {
  const [year, q] = quarter.split('-Q').map(Number);
  const month = (m: number) =>
    new Date(year ?? 0, m, 1).toLocaleDateString('en', { month: 'short' });
  const first = ((q ?? 1) - 1) * 3;
  return `${month(first)} to ${month(first + 2)} ${year}`;
}
