import type mongoose from 'mongoose';
import type { Migration } from './runner.js';

/**
 * Puts right the kaza counts that a fault before v5.248.1 changed. Run it only AFTER that
 * version is live: the old code would go on making the same changes.
 *
 * A count covers the prayers from `since` on. Every change of it is an event with the prayer's
 * own date and the moment it was made, so the wrong ones can be found:
 *   a. a mark on a day before `since`, made after that count had begun;
 *   b. a prayer missed before a reset on that same day, un-marked after it;
 *   c. a day paid by "made it up", then lowered again by its own mark.
 * Their sum is taken back out of the count. Left alone, and reported: a prayer whose number
 * was typed in afterwards (the person has put it right), and a record whose start is not known.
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
}
interface LogDoc {
  date: string;
  prayers?: Partial<Record<Prayer, { status?: string }>>;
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
  typedLater: number;
}

function planPrayer(
  since: string,
  began: { at: number; byReset: boolean },
  events: EventDoc[],
  units: UnitDoc[],
  missed: (date: string) => boolean
): Plan {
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
      (u) => u.status === 'owed' && u.missedDate >= since && !missed(u.missedDate)
    );
    pay.push(...unnoticed.map((u) => u._id));
    change = Math.max(0, change - unnoticed.length);
  }
  return {
    wrong,
    change,
    pay,
    owe: wrong.length ? owe : [],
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
      typedLater: 0,
      startNotKnown: 0,
      resetDayUnits: 0,
    };

    for await (const debt of debts.find({ since: { $type: 'string' } })) {
      const { userId } = debt;
      const since = debt.since ?? '';
      counts.checked++;
      const [ev, un, user] = await Promise.all([
        events.find({ userId }).sort({ createdAt: 1 }).toArray(),
        units.find({ userId }).toArray(),
        db.collection<UserDoc>('users').findOne({ uid: userId }),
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
      const missedOn = (p: Prayer) => (date: string) =>
        ownOf(logOn.get(date)?.prayers, p)?.status === 'missed';

      const before = new Map(PRAYERS.map((p) => [p, ownOf(debt.owed, p) ?? 0]));
      const after = new Map<Prayer, number>();
      const wrong: EventDoc[] = [];
      const pay: Id[] = [];
      const owe: Id[] = [];
      for (const p of PRAYERS) {
        const plan = planPrayer(
          since,
          began,
          ev.filter((e) => e.prayer === p),
          un.filter((u) => u.prayer === p),
          missedOn(p)
        );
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
              missedOn(u.prayer)(u.missedDate)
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
