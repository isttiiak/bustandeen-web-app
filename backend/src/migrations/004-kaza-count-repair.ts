import type mongoose from 'mongoose';
import type { Migration } from './runner.js';

/**
 * Puts right the kaza counts that a fault before v5.248.1 (d: v5.248.2) changed. Run it only AFTER
 * v5.248.2 is live: the old code would go on making the same changes.
 *
 * A count covers the prayers from `since` on. Every change of it is an event with the prayer's
 * own date and the moment it was made, so the wrong ones can be found:
 *   a. a mark on a day before `since`, made after that count had begun;
 *   b. a prayer missed before a reset on that same day, un-marked after it;
 *   c. a day paid by "made it up", then lowered again by its own mark;
 *   d. a Done or Kaza mark that was taken back, before v5.248.2: the prayer reads "not logged"
 *      but the count was not raised again. It is owed once more, as the app now does it.
 * Their sum is taken back out of the count. Left alone, and reported: a prayer whose number
 * was typed in afterwards (the person has put it right), a record whose start is not known, and
 * for d. a Miss of the person's own that was taken back, which leaves the same traces but was
 * saved in the same moment. A day inside an episode of Rayhanah is never raised.
 * A typed number followed by a Kaza mark cannot be told from two real paybacks: not repaired.
 *
 * To undo: `countRepair.before` on the debt has the old counts, `was` on an event its old delta.
 * Idempotent: a repaired event has delta 0, and `countRepair` stops a second change of the count.
 */

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
type Prayer = (typeof PRAYERS)[number];
type Id = mongoose.mongo.ObjectId;

interface DebtDoc {
  _id: Id;
  userId: string;
  owed?: Partial<Record<Prayer, number>>;
  since?: string;
  lastAccrualDate?: string;
  createdAt?: Date;
  countRepair?: unknown;
}
interface EventDoc {
  _id: Id;
  date: string;
  prayer: Prayer;
  delta: number;
  kind?: string;
  createdAt: Date;
}
interface UnitDoc {
  _id: Id;
  prayer: Prayer;
  missedDate: string;
  status: 'owed' | 'paid';
  paidAt?: Date;
  updatedAt: Date;
  clearedByReset?: boolean;
  paidByMark?: boolean;
}
interface LogDoc {
  date: string;
  updatedAt?: Date;
  prayers?: Partial<Record<Prayer, { status?: string }>>;
}
interface EpisodeDoc {
  userId: string;
  startDate: string;
  endDate?: string | null;
}
interface UserDoc {
  uid: string;
  statsResets?: { kaza?: { date: string; resetAt: Date }[] };
}

const DAY_MS = 86_400_000;
/** An event and the unit it paid were written one after the other. */
const SAME_WRITE_MS = 5000;
/** A backup import writes the whole history at once: nothing that close to the start counts. */
const START_MARGIN_MS = 2000;

const near = (a: Date | undefined, b: Date): boolean =>
  !!a && Math.abs(a.getTime() - b.getTime()) < SAME_WRITE_MS;
/** The date is the "today" of that moment somewhere on earth. */
const isDayOf = (date: string, at: Date): boolean =>
  Math.abs(Date.parse(`${date}T12:00:00Z`) - at.getTime()) <= 2 * DAY_MS;

const ownOf = <T>(of: Partial<Record<Prayer, T>> | undefined, p: Prayer): T | undefined =>
  new Map(Object.entries(of ?? {})).get(p) as T | undefined;
const owedFields = (of: [Prayer, number][]): Record<string, number> =>
  Object.fromEntries(of.map(([p, n]) => [`owed.${p}`, n]));

/** The moment the current count began, or null when it cannot be known. */
function countBegan(
  debt: DebtDoc,
  since: string,
  events: EventDoc[],
  user: UserDoc | null
): { at: number; byReset: boolean } | null {
  const resets = [
    ...events.filter((e) => e.kind === 'reset' && e.date === since).map((e) => e.createdAt),
    ...(user?.statsResets?.kaza ?? []).filter((r) => r.date === since).map((r) => r.resetAt),
  ].map((d) => new Date(d).getTime());
  if (resets.length) return { at: Math.max(...resets), byReset: true };
  if (debt.createdAt && isDayOf(since, debt.createdAt))
    return { at: debt.createdAt.getTime(), byReset: false };
  return null;
}

interface Plan {
  wrong: EventDoc[];
  /** Added to the count. */
  change: number;
  pay: Id[];
  owe: Id[];
  /** Days whose mark was taken back (d): their logs read missed again. */
  unmarked: string[];
  missTakenBack: number;
  typedLater: number;
}
interface Days {
  status: (date: string) => string | undefined;
  savedAt: (date: string) => Date | undefined;
  /** The automatic counting has passed the day. */
  counted: (date: string) => boolean;
  inEpisode: (date: string) => boolean;
}

