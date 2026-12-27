import SalatAutoMark, { type ISalatAutoMark } from '../models/SalatAutoMark.js';
import SalatDebt from '../models/SalatDebt.js';
import SalatLog, {
  PRAYER_IDS,
  type IPrayerEntry,
  type ISalatLog,
  type PrayerId,
  type PrayerLocation,
} from '../models/SalatLog.js';
import User from '../models/User.js';
import { MAX_ZIKR_TYPES } from '../utils/limits.js';
import { counterDayOf, creditCounts, type DhikrCredit } from '../utils/postSalatDhikr.js';
import { runInTransactionRetryingDuplicates } from '../utils/transaction.js';
import { getExcusedIntervals, getExcusedPrayersByDay } from './cycle.service.js';
import { heldDates, leftOpenPrayers } from './prayerDateSwitch.service.js';
import { batchIncrementZikr } from './zikr.service.js';

/**
 * "Auto-mark prayers" (owner, 2026-12-14). The rules:
 * - A prayer is marked Done once its time is over, on its own prayer date. Isha's ends at
 *   Fajr, with the date itself, so the marks of a finished date need no place.
 * - It starts with the next prayer and is never back-dated.
 * - Only an open prayer is marked, once: the person's own mark, or an undone one, stands.
 * - A prayer excused by Rayhanah is never marked, and a mark is taken back when a period
 *   logged later covers it.
 * - From the check-in date on, prayers wait: neither marked nor missed, until the answer.
 */

/** What the app knows about the running date; the server has no place. */
export interface AutoContext {
  /** Today's prayers whose time is over. */
  closed?: PrayerId[];
  /** On a journey: no Jumu'ah is claimed. */
  travel?: boolean;
}

export interface AutoMarkSummary {
  on: boolean;
  place: PrayerLocation | null;
  tasbeeh: boolean;
  ayatulKursi: boolean;
  every: number;
  /** The date of the next check-in. */
  due: string | null;
  checkInDue: boolean;
  /** Changes whenever something was marked or taken back. */
  rev: number;
  /** Prayers of the running date that will not be marked (again). */
  handled: { date: string; ids: PrayerId[] } | null;
}

type AutoDoc = Pick<
  ISalatAutoMark,
  | 'userId'
  | 'on'
  | 'since'
  | 'place'
  | 'tasbeeh'
  | 'ayatulKursi'
  | 'every'
  | 'checkFrom'
  | 'due'
  | 'through'
  | 'partial'
  | 'held'
  | 'updatedAt'
>;

