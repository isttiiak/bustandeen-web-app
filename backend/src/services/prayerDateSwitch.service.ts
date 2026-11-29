import SalatDebt from '../models/SalatDebt.js';
import SalatLog, { PRAYER_IDS } from '../models/SalatLog.js';
import User from '../models/User.js';
import { getExcusedPrayersByDay } from './cycle.service.js';

/**
 * Until v5.196.0 the Hijri day mode (`maghrib`) stored a date's Fajr, Dhuhr and Asr under
 * the date before (time audit a). The first request of an updated app marks the switch in
 * `User.prayerDatesFrom`; the rows before it stay exactly as they are. Around it a prayer
 * that was prayed can look open on its own date, so the sweep does not count those two
 * dates and the app asks the person to confirm them (owner, 2026-11-29).
 */

const DAY_MS = 86_400_000;
/** How long the app asks; the dates stay uncounted after that. */
const ASK_DAYS = 30;

const shift = (day: string, by: number): string =>
  new Date(Date.parse(`${day}T12:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);

/**
 * An app that stores prayers by prayer date wrote from `today` on. Kept once: one write, so
 * concurrent first requests agree. Nothing for a person who is not in the old mode.
 */
export async function noteSwitch(userId: string, today: string): Promise<void> {
  await User.updateOne(
    { uid: userId, dayStartMode: 'maghrib', prayerDatesFrom: { $exists: false } },
    { $set: { prayerDatesFrom: String(today) } }
  );
}

/** A mode change made in an updated app: leaving the old mode is a switch; choosing the mode
 * now has no old rows, which `null` records. */
export async function noteModeChange(userId: string, mode: string, today: string): Promise<void> {
  await noteSwitch(userId, today);
  if (mode === 'maghrib') {
    await User.updateOne(
      { uid: userId, prayerDatesFrom: { $exists: false } },
      { $set: { prayerDatesFrom: null } }
    );
  }
}

/** The prayer date of the switch, or null for everyone who never had old rows. */
async function switchDate(userId: string): Promise<string | null> {
  const user = await User.findOne({ uid: userId }).select('prayerDatesFrom').lean();
  return user?.prayerDatesFrom ?? null;
}

/** The two dates the sweep does not count. */
export async function heldDates(userId: string): Promise<Set<string>> {
  const from = await switchDate(userId);
  return new Set(from ? [shift(from, -1), from] : []);
}

/** The dates around the zikr day's new name: one of them may be skipped by it. */
export async function renamedDays(userId: string): Promise<Set<string>> {
  const from = await switchDate(userId);
  return new Set(from ? [shift(from, -1), from, shift(from, 1)] : []);
}

/** The held dates, over by `openDay`, that still have an open prayer to confirm. */
export async function datesToConfirm(userId: string, openDay?: string): Promise<string[]> {
  const from = await switchDate(userId);
  if (!from) return [];
  const open = openDay ?? new Date().toISOString().slice(0, 10);
  if (open > shift(from, ASK_DAYS)) return [];
  const since = (await SalatDebt.findOne({ userId }).select('since').lean())?.since ?? '';
  const dates = [shift(from, -1), from].filter((d) => d < open && d >= since);
  if (dates.length === 0) return [];
  const [logs, excused] = await Promise.all([
    SalatLog.find({ userId, date: { $in: dates } }).lean(),
    getExcusedPrayersByDay(userId, dates[0]!, dates[dates.length - 1]!),
  ]);
  const byDate = new Map(logs.map((l) => [l.date, new Map(Object.entries(l.prayers))]));
  return dates.filter((d) =>
    PRAYER_IDS.some(
      (p) => !excused.get(d)?.has(p) && (byDate.get(d)?.get(p)?.status ?? 'pending') === 'pending'
    )
  );
}