function planPrayer(
  since: string,
  began: { at: number; byReset: boolean },
  events: EventDoc[],
  units: UnitDoc[],
  days: Days
): Plan {
  const missed = (date: string) => days.status(date) === 'missed';
  const later = events.filter(
    (e) => e.kind !== 'reset' && e.createdAt.getTime() > began.at + START_MARGIN_MS
  );
  const unitOn = new Map(units.map((u) => [u.missedDate, u]));
  const missedAgain = (date: string, after: number) =>
    later.some((e) => e.date === date && e.delta === 1 && e.createdAt.getTime() > after);
  /** A tap or typed number: dated the day it was made, a day that has no miss of its own. */
  const byHand = (e: EventDoc) =>
    isDayOf(e.date, e.createdAt) && !(Math.abs(e.delta) === 1 && unitOn.has(e.date));

  const found: EventDoc[] = later.filter((e) => e.date < since && Math.abs(e.delta) === 1); // a
  const owe: Id[] = [];

  const first = unitOn.get(since);
  if (began.byReset && first?.status === 'paid' && !missed(since) && !missedAgain(since, 0)) {
    const e = later.find(
      (x) => x.date === since && x.delta === -1 && near(first.paidAt, x.createdAt)
    );
    if (e) found.push(e); // b
  }

  for (const u of units) {
    if (u.status !== 'paid' || !u.paidAt || u.missedDate < since || missed(u.missedDate)) continue;
    const paidAt = u.paidAt;
    const tap = later.find((e) => e.delta === -1 && near(paidAt, e.createdAt) && byHand(e));
    if (!tap || tap.date === u.missedDate) continue;
    const mark = later.find(
      (e) =>
        e.date === u.missedDate &&
        e.delta === -1 &&
        e.createdAt.getTime() > paidAt.getTime() + SAME_WRITE_MS
    );
    if (!mark || missedAgain(u.missedDate, tap.createdAt.getTime())) continue;
    found.push(mark); // c
    // The old code then paid another day's unit in its place.
    const other = units.find(
      (o) =>
        o !== u && o.status === 'paid' && near(o.paidAt, mark.createdAt) && missed(o.missedDate)
    );
    if (other) owe.push(other._id);
  }

  const takenBack = new Map<EventDoc, UnitDoc>();
  let missTakenBack = 0;
  for (const u of units) {
    const date = u.missedDate;
    if (u.status !== 'paid' || u.clearedByReset || u.paidByMark !== undefined) continue;
    if (date < since || !days.counted(date) || days.inEpisode(date)) continue;
    if (days.status(date) !== 'pending') continue;
    const mark = later.find(
      (e) => e.date === date && e.delta === -1 && near(u.paidAt, e.createdAt)
    );
    if (!mark || found.includes(mark) || missedAgain(date, mark.createdAt.getTime())) continue;
    if (near(days.savedAt(date), mark.createdAt)) {
      missTakenBack++; // the save that lowered the count is the one that un-marked it
      continue;
    }
    found.push(mark); // d
    takenBack.set(mark, u);
  }

  const wrong = found.filter(
    (w) =>
      !later.some(
        (e) =>
          e.createdAt > w.createdAt &&
          !found.includes(e) &&
          byHand(e) &&
          !units.some((u) => near(u.paidAt, e.createdAt))
      )
  );
  let change = -wrong.reduce((sum, e) => sum + e.delta, 0);
  const pay: Id[] = [];
  if (change > 0) {
    // A count already at 0 could not go down for a prayer that was made up after that. Its
    // unit is still owed though its day is not missed: it takes one of the missing ones.
    const unnoticed = units.filter(
      (u) =>
        u.status === 'owed' &&
        u.missedDate >= since &&
        ['completed', 'kaza'].includes(days.status(u.missedDate) ?? '')
    );
    pay.push(...unnoticed.map((u) => u._id));
    change = Math.max(0, change - unnoticed.length);
  }
  const back = wrong.flatMap((e) => takenBack.get(e) ?? []);
  return {
    wrong,
    change,
    pay,
    owe: wrong.length ? [...owe, ...back.map((u) => u._id)] : [],
    unmarked: back.map((u) => u.missedDate),
    missTakenBack,
    typedLater: found.length - wrong.length,
  };
}