export const shiftDay = (day: string, by: number): string =>
  new Date(Date.parse(`${day}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

export function daysBetween(from: string, toExclusive: string): string[] {
  const out: string[] = [];
  for (let d = from; d < toExclusive; d = shiftDay(d, 1)) out.push(d);
  return out;
}

const minDay = (a: string, b: string): string => (a < b ? a : b);
const isFriday = (day: string): boolean => new Date(`${day}T12:00:00Z`).getUTCDay() === 5;

export const findAuto = (userId: string): Promise<AutoDoc | null> =>
  SalatAutoMark.findOne({ userId }).lean<AutoDoc>().exec();

/** The earliest date still open: while a check-in waits, its prayers are open too. */
const openWith = (doc: AutoDoc | null, openDay: string): string =>
  doc?.on ? minDay(openDay, doc.due) : openDay;

export async function openDayFor(userId: string, openDay: string): Promise<string> {
  return openWith(await findAuto(userId), openDay);
}

const OFF: AutoMarkSummary = {
  on: false,
  place: null,
  tasbeeh: false,
  ayatulKursi: false,
  every: 3,
  due: null,
  checkInDue: false,
  rev: 0,
  handled: null,
};

export function toAutoSummary(doc: AutoDoc | null, openDay: string): AutoMarkSummary {
  if (!doc) return OFF;
  return {
    on: doc.on,
    place: doc.place ?? null,
    tasbeeh: doc.tasbeeh,
    ayatulKursi: doc.ayatulKursi,
    every: doc.every,
    due: doc.on ? doc.due : null,
    checkInDue: doc.on && openDay >= doc.due,
    rev: new Date(doc.updatedAt).getTime(),
    handled: doc.on && doc.partial ? doc.partial : null,
  };
}

/** One prayer's live entry of a log document; changes to it are saved with the log. */
const entryOf = (log: ISalatLog | null | undefined, p: PrayerId): IPrayerEntry | undefined =>
  log?.get(`prayers.${p}`) as IPrayerEntry | undefined;

// ─── marking ────────────────────────────────────────────────────────────────

/** Adds (or takes back) counts. `ts` is noon of the counter day at offset 0: a bucket is
 * matched by its date, whatever offset it was saved under. */
async function moveCounts(
  userId: string,
  credits: DhikrCredit[],
  sign: 1 | -1,
  allowed: (zikr: string) => boolean = () => true
): Promise<void> {
  const sums = new Map<string, { zikrType: string; day: string; n: number }>();
  for (const c of credits) {
    for (const [zikrType, n] of creditCounts(c)) {
      if (!allowed(zikrType)) continue;
      const key = `${c.day}|${zikrType}`;
      const sum = sums.get(key) ?? { zikrType, day: c.day, n: 0 };
      sum.n += n;
      sums.set(key, sum);
    }
  }
  if (sums.size === 0) return;
  await batchIncrementZikr(
    userId,
    [...sums.values()].map((s) => ({
      zikrType: s.zikrType,
      amount: s.n * sign,
      ts: Date.parse(`${s.day}T12:00:00Z`),
      // Not counted in real time, so it is no session.
      ...(sign === 1 ? { untimedAmount: s.n } : {}),
    })),
    0
  );
}

/**
 * Takes back the counts an automatic mark added, for the tags the entry no longer has. Called
 * inside the transaction that changes the entry. Counts the person added are not touched.
 */
export async function takeBackCredit(
  userId: string,
  entry: IPrayerEntry,
  keep: { tasbeeh: boolean; ayatulKursi: boolean }
): Promise<void> {
  const credit = entry.credit;
  if (!credit) return;
  const back: DhikrCredit = { day: credit.day };
  const left: DhikrCredit = { day: credit.day };
  if (credit.tasbeeh) (keep.tasbeeh ? left : back).tasbeeh = credit.tasbeeh;
  if (credit.ayatulKursi) (keep.ayatulKursi ? left : back).ayatulKursi = true;
  entry.credit = left.tasbeeh || left.ayatulKursi ? left : undefined;
  await moveCounts(userId, [back], -1);
}

/** Marks the open prayers among `picks` as Done, with the extras the person chose. Runs in
 * the caller's transaction. */
export async function markDone(
  userId: string,
  doc: AutoDoc,
  picks: Map<string, PrayerId[]>,
  ctx: AutoContext = {}
): Promise<void> {
  const dates = [...picks.keys()].sort();
  if (dates.length === 0) return;
  const last = dates[dates.length - 1]!;
  const logs = await SalatLog.find({ userId, date: { $in: dates } });
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const excused = await getExcusedPrayersByDay(userId, dates[0]!, last);
  const held = await heldDates(userId);
  const left = await leftOpenPrayers(userId);
  const user = await User.findOne({ uid: userId })
    .select('+prefs gender dayStartMode zikrTypes')
    .lean();
  const prefs = new Map(Object.entries(user?.prefs ?? {}));
  const counts = prefs.get('bustandeen_salat_auto_count')?.v !== '0';
  const tasbih =
    prefs.get('bustandeen_tasbih_breakdown')?.v === 'tahlil' ? 'tahlil' : ('takbir34' as const);

  const credits: DhikrCredit[] = [];
  for (const date of dates) {
    if (held.has(date)) continue; // these wait for the person's own answer
    const ids = (picks.get(date) ?? []).filter(
      (p) =>
        !excused.get(date)?.has(p) &&
        !left.get(date)?.has(p) &&
        (entryOf(byDate.get(date), p)?.status ?? 'pending') === 'pending'
    );
    if (ids.length === 0) continue;
    const log = byDate.get(date) ?? new SalatLog({ userId, date });
    for (const p of ids) {
      const entry = entryOf(log, p)!;
      const jumuah = p === 'dhuhr' && isFriday(date) && user?.gender !== 'female' && !ctx.travel;
      entry.status = 'completed';
      entry.auto = true;
      entry.location = jumuah ? 'mosque' : doc.place;
      entry.tasbeeh = doc.tasbeeh;
      entry.ayatulKursi = doc.ayatulKursi;
      if (user && counts && (doc.tasbeeh || doc.ayatulKursi)) {
        const credit: DhikrCredit = {
          day: counterDayOf(date, p, user.dayStartMode),
          ...(doc.tasbeeh ? { tasbeeh: tasbih } : {}),
          ...(doc.ayatulKursi ? { ayatulKursi: true } : {}),
        };
        entry.credit = credit;
        credits.push(credit);
      }
    }
    await log.save();
  }

  // A full zikr list refuses new names; that must not stop the prayers from being marked.
  const known = new Set((user?.zikrTypes ?? []).map((z) => z.name.toLowerCase()));
  const room = known.size + 5 <= MAX_ZIKR_TYPES;
  await moveCounts(userId, credits, 1, (z) => room || known.has(z.toLowerCase()));
}

/** What is left to handle now: whole dates that are over, and today's closed prayers. */
function dueMarks(
  doc: AutoDoc,
  today: string,
  openDay: string,
  ctx: AutoContext
): { whole: string[]; partial: PrayerId[] } {
  const whole = daysBetween(shiftDay(doc.through, 1), openWith(doc, openDay));
  const done = doc.partial?.date === today ? doc.partial.ids : [];
  const running = today === openDay && today < doc.due && today > doc.through;
  return {
    whole,
    partial: running ? (ctx.closed ?? []).filter((p) => !done.includes(p)) : [],
  };
}

/**
 * Marks everything whose time is over. Every salat read calls it before the missed-prayer
 * sweep, and the sweep stops at the date it returns. Safe to call at any time and by several
 * requests at once: the marks and the cursor move in one transaction.
 */
export async function settleAutoMarks(
  userId: string,
  today: string,
  openDay: string,
  ctx: AutoContext = {}
): Promise<string> {
  const seen = await findAuto(userId);
  if (!seen?.on) return openDay;
  const first = dueMarks(seen, today, openDay, ctx);
  if (first.whole.length > 0 || first.partial.length > 0) {
    await runInTransactionRetryingDuplicates(async () => {
      const doc = await findAuto(userId);
      if (!doc?.on) return;
      const { whole, partial } = dueMarks(doc, today, openDay, ctx);
      // An excused prayer is not "handled": if the period is removed today, it is marked then.
      const excused = (await getExcusedPrayersByDay(userId, today, today)).get(today);
      const now = partial.filter((p) => !excused?.has(p));
      if (whole.length === 0 && now.length === 0) return;

      const started = doc.partial;
      const picks = new Map<string, PrayerId[]>(
        whole.map((d) => [
          d,
          PRAYER_IDS.filter((p) => !(started?.date === d && started.ids.includes(p))),
        ])
      );
      if (now.length > 0) picks.set(today, now);
      await markDone(userId, doc, picks, ctx);

      const before = started?.date === today ? started.ids : [];
      await SalatAutoMark.updateOne(
        { userId },
        {
          $set: {
            through: whole[whole.length - 1] ?? doc.through,
            ...(now.length > 0 ? { partial: { date: today, ids: [...before, ...now] } } : {}),
          },
        }
      );
    });
  }
  return openWith(seen, openDay);
}

/**
 * Rayhanah: a period logged after its prayers were marked excuses them, so those automatic
 * marks and their counts are taken back. The date is remembered like any other rest day, so
 * it is settled again if the period is removed. The person's own marks are kept.
 */
export async function releaseExcusedMarks(userId: string, today: string): Promise<void> {
  if (!(await SalatAutoMark.exists({ userId }))) return;
  const intervals = await getExcusedIntervals(userId);
  if (intervals.length === 0) return;
  const first = intervals.reduce((m, iv) => (iv.start < m ? iv.start : m), today);
  const inside =
    intervals.length <= 100
      ? { $or: intervals.map((iv) => ({ date: { $gte: iv.start, $lte: iv.end ?? today } })) }
      : { date: { $gte: first } };
  const marked = {
    $or: PRAYER_IDS.map((p) => ({
      [`prayers.${p}.auto`]: true,
      [`prayers.${p}.status`]: 'completed',
    })),
  };
  const dates = (
    await SalatLog.find({ userId, $and: [inside, marked] })
      .select('date')
      .lean()
  ).map((l) => l.date);
  if (dates.length === 0) return;
  const excused = await getExcusedPrayersByDay(userId, first, today);

  for (const date of dates) {
    if (!excused.has(date)) continue;
    await runInTransactionRetryingDuplicates(async () => {
      const log = await SalatLog.findOne({ userId, date });
      const back = PRAYER_IDS.filter((p) => {
        const e = entryOf(log, p);
        return excused.get(date)?.has(p) && e?.status === 'completed' && e.auto === true;
      });
      if (!log || back.length === 0) return;
      for (const p of back) {
        const entry = entryOf(log, p)!;
        await takeBackCredit(userId, entry, { tasbeeh: false, ayatulKursi: false });
        entry.status = 'pending';
        entry.auto = undefined;
        entry.location = undefined;
        entry.tasbeeh = false;
        entry.ayatulKursi = false;
      }
      await log.save();
      await SalatDebt.updateOne(
        { userId, lastAccrualDate: { $gte: date } },
        { $addToSet: { skippedRestDays: date } }
      );
      await SalatAutoMark.updateOne({ userId }, { $set: { updatedAt: new Date() } });
      await SalatAutoMark.updateOne(
        { userId, 'partial.date': date },
        { $pull: { 'partial.ids': { $in: back } } }
      );
    });
  }
}

/** A date that is an ordinary one again (its period was removed): marked when the mode covered
 * it. False when it did not, and the date is counted as missed as before. */
export async function remarkDay(userId: string, day: string, ids: PrayerId[]): Promise<boolean> {
  const doc = await findAuto(userId);
  if (!doc?.on || day < doc.since || day > doc.through) return false;
  await markDone(userId, doc, new Map([[day, ids]]));
  await SalatAutoMark.updateOne({ userId }, { $set: { updatedAt: new Date() } });
  return true;
}

// ─── the setting ────────────────────────────────────────────────────────────

export interface AutoMarkInput {
  on: boolean;
  place: PrayerLocation | null;
  tasbeeh: boolean;
  ayatulKursi: boolean;
  every: number;
}

/**
 * Turns the mode on or off, or changes its extras. The caller has settled what is over
 * first, so a change applies from now on only.
 */
export async function setAutoMark(
  userId: string,
  input: AutoMarkInput,
  today: string,
  openDay: string,
  /** How many of today's five have begun; null without a place: it starts tomorrow. */
  begun: number | null
): Promise<AutoMarkSummary> {
  await runInTransactionRetryingDuplicates(async () => {
    const doc = await findAuto(userId);
    if (!input.on) {
      if (!doc?.on) return;
      // What was waiting for an answer is left to the person, not counted as missed.
      await SalatAutoMark.updateOne(
        { userId },
        {
          $set: { on: false },
          $addToSet: { held: { $each: daysBetween(doc.due, openDay) } },
        }
      );
      return;
    }
    const extras = {
      tasbeeh: input.tasbeeh,
      ayatulKursi: input.ayatulKursi,
      every: input.every,
    };
    const unset = input.place ? {} : { $unset: { place: '' } };
    const place = input.place ? { place: input.place } : {};
    if (doc?.on) {
      // A check-in that waits is only moved by its answer.
      const earliest = shiftDay(today, 1);
      const wished = shiftDay(doc.checkFrom, input.every);
      const due =
        openDay >= doc.due || input.every === doc.every
          ? doc.due
          : wished > earliest
            ? wished
            : earliest;
      await SalatAutoMark.updateOne({ userId }, { $set: { ...extras, ...place, due }, ...unset });
      return;
    }
    await SalatAutoMark.updateOne(
      { userId },
      {
        $set: {
          ...extras,
          ...place,
          on: true,
          since: today,
          checkFrom: today,
          due: shiftDay(today, input.every),
          through: shiftDay(today, -1),
          partial: { date: today, ids: PRAYER_IDS.slice(0, begun ?? PRAYER_IDS.length) },
        },
        ...unset,
      },
      { upsert: true, setDefaultsOnInsert: true }
    );
  });
  return toAutoSummary(await findAuto(userId), openDay);
}
