import SalatDebt, { ISalatDebt } from '../models/SalatDebt.js';
import SalatDebtEvent from '../models/SalatDebtEvent.js';
import SalatLog from '../models/SalatLog.js';
import { PRAYER_IDS, PrayerId } from '../models/SalatLog.js';
import KazaUnit from '../models/KazaUnit.js';
import { logKazaReset } from './statsReset.service.js';
import {
  getExcusedDaySet,
  getExcusedIntervals,
  getExcusedPrayersByDay,
  getPartialExcusedMap,
} from './cycle.service.js';
import { heldDates, leftOpenMap, leftOpenPrayers } from './prayerDateSwitch.service.js';
import {
  type AutoContext,
  releaseExcusedMarks,
  remarkDay,
  settleAutoMarks,
} from './salatAuto.service.js';
import { latestPossibleToday } from '../validation/clientDay.js';
import { runInTransactionRetryingDuplicates } from '../utils/transaction.js';

export interface SalatDebtSummary {
  owed: Record<PrayerId, number>;
  totalOwed: number;
  /** Civil date the current counting period started (see ISalatDebt.since). */
  since: string | null;
  /** "Count kaza debt" (WEB-04): false = unlogged prayers are not counted automatically. */
  counting: boolean;
}

function todayDateString(): string {
  return new Date().toISOString().substring(0, 10);
}

const EMPTY_OWED = (): Record<PrayerId, number> =>
  Object.fromEntries(PRAYER_IDS.map((id) => [id, 0])) as Record<PrayerId, number>;

/**
 * Reads each field explicitly rather than spreading `doc.owed` — it is a
 * Mongoose subdocument, and its schema-defined fields live on prototype
 * getters, not as own enumerable properties. A spread instead copies the
 * subdocument's own internal bookkeeping props ($__, _doc, $isNew, ...).
 */
function toSummary(doc: ISalatDebt | null): SalatDebtSummary {
  const owed = EMPTY_OWED();
  if (doc?.owed) {
    for (const id of PRAYER_IDS) {
      const v = doc.owed[id];
      if (typeof v === 'number') owed[id] = v;
    }
  }
  const totalOwed = PRAYER_IDS.reduce((sum, id) => sum + owed[id], 0);
  return { owed, totalOwed, since: doc?.since ?? null, counting: doc?.counting !== false };
}

export interface FirstDay {
  date: string;
  /** Prayers that had begun before the person started: open, but never counted as missed. */
  notCounted: PrayerId[];
}

/** While what had begun is not known (no place that day), nothing of the day is counted. */
function toFirstDay(doc: Pick<ISalatDebt, 'firstDay'> | null): FirstDay | null {
  const f = doc?.firstDay;
  if (!f) return null;
  return { date: f.date, notCounted: PRAYER_IDS.slice(0, f.begun ?? PRAYER_IDS.length) };
}

/** A new person's first day; null for everyone whose record started without one. */
export async function getFirstDay(userId: string): Promise<FirstDay | null> {
  return toFirstDay(await SalatDebt.findOne({ userId }).select('firstDay').lean<ISalatDebt>());
}

/** Read-only fetch — never creates a row for a user who has no debt yet. */
export async function getDebtReadOnly(userId: string): Promise<SalatDebtSummary> {
  const doc = await SalatDebt.findOne({ userId });
  return toSummary(doc);
}

async function logEvent(
  userId: string,
  prayer: PrayerId,
  delta: number,
  date?: string
): Promise<void> {
  if (delta === 0) return;
  await SalatDebtEvent.create({ userId, prayer, delta, date: date ?? todayDateString() });
}

/**
 * Atomically add `delta` to one prayer's owed count, clamped at 0. A
 * read-then-$set here lost increments when calls overlapped (e.g. several
 * concurrent restoreUncoveredDays runs each counting a different day), so
 * increases are a plain $inc, and decreases are an $inc guarded by "enough is
 * owed", falling back to a compare-and-set to 0 when less is owed.
 */
async function applyOwedDelta(
  userId: string,
  prayer: PrayerId,
  delta: number
): Promise<{ doc: ISalatDebt | null; actualDelta: number }> {
  const path = `owed.${prayer}`;
  if (delta > 0) {
    const doc = await SalatDebt.findOneAndUpdate(
      { userId },
      { $inc: { [path]: delta } },
      { upsert: true, returnDocument: 'after' }
    );
    return { doc, actualDelta: delta };
  }
  const need = -delta;
  for (let attempt = 0; attempt < 5; attempt++) {
    const full = await SalatDebt.findOneAndUpdate(
      { userId, [path]: { $gte: need } },
      { $inc: { [path]: delta } },
      { returnDocument: 'after' }
    );
    if (full) return { doc: full, actualDelta: delta };
    const current = await SalatDebt.findOne({ userId });
    const currentVal = current?.owed?.[prayer] ?? 0;
    if (currentVal <= 0) return { doc: current, actualDelta: 0 };
    const partial = await SalatDebt.findOneAndUpdate(
      { userId, [path]: currentVal },
      { $set: { [path]: 0 } },
      { returnDocument: 'after' }
    );
    if (partial) return { doc: partial, actualDelta: -currentVal };
    // The value moved under us; try again with the fresh count.
  }
  return { doc: await SalatDebt.findOne({ userId }), actualDelta: 0 };
}

/**
 * Whether the running count covers this day's prayer. It starts on `since` (the person's first
 * day, or their last reset), so an earlier prayer was never in it, or was zeroed with the rest;
 * so was one that already read "missed" on the day of the reset itself. A change to such a
 * prayer must not touch the count in either direction: lowering it would hide a prayer that is
 * still owed, raising it would add one from before the count began. What a person owes from
 * before is typed in by hand. A record with no `since` covers every day.
 */
