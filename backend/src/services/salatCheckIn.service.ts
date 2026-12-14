import SalatAutoMark from '../models/SalatAutoMark.js';
import SalatLog, { PRAYER_IDS, type PrayerId, type PrayerStatus } from '../models/SalatLog.js';
import { runInTransactionRetryingDuplicates } from '../utils/transaction.js';
import { updatePrayerStatus } from './salat.service.js';
import {
  type AutoContext,
  type AutoMarkSummary,
  daysBetween,
  findAuto,
  markDone,
  shiftDay,
  toAutoSummary,
} from './salatAuto.service.js';

/**
 * How a prayer stands in the check-in: marked by the app, waiting for the answer, or the
 * person's own (its status, or open). It never says that a prayer is excused: the app may
 * keep salat answers on the device, so it joins those dates on screen itself.
 */
export type CheckInCell = 'auto' | 'waiting' | PrayerStatus;

export interface CheckIn {
  due: string;
  days: Array<{ date: string; prayers: Record<PrayerId, CheckInCell> }>;
}

/** The check-in that waits for an answer, or null when none does. */
export async function getCheckIn(userId: string, openDay: string): Promise<CheckIn | null> {
  const doc = await findAuto(userId);
  if (!doc?.on || openDay < doc.due) return null;
  const dates = daysBetween(doc.checkFrom, openDay);
  const last = dates[dates.length - 1] ?? doc.checkFrom;
  const logs = await SalatLog.find({
    userId,
    date: { $gte: doc.checkFrom, $lte: last },
  }).lean();
  const byDate = new Map(logs.map((l) => [l.date, new Map(Object.entries(l.prayers))]));
  const cell = (date: string, p: PrayerId): CheckInCell => {
    const entry = byDate.get(date)?.get(p);
    const status = entry?.status ?? 'pending';
    if (status === 'completed' && entry?.auto) return 'auto';
    if (status !== 'pending') return status;
    return date >= doc.due ? 'waiting' : 'pending';
  };
  return {
    due: doc.due,
    days: dates.map((date) => ({
      date,
      prayers: Object.fromEntries(PRAYER_IDS.map((p) => [p, cell(date, p)])) as Record<
        PrayerId,
        CheckInCell
      >,
    })),
  };
}

export interface CheckInChange {
  date: string;
  prayer: PrayerId;
  status: 'kaza' | 'missed';
}

/**
 * The answer: the waiting prayers are marked, then the ones the person corrects get their own
 * mark. All in one transaction. `due` names the check-in that was answered, so the same answer
 * sent twice, or from a second device, changes nothing.
 */
export async function answerCheckIn(
  userId: string,
  due: string,
  changes: CheckInChange[],
  today: string,
  openDay: string,
  ctx: AutoContext
): Promise<AutoMarkSummary> {
  await runInTransactionRetryingDuplicates(async () => {
    const doc = await findAuto(userId);
    if (!doc?.on || doc.due !== due || openDay < doc.due) return;
    await markDone(
      userId,
      doc,
      new Map(daysBetween(doc.due, openDay).map((d) => [d, [...PRAYER_IDS]])),
      ctx
    );
    for (const c of changes) {
      if (c.date < doc.checkFrom || c.date >= openDay) continue;
      const log = await SalatLog.findOne({ userId, date: { $eq: String(c.date) } });
      const entry = log?.prayers[c.prayer];
      if (entry?.status !== 'completed' || !entry.auto) continue; // their own mark stands
      await updatePrayerStatus(
        userId,
        c.prayer,
        c.status,
        c.date,
        entry.location,
        entry.tasbeeh,
        entry.ayatulKursi
      );
    }
    await SalatAutoMark.updateOne(
      { userId },
      {
        $set: {
          checkFrom: openDay,
          due: shiftDay(today, doc.every),
          through: shiftDay(openDay, -1),
        },
      }
    );
  });
  return toAutoSummary(await findAuto(userId), openDay);
}
