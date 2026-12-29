import type { PrayerId, PrayerStatus } from '../hooks/useSalatLog.js';
import { isQasrPrayer, PRAYER_ORDER, prayersNow } from './musafir.js';

// Setting out "just now": what the prayer tracker already says, and what still has to be asked.
// Only the first travel prayer is worked out here. The person can change every part of it.

/** What became of the prayer whose time is running and that nobody marked yet. */
export type RunningAnswer =
  /** Prayed at home, before setting out. */
  | 'home'
  /** To be prayed on the road, as a travel prayer (suggested). */
  | 'road'
  /** To be prayed on the road, but in full. */
  | 'road-full';

export interface StartPlan {
  /** Prayers of today that are settled at home. */
  done: PrayerId[];
  /** Their time is over and nothing is marked. */
  unmarked: PrayerId[];
  /** Its time is running and nothing is marked: the question to ask. */
  running: PrayerId | null;
  /** The last prayer that is not a travel prayer; undefined = every prayer of today is one. */
  startAfter?: PrayerId;
  /** The first travel prayer; null when none is left today. */
  first: PrayerId | null;
  /** The first prayer of today that is shortened; null when none is left. */
  firstShort: PrayerId | null;
}

const isDone = (s: PrayerStatus | 'excused' | undefined) => s === 'completed' || s === 'kaza';

/** Null when the running prayer is not known (no saved place): the person says it. */
export function planStart(
  date: string,
  statusOf: (p: PrayerId) => PrayerStatus | 'excused',
  answer: RunningAnswer = 'road',
  now: Date = new Date()
): StartPlan | null {
  const day = prayersNow(date, now);
  if (!day) return null;
  const { over, running } = day;
  const passed = PRAYER_ORDER.slice(0, over);
  const asks = running !== null && statusOf(running) === 'pending';

  // A prayer whose time ended before setting out was owed at home, prayed or not.
  let home = over;
  if (running && (!asks || answer !== 'road')) home++;
  // One prayed ahead of its time (joined) is behind as well.
  while (home < PRAYER_ORDER.length && isDone(statusOf(PRAYER_ORDER[home]!))) home++;

  return {
    done: [...passed, ...(running ? [running] : [])].filter((p) => isDone(statusOf(p))),
    unmarked: passed.filter((p) => statusOf(p) === 'pending'),
    running: asks ? running : null,
    startAfter: PRAYER_ORDER[home - 1],
    first: PRAYER_ORDER[home] ?? null,
    firstShort: PRAYER_ORDER.slice(home).find(isQasrPrayer) ?? null,
  };
}
