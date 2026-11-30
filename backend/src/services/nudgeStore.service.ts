import Nudge from '../models/Nudge.js';

/** Nudges to one friend within a rolling day: 5 for the five prayers, plus 2 extra. */
const NUDGE_PER_FRIEND_PER_DAY = 7;
/** All friends together in a day: a flood guard, not a number anyone should meet. */
const NUDGE_TOTAL_PER_DAY = 40;
/** The wait between two nudges to the same friend. */
export const NUDGE_GAP_MS = 5 * 60 * 1000;
/** The "day" the limits count over (rolling, not midnight to midnight). */
const NUDGE_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface NudgeStatus {
  /** Nudges the sender may still send this friend today */
  left: number;
  /** When the next one may be sent (ISO); null when no wait is running */
  nextAt: string | null;
}

/**
 * What the sender may still do, per friend. Hidden (deleted-from-history)
 * nudges count: the limits belong to the sender, not to anyone's history.
 */
export async function getNudgeStatuses(
  fromUid: string,
  now: Date = new Date()
): Promise<{ of: (toUid: string) => NudgeStatus }> {
  const cutoff = new Date(now.getTime() - NUDGE_WINDOW_MS);
  const rows = await Nudge.find({ fromUid, createdAt: { $gt: cutoff } }).select('toUid createdAt');
  const perFriend = new Map<string, { count: number; last: number }>();
  for (const r of rows) {
    const cur = perFriend.get(r.toUid) ?? { count: 0, last: 0 };
    cur.count += 1;
    cur.last = Math.max(cur.last, r.createdAt.getTime());
    perFriend.set(r.toUid, cur);
  }
  const totalLeft = Math.max(0, NUDGE_TOTAL_PER_DAY - rows.length);
  return {
    of: (toUid) => {
      const cur = perFriend.get(toUid);
      const left = Math.min(totalLeft, NUDGE_PER_FRIEND_PER_DAY - (cur?.count ?? 0));
      const waitUntil = cur ? cur.last + NUDGE_GAP_MS : 0;
      return {
        left: Math.max(0, left),
        nextAt: waitUntil > now.getTime() ? new Date(waitUntil).toISOString() : null,
      };
    },
  };
}

/** A friendship ended (unfriend, block, deleted account): the nudges between the two go too. */
export async function removeNudgesBetween(a: string, b: string): Promise<void> {
  await Nudge.deleteMany({
    $or: [
      { fromUid: a, toUid: b },
      { fromUid: b, toUid: a },
    ],
  });
}

/** An account was deleted: every nudge it sent or received goes. */
export async function removeNudgesOf(uid: string): Promise<void> {
  await Nudge.deleteMany({ $or: [{ fromUid: uid }, { toUid: uid }] });
}