export const kazaCountRepair: Migration = {
  id: '004-kaza-count-repair',
  description: 'Take changes that were not part of the kaza count back out of it',
  async up({ db, apply }) {
    const debts = db.collection<DebtDoc>('salatdebts');
    const events = db.collection<EventDoc & { userId: string }>('salatdebtevents');
    const units = db.collection<UnitDoc & { userId: string }>('kazaunits');
    const counts = {
      checked: 0,
      people: 0,
      prayersAdded: 0,
      prayersTakenOff: 0,
      unmarked: 0,
      missTakenBack: 0,
      typedLater: 0,
      startNotKnown: 0,
      resetDayUnits: 0,
    };

    for await (const debt of debts.find({ since: { $type: 'string' } })) {
      const { userId } = debt;
      const since = debt.since ?? '';
      counts.checked++;
      const [ev, un, user, episodes] = await Promise.all([
        events.find({ userId }).sort({ createdAt: 1 }).toArray(),
        units.find({ userId }).toArray(),
        db.collection<UserDoc>('users').findOne({ uid: userId }),
        db.collection<EpisodeDoc>('cyclelogs').find({ userId }).toArray(),
      ]);
      const began = countBegan(debt, since, ev, user);
      if (!began) {
        counts.startNotKnown++;
        continue;
      }
      const logs = await db
        .collection<LogDoc>('salatlogs')
        .find({ userId, date: { $in: un.map((u) => u.missedDate) } })
        .toArray();
      const logOn = new Map(logs.map((l) => [l.date, l]));
      const statusOn = (p: Prayer) => (date: string) => ownOf(logOn.get(date)?.prayers, p)?.status;
      const days = {
        savedAt: (date: string) => logOn.get(date)?.updatedAt,
        counted: (date: string) => date <= (debt.lastAccrualDate ?? ''),
        inEpisode: (date: string) =>
          episodes.some((c) => c.startDate <= date && date <= (c.endDate ?? date)),
      };

      const before = new Map(PRAYERS.map((p) => [p, ownOf(debt.owed, p) ?? 0]));
      const after = new Map<Prayer, number>();
      const wrong: EventDoc[] = [];
      const pay: Id[] = [];
      const owe: Id[] = [];
      const unmarked: [Prayer, string][] = [];
      for (const p of PRAYERS) {
        const plan = planPrayer(
          since,
          began,
          ev.filter((e) => e.prayer === p),
          un.filter((u) => u.prayer === p),
          { ...days, status: statusOn(p) }
        );
        counts.missTakenBack += plan.missTakenBack;
        counts.unmarked += plan.unmarked.length;
        unmarked.push(...plan.unmarked.map((date): [Prayer, string] => [p, date]));
        counts.typedLater += plan.typedLater;
        wrong.push(...plan.wrong);
        pay.push(...plan.pay);
        owe.push(...plan.owe);
        const was = before.get(p) ?? 0;
        const now = Math.max(0, was + plan.change);
        if (now !== was) after.set(p, now);
        if (!debt.countRepair) {
          counts.prayersAdded += Math.max(0, now - was);
          counts.prayersTakenOff += Math.max(0, was - now);
        }
      }
      // Missed at the reset on that same day and not touched since: not in the count.
      const cleared = began.byReset
        ? un.filter(
            (u) =>
              u.missedDate >= since &&
              !u.clearedByReset &&
              u.updatedAt.getTime() < began.at &&
              statusOn(u.prayer)(u.missedDate) === 'missed'
          )
        : [];
      counts.resetDayUnits += cleared.length;
      if (wrong.length && !debt.countRepair) counts.people++;
      if (!apply) continue;

      if (cleared.length)
        await units.updateMany(
          { _id: { $in: cleared.map((u) => u._id) } },
          { $set: { clearedByReset: true } }
        );
      if (!wrong.length) continue;
      if (!debt.countRepair) {
        // One write, only while the counts are still the ones read above.
        const done = await debts.updateOne(
          {
            _id: debt._id,
            since,
            countRepair: { $exists: false },
            ...owedFields([...after.keys()].map((p) => [p, before.get(p) ?? 0])),
          },
          {
            $set: {
              ...owedFields([...after]),
              countRepair: { at: new Date(), before: Object.fromEntries(before) },
            },
          }
        );
        if (done.modifiedCount !== 1)
          throw new Error('A kaza count changed during the repair: run it again');
        const now = new Date();
        await units.updateMany(
          { _id: { $in: pay }, status: 'owed' },
          { $set: { status: 'paid', paidAt: now } }
        );
        await units.updateMany(
          { _id: { $in: owe }, status: 'paid' },
          { $set: { status: 'owed' }, $unset: { paidAt: '' } }
        );
        for (const [p, date] of unmarked)
          await db
            .collection('salatlogs')
            .updateOne(
              { userId, date, [`prayers.${p}.status`]: 'pending' },
              { $set: { [`prayers.${p}.status`]: 'missed', [`prayers.${p}.auto`]: true } }
            );
      }
      for (const e of wrong)
        await events.updateOne(
          { _id: e._id, delta: e.delta },
          { $set: { delta: 0, was: e.delta } as Partial<EventDoc> }
        );
    }
    return counts;
  },
};