async function isInCount(userId: string, prayer: PrayerId, date: string): Promise<boolean> {
  // lean: a hydrated document would fill a missing `since` with the schema's default, today.
  const debt = await SalatDebt.findOne({ userId }).select('since').lean<ISalatDebt>();
  if (!debt) {
    // A mark by hand before any salat screen was read: no start is known yet, so it counts, and
    // the record starts no later than its day. With the default (the server's date) undoing
    // the mark would find it outside the count. The sweep's cursor keeps its default, so
    // nothing else of the days before is counted.
    const utcToday = todayDateString();
    await SalatDebt.updateOne(
      { userId },
      { $setOnInsert: { userId, since: date < utcToday ? date : utcToday } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    return true;
  }
  if (date < (debt.since ?? '')) return false;
  return !(await KazaUnit.exists({
    userId,
    prayer: { $eq: prayer },
    missedDate: { $eq: String(date) },
    clearedByReset: true,
  }));
}

/**
 * Whether a prayer is owed once its mark is taken back: the count holds it (the mark was the
 * person's own Miss), or held it until the mark itself took it out. Then it goes back to what
 * it was before, "not logged, counted as owed" (still true when the same un-mark is sent
 * twice). Not for a day that is still open or was never counted (the sweep has not passed it,
 * or left the prayer alone), a day outside the count, an excused prayer, one that was never
 * owed, or one paid back by hand, whose mark had lowered nothing.
 */
export async function isOwedUnmarked(
  userId: string,
  prayer: PrayerId,
  date: string
): Promise<boolean> {
  const debt = await SalatDebt.findOne({ userId })
    .select('since lastAccrualDate')
    .lean<ISalatDebt>();
  if (!debt || date < (debt.since ?? '') || date > (debt.lastAccrualDate ?? '')) return false;
  const unit = await KazaUnit.findOne({
    userId,
    prayer: { $eq: prayer },
    missedDate: { $eq: String(date) },
    clearedByReset: { $ne: true },
  }).lean();
  if (!unit || unit.uncounted) return false;
  if (unit.status === 'paid' && !(unit.paidByMark ?? (await wasPaidByMark(unit)))) return false;
  // Marked Miss while the day was open, and the sweep then passed over it.
  const first = await getFirstDay(userId);
  if (first?.date === date && first.notCounted.includes(prayer)) return false;
  if ((await heldDates(userId)).has(date)) return false;
  return !(await getExcusedPrayersByDay(userId, date, date)).get(date)?.has(prayer);
}

/** For a unit paid before `paidByMark` existed: a mark's event has the prayer's own date and
 * was written together with the payment. */
async function wasPaidByMark(unit: {
  userId: string;
  prayer: PrayerId;
  missedDate: string;
  paidAt?: Date;
}): Promise<boolean> {
  if (!unit.paidAt) return false;
  const at = unit.paidAt.getTime();
  return !!(await SalatDebtEvent.exists({
    userId: unit.userId,
    prayer: unit.prayer,
    date: unit.missedDate,
    delta: -1,
    createdAt: { $gte: new Date(at - 5000), $lte: new Date(at + 5000) },
  }));
}

/**
 * Add `delta` to one prayer's owed count, clamped at 0 so payback taps can
 * never go negative. Used both for the manual "+/-" controls and for the
 * automatic missed <-> non-missed transition hook in salat.service.ts.
 * `date` is the civil date the change belongs to (the prayer's own date for
 * the automatic hook, "today" for a manual tap) — recorded on the event log
 * so the debt history chart buckets it correctly, not by server clock.
 */
export async function adjustDebt(
  userId: string,
  prayer: PrayerId,
  delta: number,
  date?: string,
  /** Pay back this exact missed day's unit (a "made it up" tap on a listed
   * unit). The event still goes on `date` (today), since that is when the
   * prayer was actually made up. */
  missedDate?: string,
  /** `date` is the prayer's own date (its mark changed), not the day of a tap. */
  ownDate = false
): Promise<SalatDebtSummary> {
  if (delta === 0) return getDebtReadOnly(userId);
  // The prayer this change is about, when it is about one: its mark, or a "made it up" tap.
  const prayerDate = ownDate ? date : delta < 0 ? missedDate : undefined;
  if (prayerDate && !(await isInCount(userId, prayer, prayerDate))) {
    // Only its own unit follows, when there is one. No count, no history event.
    await KazaUnit.updateOne(
      { userId, prayer: { $eq: prayer }, missedDate: { $eq: String(prayerDate) } },
      delta > 0 ? OWED_AGAIN : { $set: { status: 'paid', paidAt: new Date() } }
    );
    return getDebtReadOnly(userId);
  }
  // One prayer of a known day, paid back once: by its mark, or by a number lowered by hand
  // before that. The second of the two changes nothing (it hid another prayer still owed).
  const ownUnit =
    delta === -1 && prayerDate ? await payUnit(userId, prayer, prayerDate, ownDate) : null;
  if (ownUnit === 'already-paid') return getDebtReadOnly(userId);

  const { doc, actualDelta } = await applyOwedDelta(userId, prayer, delta);
  await logEvent(userId, prayer, actualDelta, date);

  // Itemize only a specific day's log moving into/out of 'missed'. A manual adjustment
  // has no prayer date of its own, so it is left out of the itemized ledger rather than
  // guessing (audit M19: it took the unit of a real miss on the same day) — see
  // KazaUnit's own doc comment. Missed again after it was paid: owed again.
  if (actualDelta === 1 && ownDate && date) {
    await KazaUnit.updateOne(
      { userId, prayer: { $eq: prayer }, missedDate: { $eq: String(date) } },
      COUNTED,
      { upsert: true }
    );
  } else if (!ownDate && ownUnit !== 'paid') {
    await followByHand(userId, prayer, actualDelta);
  }

  return toSummary(doc);
}

/**
 * The person's own Miss: one more owed. Its unit remembers when the daily count had left the
 * prayer alone, so that taking the Miss back takes off what it added and leaves the prayer open.
 * An open prayer (`wasOpen`) on a day the sweep has passed is one it left alone, whatever the
 * reason was: the sweep marks every prayer it counts.
 */
export async function addOwnMiss(
  userId: string,
  prayer: PrayerId,
  date: string,
  wasOpen: boolean
): Promise<void> {
  const own = { userId, prayer: { $eq: prayer }, missedDate: { $eq: String(date) } };
  const before = await KazaUnit.findOne(own).select('uncounted').lean();
  await adjustDebt(userId, prayer, 1, date, undefined, true);
  let uncounted = before?.uncounted === true;
  if (!before) {
    const debt = await SalatDebt.findOne({ userId })
      .select('lastAccrualDate counting')
      .lean<ISalatDebt>();
    const passed = date <= (debt?.lastAccrualDate ?? '');
    uncounted =
      (passed ? wasOpen : debt?.counting === false) ||
      (await leftOpenPrayers(userId)).get(date)?.has(prayer) === true;
  }
  if (uncounted) await KazaUnit.updateOne(own, { $set: { uncounted: true } });
}

const OWED_AGAIN = {
  $set: { status: 'owed' as const },
  $unset: { paidAt: '' as const, paidByMark: '' as const },
};
/** Owed, and in the running count from now on (addOwnMiss puts `uncounted` back). */
const COUNTED = {
  $set: OWED_AGAIN.$set,
  $unset: { ...OWED_AGAIN.$unset, clearedByReset: '' as const, uncounted: '' as const },
};

export interface OwedKazaUnit {
  prayer: PrayerId;
  missedDate: string;
}

/**
 * The itemized, still-owed missed prayers (newest first), for views that pay
 * them back one specific day at a time (e.g. the Musafir travel-kaza list).
 * Only units inside the current counting period, and never more per prayer
 * than the running counter says is owed: a counter lowered by hand (the
 * "set exact count" field) leaves older units behind, and payback is FIFO,
 * so the newest `owed[prayer]` units are the ones still genuinely due.
 */
export async function listOwedKazaUnits(userId: string, limit = 300): Promise<OwedKazaUnit[]> {
  const [summary, units] = await Promise.all([
    getDebtReadOnly(userId),
    KazaUnit.find({ userId, status: 'owed', clearedByReset: { $ne: true } })
      .sort({ missedDate: -1 })
      .limit(2000)
      .select('prayer missedDate')
      .lean(),
  ]);
  const since = summary.since ?? '';
  const taken: Record<string, number> = {};
  const out: OwedKazaUnit[] = [];
  for (const u of units) {
    if (u.missedDate < since) continue;
    const pid = u.prayer;
    const used = taken[pid] ?? 0;
    if (used >= (summary.owed[pid] ?? 0)) continue;
    taken[pid] = used + 1;
    out.push({ prayer: pid, missedDate: u.missedDate });
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Pays the unit of one exact day. 'already-paid': it was paid before, so the count must not
 * go down for it again. 'none': the day has no unit (a miss from before units existed).
 */
async function payUnit(
  userId: string,
  prayer: PrayerId,
  date: string,
  paidByMark: boolean
): Promise<'paid' | 'already-paid' | 'none'> {
  const own = { userId, prayer: { $eq: prayer }, missedDate: { $eq: String(date) } };
  const paid = await KazaUnit.updateOne(
    { ...own, status: 'owed' },
    { $set: { status: 'paid', paidAt: new Date(), paidByMark } }
  );
  if (paid.modifiedCount === 1) return 'paid';
  return (await KazaUnit.exists(own)) ? 'already-paid' : 'none';
}

/**
 * A count changed by hand (a tap or a typed number) names no day, so the units follow it:
 * lowered by n, the n oldest are paid (first in, first out), and marking one of those days
 * Kaza later does not lower the count again. Raised by n, the newest n paid that way are owed
 * again, so a number typed wrong and put right leaves every day as it was. A unit whose day
 * was marked prayed stays paid. Only units in the running count: never one from before a reset.
 */
async function followByHand(userId: string, prayer: PrayerId, delta: number): Promise<void> {
  if (delta === 0) return;
  const debt = await SalatDebt.findOne({ userId }).select('since').lean<ISalatDebt>();
  const inCount = {
    userId,
    prayer: { $eq: prayer },
    missedDate: { $gte: debt?.since ?? '' },
    clearedByReset: { $ne: true },
  };
  if (delta < 0) {
    const oldest = await KazaUnit.find({ ...inCount, status: 'owed' })
      .sort({ missedDate: 1 })
      .limit(-delta)
      .select('_id')
      .lean();
    await KazaUnit.updateMany(
      { _id: { $in: oldest.map((u) => u._id) }, status: 'owed' },
      { $set: { status: 'paid', paidAt: new Date(), paidByMark: false } }
    );
    return;
  }
  const paid = await KazaUnit.find({ ...inCount, status: 'paid' })
    .sort({ missedDate: -1 })
    .select('missedDate')
    .lean();
  if (paid.length === 0) return;
  const stillMissed = new Set(
    await SalatLog.distinct('date', {
      userId,
      date: { $in: paid.map((u) => u.missedDate) },
      [`prayers.${prayer}.status`]: 'missed',
    })
  );
  const again = paid.filter((u) => stillMissed.has(u.missedDate)).slice(0, delta);
  await KazaUnit.updateMany({ _id: { $in: again.map((u) => u._id) } }, OWED_AGAIN);
}

/** Absolute set — used for the one-time "how many do you estimate you owe" setup. */
export async function setDebt(
  userId: string,
  prayer: PrayerId,
  count: number,
  date?: string
): Promise<SalatDebtSummary> {
  const before = await getDebtReadOnly(userId);
  const actualDelta = count - before.owed[prayer];
  const doc = await SalatDebt.findOneAndUpdate(
    { userId },
    { $set: { [`owed.${prayer}`]: count } },
    { upsert: true, returnDocument: 'after' }
  );
  await logEvent(userId, prayer, actualDelta, date);
  await followByHand(userId, prayer, actualDelta);
  return toSummary(doc);
}

export async function deleteDebt(userId: string): Promise<void> {
  await SalatDebt.deleteOne({ userId });
  await SalatDebtEvent.deleteMany({ userId });
  await KazaUnit.deleteMany({ userId });
}

/**
 * Reset the running kaza debt to zero and start a fresh counting period from
 * `date` (default today). For a user who fell behind for a long stretch, a
 * bare "142 prayers owed" is demotivating and rarely actionable — this gives
 * them a clean slate. It is not a data loss: the underlying SalatLog rows
 * (and the debt event history) are untouched, so anyone who wants the old
 * number back can re-add it with the same +/- / set-count controls used for
 * "debt from before I started tracking".
 */
export async function resetDebt(userId: string, date?: string): Promise<SalatDebtSummary> {
  const d = date ?? todayDateString();
  const before = await getDebtReadOnly(userId);
  const events = PRAYER_IDS.filter((id) => before.owed[id] !== 0).map((id) => ({
    userId,
    prayer: id,
    delta: -before.owed[id],
    date: d,
    kind: 'reset' as const,
  }));
  if (events.length) await SalatDebtEvent.insertMany(events);
  await SalatDebt.findOneAndUpdate(
    { userId },
    { $set: { owed: EMPTY_OWED(), since: d, lastAccrualDate: shiftDateStr(d, -1) } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  await markClearedByReset(userId, d);
  // The reset tracker (Journey page) counts every Kaza debt reset.
  await logKazaReset(userId, d, before.totalOwed);
  return getDebtReadOnly(userId);
}

/**
 * The new count starts on the day of the reset, but a prayer that already reads "missed" on
 * that day was zeroed with the rest: its unit remembers that it is not in the count.
 */
async function markClearedByReset(userId: string, from: string): Promise<void> {
  const logs = await SalatLog.find({ userId, date: { $gte: String(from) } })
    .select('date prayers')
    .lean();
  const missed = logs.flatMap((l) =>
    PRAYER_IDS.filter((p) => l.prayers?.[p]?.status === 'missed').map((prayer) => ({
      userId,
      prayer,
      missedDate: l.date,
    }))
  );
  if (missed.length === 0) return;
  await KazaUnit.bulkWrite(
    missed.map((filter) => ({
      updateOne: { filter, update: { $set: { clearedByReset: true } }, upsert: true },
    }))
  );
}

/**
 * Automatic day-rollover sweep: any fard prayer still 'pending' once its
 * civil day is fully in the past is a missed prayer, whether or not the user
 * ever taps ❌ Miss — so this folds every such day, from the last processed
 * date up to (not including) today, straight into the debt counters. Safe to
 * call on every read of salat data; it's a no-op once caught up.
 *
 * A user's very first debt doc (or one predating this field) adopts "today"
 * as `since`/`lastAccrualDate` instead of scanning backwards — the feature
 * must never surprise an existing user with years of back-dated debt the
 * first time it ships.
 *
 * CONCURRENCY: this is called on every GET of salat data (log/history/
 * analytics/debt), and the frontend fires several of those in parallel on a
 * single page load. Without the atomic claim below, every one of those
 * parallel calls would read the SAME `lastAccrualDate`, independently
 * compute the SAME "days to sweep," and each apply its OWN $inc — silently
 * multiplying the debt by however many requests happened to race together
 * (reported directly: 2 real missed Maghrib showing as 4, 1 missed Isha
 * showing as 3). The findOneAndUpdate below is a compare-and-swap: it only
 * matches (and advances `lastAccrualDate`) for the FIRST caller to reach it;
 * every other concurrent caller's condition then fails to match, it gets
 * `null` back, and returns having touched nothing. Exactly one caller ever
 * proceeds to actually sweep a given window, no matter how many raced for it.
 */
/**
 * Rest days (Rayhanah) never create kaza: salat is excused and not made up.
 * Debt that an earlier version already added for such a day is released here,
 * and this also self-heals when a past cycle is added later.
 *
 * Idempotent and race-safe: each unit is claimed by deleting it first, and only
 * the caller that deleted it lowers the counter, so concurrent calls cannot
 * double-release. Only itemized, still-owed units on excused days are touched;
 * paid units and anonymous +/- adjustments are left exactly as they were.
 */
export async function releaseExcusedDebt(userId: string, today: string): Promise<number> {
  const intervals = await getExcusedIntervals(userId);
  if (intervals.length === 0) return 0;

  // Only units dated inside a rest interval can be released, so ask for those
  // (audit P1-14). It used to load every owed unit on every salat read for
  // anyone with a cycle logged. With very many intervals one lower bound is
  // used instead of a long $or.
  const dateFilter =
    intervals.length <= 100
      ? {
          $or: intervals.map((iv) => ({
            missedDate: { $gte: iv.start, $lte: iv.end ?? today },
          })),
        }
      : { missedDate: { $gte: intervals.reduce((m, iv) => (iv.start < m ? iv.start : m), today) } };
  const owedUnits = await KazaUnit.find({ userId, status: 'owed', ...dateFilter }).select(
    'prayer missedDate clearedByReset'
  );
  // A manual reset zeroes the counter but leaves older ledger entries behind, so a
  // unit dated before `since` is not in the counter any more: remove the unit,
  // but do not lower a counter that never contained it.
  const since = (await SalatDebt.findOne({ userId }).select('since'))?.since ?? '';
  let released = 0;
  // Per prayer: on the start and end day of an episode only some prayers are excused.
  const earliest = owedUnits.reduce((m, u) => (u.missedDate < m ? u.missedDate : m), today);
  const excusedBy = await getExcusedPrayersByDay(userId, earliest, today);
  for (const u of owedUnits) {
    if (!excusedBy.get(u.missedDate)?.has(u.prayer)) continue;
    const claimed = await KazaUnit.findOneAndDelete({ _id: u._id, status: 'owed' });
    if (!claimed) continue; // another call released it first
    released++;
    if (u.missedDate >= since && !u.clearedByReset) {
      await SalatDebt.updateOne(
        { userId, [`owed.${u.prayer}`]: { $gt: 0 } },
        { $inc: { [`owed.${u.prayer}`]: -1 } }
      );
      // Remember the day so it can be counted again if the cycle is removed later.
      await SalatDebt.updateOne({ userId }, { $addToSet: { skippedRestDays: u.missedDate } });
    }
    // Drop the matching +1 history entry so the debt chart stays truthful.
    await SalatDebtEvent.deleteOne({ userId, prayer: u.prayer, date: u.missedDate, delta: 1 });
    // The day's own log should not read "missed" either.
    await SalatLog.updateOne(
      { userId, date: u.missedDate, [`prayers.${u.prayer}.status`]: 'missed' },
      {
        $set: { [`prayers.${u.prayer}.status`]: 'pending' },
        $unset: { [`prayers.${u.prayer}.auto`]: '' },
      }
    );
  }
  return released;
}

/**
 * The other direction of releaseExcusedDebt: a cycle that is deleted or made
 * shorter turns some remembered rest days back into ordinary days. Those days
 * were never counted, so count them now, exactly once.
 *
 * - One-time catch-up: for debt documents that pre-date `skippedRestDays`, fill
 *   it from the days that are rest days right now (they were skipped or released).
 * - Each day is claimed with an atomic $pull, so concurrent calls cannot count
 *   it twice; only the winner counts it.
 * - Only prayers still 'pending' are counted; anything the user logged is kept.
 * - Only the already-swept region (<= lastAccrualDate) is touched; the normal
 *   sweep handles later days itself.
 */
export async function restoreUncoveredDays(userId: string, today: string): Promise<number> {
  const doc = await SalatDebt.findOne({ userId }).select(
    'since lastAccrualDate skippedRestDays restDaysSeeded counting'
  );
  if (!doc || !doc.lastAccrualDate) return 0;
  // Off: nothing is counted automatically. The days stay remembered: only a sweep while it
  // was on remembers a day, so such a day is counted once it is on again.
  if (doc.counting === false) return 0;
  if (doc.restDaysSeeded && doc.skippedRestDays.length === 0) return 0;

  const since = doc.since ?? '';
  const sweptThrough = doc.lastAccrualDate;

  if (!doc.restDaysSeeded) {
    const excusedNow = await getExcusedDaySet(userId, since || sweptThrough, sweptThrough);
    await SalatDebt.updateOne(
      { userId, restDaysSeeded: { $ne: true } },
      { $set: { restDaysSeeded: true }, $addToSet: { skippedRestDays: { $each: [...excusedNow] } } }
    );
  }

  const fresh = await SalatDebt.findOne({ userId }).select('skippedRestDays');
  const remembered = (fresh?.skippedRestDays ?? []).filter((d) => d <= sweptThrough && d < today);
  if (remembered.length === 0) return 0;

  const sorted = [...remembered].sort();
  const stillExcused = await getExcusedDaySet(userId, sorted[0]!, sorted[sorted.length - 1]!);
  const held = await heldDates(userId);
  let restored = 0;
  for (const day of sorted) {
    if (stillExcused.has(day) || held.has(day)) continue;
    // One transaction per day: the claim, the log and the debt land together,
    // so a failure leaves the day remembered for the next call instead of lost.
    const counted = await runInTransactionRetryingDuplicates(async () => {
      const claimed = await SalatDebt.updateOne(
        { userId, skippedRestDays: day, counting: { $ne: false } },
        { $pull: { skippedRestDays: day } }
      );
      if (claimed.modifiedCount !== 1) return false; // another call restored it, or it is off
      if (day < since) return false; // before a reset: not part of the counter
      await countMissedDay(userId, day);
      return true;
    });
    if (counted) restored++;
  }
  // Days before a reset can never matter again.
  if (since) {
    await SalatDebt.updateOne({ userId }, { $pull: { skippedRestDays: { $lt: since } } });
  }
  return restored;
}

/** Count one ordinary past day: every prayer still 'pending' becomes owed. */
async function countMissedDay(userId: string, day: string): Promise<void> {
  let log = await SalatLog.findOne({ userId, date: day });
  // The prayers a Rayhanah episode excuses on its start or end day are not owed.
  const excused = (await getPartialExcusedMap(userId, day, day)).get(day);
  const first = await getFirstDay(userId);
  const notCounted = first?.date === day ? first.notCounted : [];
  const pending = PRAYER_IDS.filter(
    (pid) =>
      !excused?.has(pid) &&
      !notCounted.includes(pid) &&
      (log?.prayers[pid]?.status ?? 'pending') === 'pending'
  );
  if (pending.length === 0) return;
  if (await remarkDay(userId, day, pending)) return; // auto-mark covered that day
  if (!log) log = new SalatLog({ userId, date: day });
  for (const pid of pending) {
    log.prayers[pid].status = 'missed';
    log.prayers[pid].auto = true;
  }
  await log.save();
  for (const pid of pending) await adjustDebt(userId, pid, 1, day, undefined, true);
}

export async function ensureCaughtUp(
  userId: string,
  today?: string,
  /** The day a new record starts on, when `today` is an earlier day still open (see sweepDay
   * in the controller): a person owes nothing from before they started. */
  startDay?: string,
  /** How many of `startDay`'s five have begun; null: not known. Undefined: an app that does
   * not say, whose first day is counted whole. */
  begun?: number | null,
  /** What the app says for "Auto-mark prayers" (salatAuto.service). */
  auto?: AutoContext
): Promise<void> {
  // Never sweep past the latest day that can be "today" anywhere on earth: a
  // cursor claimed in the future would skip every real day until then (audit
  // 2026-11-16 P0-3). Routes already refuse such a day; this guards any caller.
  const latest = latestPossibleToday();
  const asked = today ?? todayDateString();
  const t = asked > latest ? latest : asked;
  const start = startDay && startDay > t && startDay <= latest ? startDay : t;
  await releaseExcusedMarks(userId, start);
  await releaseExcusedDebt(userId, t);
  await restoreUncoveredDays(userId, t);
  // Before the sweep: what auto-mark covers is done, and what waits for its check-in is open.
  const sweepTo = await settleAutoMarks(userId, start, t, auto);
  // A new record starts on the PERSON's own day, not the server's UTC date (audit
  // P1-16): west of UTC the UTC date is already tomorrow in the evening, so the
  // schema's UTC defaults marked their first day as already swept and it was never
  // counted. `since` is their first day; the cursor is the day before it.
  const doc = await SalatDebt.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        since: start,
        lastAccrualDate: shiftDateStr(start, -1),
        ...(begun === undefined ? {} : { firstDay: { date: start, begun } }),
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).select('+leftOpen');
  // A place saved later on the first day: counted from that moment on.
  if (typeof begun === 'number' && doc.firstDay?.date === start && doc.firstDay.begun === null) {
    await SalatDebt.updateOne(
      { userId, 'firstDay.date': { $eq: String(start) }, 'firstDay.begun': null },
      { $set: { 'firstDay.begun': Number(begun) } }
    );
  }

  if (!doc.lastAccrualDate) {
    // Same compare-and-swap idea for the one-time "adopt today" legacy path —
    // only the winner sets it; a racing loser's condition just won't match.
    await SalatDebt.updateOne(
      { userId, lastAccrualDate: { $exists: false } },
      { $set: { since: doc.since ?? start, lastAccrualDate: shiftDateStr(start, -1) } }
    );
    return;
  }

  // "Count kaza debt" is off: nothing is counted and the cursor stays where it is. Turning it
  // on again moves the cursor to the day before (setCounting), never back-dated.
  if (doc.counting === false) {
    await forgetLeftOpen(doc, sweepTo);
    return;
  }

  // The sweep works in chunks, each one a transaction that moves the cursor
  // only together with the work it stands for (audit P1-2). The cursor used to
  // be claimed BEFORE the work, so a timeout or error afterwards lost that whole
  // window for good, or left logs saying "missed" with no debt behind them.
  // Now a failure rolls the chunk back and the next request resumes at the same
  // day; a timeout between chunks keeps every finished chunk.
  const target = shiftDateStr(sweepTo, -1); // the last day to count
  let from = doc.lastAccrualDate;
  const held = from < target ? await heldDates(userId) : new Set<string>();
  while (from < target) {
    const chunkEnd = minDate(shiftDateStr(from, SWEEP_CHUNK_DAYS), target);
    const advanced = await sweepChunk(userId, from, chunkEnd, held);
    if (!advanced) return; // another request moved the cursor and does the rest
    from = chunkEnd;
  }
  await forgetLeftOpen(doc, sweepTo);
}

/** Dates before `day` are settled: which of their prayers were left open is not needed. */
async function forgetLeftOpen(doc: ISalatDebt, day: string): Promise<void> {
  if (!doc.leftOpen?.length) return;
  await SalatDebt.updateOne(
    { userId: doc.userId },
    { $pull: { leftOpen: { date: { $lt: day } } } }
  );
}

/**
 * `ensureCaughtUp` for the screens that only want fresh numbers: a failed sweep
 * is logged and the request carries on with what is stored. The cursor did not
 * move, so the next request retries; nothing is lost, and a salat page that
 * could be shown is not turned into an error (audit P1-2).
 */
export async function ensureCaughtUpOrLog(
  userId: string,
  today?: string,
  startDay?: string,
  begun?: number | null,
  auto?: AutoContext
): Promise<void> {
  try {
    await ensureCaughtUp(userId, today, startDay, begun, auto);
  } catch (err) {
    console.error('salat sweep failed (will retry on the next request):', (err as Error).message);
  }
}

/**
 * "Count kaza debt" on or off (WEB-04). `today` is the sweep's day (the earliest open prayer
 * date the app sends, see sweepDay in the controller).
 *
 * - Off: the days already over are counted first, as they were while it was on, then nothing
 *   more is counted automatically. The debt already counted stays (reset stays available).
 * - On again: counting starts on `today`; the cursor moves to the day before it, so the days
 *   while it was off are never counted back-dated. `$max` never moves the cursor backwards,
 *   and a sweep racing the switch fails its compare-and-swap on the cursor or on `counting`.
 */
export async function setCounting(
  userId: string,
  on: boolean,
  today?: string
): Promise<SalatDebtSummary> {
  const latest = latestPossibleToday();
  const asked = today ?? todayDateString();
  const t = asked > latest ? latest : asked;
  // Creates the record when there is none, and counts what is over while the old value holds.
  await ensureCaughtUp(userId, t);
  if (on) {
    await SalatDebt.updateOne(
      { userId, counting: false },
      { $unset: { counting: '' }, $max: { lastAccrualDate: shiftDateStr(t, -1) } }
    );
  } else {
    await SalatDebt.updateOne({ userId }, { $set: { counting: false } });
  }
  return getDebtReadOnly(userId);
}

/** Most days one sweep transaction covers. */
export const SWEEP_CHUNK_DAYS = 31;

function minDate(a: string, b: string): string {
  return a < b ? a : b;
}

/**
 * Counts the days after `from` up to and including `to` (YYYY-MM-DD) and moves
 * the cursor from `from` to `to`, all in one transaction. Returns false when
 * the cursor was no longer `from` (another request got there first).
 *
 * The compare-and-set on the cursor is what keeps two concurrent sweeps from
 * counting a day twice: they conflict on the debt document, the later one
 * reruns, finds the cursor moved and counts nothing.
 */
async function sweepChunk(
  userId: string,
  from: string,
  to: string,
  /** Dates that are not counted: the switch to prayer dates (prayerDateSwitch.service). */
  held: Set<string>
): Promise<boolean> {
  return runInTransactionRetryingDuplicates(async () => {
    // Also refused once "Count kaza debt" is off: a sweep racing the switch counts nothing.
    const claimed = await SalatDebt.findOneAndUpdate(
      { userId, lastAccrualDate: from, counting: { $ne: false } },
      { $set: { lastAccrualDate: to } }
    ).select('+leftOpen');
    if (!claimed) return false;

    const cursor = shiftDateStr(from, 1);
    const end = shiftDateStr(to, 1); // exclusive

    const logs = await SalatLog.find({ userId, date: { $gte: cursor, $lt: end } });
    const logMap = new Map(logs.map((l) => [l.date, l]));
    const excusedDays = await getExcusedDaySet(userId, cursor, to);
    const partialExcused = await getPartialExcusedMap(userId, cursor, to);
    const first = toFirstDay(claimed);
    const leftOpen = leftOpenMap(claimed);
    const totals = EMPTY_OWED();
    const events: Array<{ userId: string; prayer: PrayerId; delta: number; date: string }> = [];
    const dirtyLogs: typeof logs = [];

    for (let day = cursor; day < end; day = shiftDateStr(day, 1)) {
      if (held.has(day)) continue;
      if (excusedDays.has(day)) continue; // rest day: nothing is owed, nothing is "missed"
      let log = logMap.get(day);
      let logChanged = false;
      const excusedHere = partialExcused.get(day);
      for (const pid of PRAYER_IDS) {
        if (excusedHere?.has(pid)) continue; // excused by an episode that starts or ends this day
        if (leftOpen.get(day)?.has(pid)) continue; // see SalatDebt.leftOpen
        if (first?.date === day && first.notCounted.includes(pid)) continue; // had begun before
        const status = log?.prayers[pid]?.status ?? 'pending';
        if (status === 'pending') {
          totals[pid]++;
          events.push({ userId, prayer: pid, delta: 1, date: day });
          // A day the user never opened has no SalatLog row at all — the debt
          // counter still needs incrementing, but without persisting 'missed'
          // here, later marking that day's prayer "done" starts from a fresh
          // 'pending' row (wasMissed=false), so updatePrayerStatus's
          // missed<->non-missed transition never fires and the debt never
          // decrements. Create the row now so that later edit sees 'missed'.
          if (!log) {
            log = new SalatLog({ userId, date: day });
            logMap.set(day, log);
          }
          log.prayers[pid].status = 'missed';
          // Shown as "not logged, counted as owed": the sweep's mark, not the person's.
          log.prayers[pid].auto = true;
          logChanged = true;
        }
      }
      if (log && logChanged) dirtyLogs.push(log);
    }

    const skippedNow = [...excusedDays].filter((d) => d >= (claimed.since ?? ''));
    if (skippedNow.length) {
      await SalatDebt.updateOne(
        { userId },
        { $addToSet: { skippedRestDays: { $each: skippedNow } } }
      );
    }

    for (const log of dirtyLogs) await log.save();
    if (events.length) {
      await SalatDebtEvent.insertMany(events);
      // Every event here has a genuine specific date (the day it swept into
      // 'missed') — the one caller where bulk itemization is exactly right.
      // A unit paid before and missed again is owed again (audit M19). Nothing needs
      // swallowing: a real failure fails the chunk and shows.
      await KazaUnit.bulkWrite(
        events.map((e) => ({
          updateOne: {
            filter: { userId: e.userId, prayer: e.prayer, missedDate: e.date },
            update: COUNTED,
            upsert: true,
          },
        })),
        { ordered: false }
      );
    }

    const inc = Object.fromEntries(
      PRAYER_IDS.filter((id) => totals[id] > 0).map((id) => [`owed.${id}`, totals[id]])
    );
    if (Object.keys(inc).length) {
      await SalatDebt.updateOne({ userId }, { $inc: inc });
    }
    return true;
  });
}

/** Prayers of kaza debt repaid between two dates (inclusive): repayment taps
 * and counts lowered by hand. The clean-slate reset is not a repayment. */
export async function getDebtRepaidTotal(
  userId: string,
  from: string,
  to: string
): Promise<number> {
  const [row] = await SalatDebtEvent.aggregate<{ repaid: number }>([
    {
      $match: { userId, date: { $gte: from, $lte: to }, delta: { $lt: 0 }, kind: { $ne: 'reset' } },
    },
    { $group: { _id: null, repaid: { $sum: { $multiply: ['$delta', -1] } } } },
  ]);
  return row?.repaid ?? 0;
}

/** Shift a YYYY-MM-DD date string by `delta` days (pure string math, no TZ). */
function shiftDateStr(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().substring(0, 10);
}

export interface SalatDebtHistoryWeek {
  weekStart: string;
  weekEnd: string;
  accumulated: number;
  paidBack: number;
}

/**
 * Weekly accumulation-vs-payback buckets for the debt chart — same 7-day,
 * last-12-weeks windowing as the mosque frequency trend, for visual
 * consistency between the two analytics charts.
 *
 * Below 14 days this switches to one bucket PER DAY instead: weekly buckets
 * on a short window produce a lopsided, confusing chart — e.g. an 8-day
 * window (the "current month so far" default for a new tracker, or just
 * early September) used to render as one real 7-day week plus one leftover
 * 1-day "week", with x-axis labels one day apart that read as a bug
 * (reported directly by a user looking at exactly this case).
 */
export async function getDebtHistory(
  userId: string,
  days: number,
  today?: string,
  /** Last day of a past window (a past month); never later than `today`. */
  until?: string
): Promise<SalatDebtHistoryWeek[]> {
  const now = today ?? todayDateString();
  const end = until && until < now ? until : now;
  const start = shiftDateStr(end, -(days - 1));
  // Summed by the database, one row per day, instead of loading every event in
  // the window (up to 3,650 days of them) just to add them up (audit P1-14).
  const perDay = new Map(
    (
      await SalatDebtEvent.aggregate<{ _id: string; accumulated: number; paidBack: number }>([
        { $match: { userId, date: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: '$date',
            accumulated: { $sum: { $cond: [{ $gt: ['$delta', 0] }, '$delta', 0] } },
            paidBack: {
              $sum: { $cond: [{ $lt: ['$delta', 0] }, { $multiply: ['$delta', -1] }, 0] },
            },
          },
        },
      ])
    ).map((r) => [r._id, r])
  );
  const events = [...perDay.entries()].map(([date, r]) => ({ date, ...r }));

  if (days < 14) {
    const buckets: SalatDebtHistoryWeek[] = [];
    for (let day = start; day <= end; day = shiftDateStr(day, 1)) {
      let accumulated = 0;
      let paidBack = 0;
      for (const ev of events) {
        if (ev.date !== day) continue;
        accumulated += ev.accumulated;
        paidBack += ev.paidBack;
      }
      buckets.push({ weekStart: day, weekEnd: day, accumulated, paidBack });
    }
    return buckets;
  }

  // Up to 12 buckets covering the whole window (7-day weeks up to 12 weeks,
  // wider buckets beyond that) — see the same logic in getSalatAnalytics.
  const bucketDays = Math.max(7, Math.ceil(days / 12));
  const totalWeeks = Math.ceil(days / bucketDays);
  const weeks: SalatDebtHistoryWeek[] = [];
  for (let w = totalWeeks - 1; w >= 0; w--) {
    const weekEnd = shiftDateStr(end, -(w * bucketDays));
    const weekStartRaw = shiftDateStr(weekEnd, -(bucketDays - 1));
    const weekStart = weekStartRaw < start ? start : weekStartRaw;
    let accumulated = 0;
    let paidBack = 0;
    for (const ev of events) {
      if (ev.date < weekStart || ev.date > weekEnd) continue;
      accumulated += ev.accumulated;
      paidBack += ev.paidBack;
    }
    weeks.push({ weekStart, weekEnd, accumulated, paidBack });
  }
  return weeks;
}

export interface KazaInsights {
  /** Longest-unpaid missed prayer still owed, or null if none are itemized. */
  oldestOwed: { prayer: PrayerId; missedDate: string } | null;
  /** Mean days between a prayer being missed and being marked paid back —
   * null when nothing itemized has been paid back yet to average. */
  avgPayoffDays: number | null;
  /** How many of the current total owed are itemized (have a real date) —
   * always <= SalatDebtSummary.totalOwed; the gap is debt added via the
   * anonymous +/- adjuster or the one-time estimate, which was never given
   * a specific date (see KazaUnit's doc comment for why). */
  itemizedOwedCount: number;
  itemizedPaidCount: number;
  /** Same two numbers, broken out per prayer — "which prayer's kaza lingers
   * longest" is a different, more actionable question than the overall
   * average. A prayer with no itemized data at all is omitted. */
  perPrayer: Partial<
    Record<
      PrayerId,
      {
        owedCount: number;
        oldestOwedDate: string | null;
        avgPayoffDays: number | null;
        paidCount: number;
      }
    >
  >;
}

/**
 * Derived from the itemized KazaUnit ledger — genuinely new analysis that
 * an anonymous running counter can't answer, e.g. "what's the oldest thing
 * you still owe" and "how long does it usually take you to catch up."
 */
/** Most itemized units of one kind that the insights read. */
const MAX_INSIGHT_UNITS = 20_000;

export async function getKazaInsights(userId: string): Promise<KazaInsights> {
  // Only the fields used, as plain objects, and at most MAX_INSIGHT_UNITS of
  // each kind (the backup import allows 20,000 units): the whole ledger used to
  // be loaded as full documents on every call (audit P1-14).
  // Owed: only units in the running count, so never one from before a reset.
  const debt = await SalatDebt.findOne({ userId }).select('since').lean<ISalatDebt>();
  const owedNow = {
    userId,
    status: 'owed' as const,
    missedDate: { $gte: debt?.since ?? '' },
    clearedByReset: { $ne: true },
  };
  const [oldestOwed, paidUnits, owedUnits] = await Promise.all([
    KazaUnit.findOne(owedNow).sort({ missedDate: 1 }).lean(),
    KazaUnit.find({ userId, status: 'paid', paidAt: { $exists: true } })
      .select('prayer missedDate paidAt')
      .limit(MAX_INSIGHT_UNITS)
      .lean(),
    KazaUnit.find(owedNow)
      .select('prayer missedDate')
      .sort({ missedDate: 1 })
      .limit(MAX_INSIGHT_UNITS)
      .lean(),
  ]);

  const avgOf = (units: typeof paidUnits): number | null => {
    if (units.length === 0) return null;
    const totalDays = units.reduce((sum, u) => {
      const missed = Date.parse(`${u.missedDate}T00:00:00Z`);
      const paid = (u.paidAt as Date).getTime();
      return sum + Math.max(0, (paid - missed) / 86_400_000);
    }, 0);
    return Math.round((totalDays / units.length) * 10) / 10;
  };

  const perPrayer: KazaInsights['perPrayer'] = {};
  for (const pid of PRAYER_IDS) {
    const owed = owedUnits.filter((u) => u.prayer === pid);
    const paid = paidUnits.filter((u) => u.prayer === pid);
    if (owed.length === 0 && paid.length === 0) continue;
    perPrayer[pid] = {
      owedCount: owed.length,
      oldestOwedDate: owed[0]?.missedDate ?? null,
      avgPayoffDays: avgOf(paid),
      paidCount: paid.length,
    };
  }

  return {
    oldestOwed: oldestOwed
      ? { prayer: oldestOwed.prayer, missedDate: oldestOwed.missedDate }
      : null,
    avgPayoffDays: avgOf(paidUnits),
    itemizedOwedCount: owedUnits.length,
    itemizedPaidCount: paidUnits.length,
    perPrayer,
  };
}
