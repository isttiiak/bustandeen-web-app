import CycleDay from '../models/CycleDay.js';
import CycleLog from '../models/CycleLog.js';
import CycleProfile from '../models/CycleProfile.js';
import FastingLog from '../models/FastingLog.js';
import FastingProfile from '../models/FastingProfile.js';
import SalatDebt from '../models/SalatDebt.js';
import { runInTransactionRetryingDuplicates } from '../utils/transaction.js';
import { PRAYER_ORDER } from '../utils/cycleExcusal.js';
import { latestPossibleToday } from '../validation/clientDay.js';
import { getExcusedPrayersByDay, getRestDayTest, lateStartDays } from './cycle.service.js';
import { clearLog } from './fasting.service.js';
import { findAuto, releaseExcusedMarks, shiftDay } from './salatAuto.service.js';
import { releaseExcusedDebt } from './salatDebt.service.js';

/** How far back an open prayer date can lie when no cursor says so. */
const OPEN_DAYS_BACK = 3;

/**
 * "Delete all cycle data": the record goes, what her days meant stays. Removing ONE period is a
 * correction, so its days become ordinary ones and are counted (restoreUncoveredDays); deleting
 * everything is not, so no prayer of those days becomes missed or is marked as done:
 *
 * - Days already settled: forget that they waited to be counted (`skippedRestDays`). Their
 *   prayers stay as they are, open.
 * - Days not settled yet (today, and those since the last visit): their excused prayers are
 *   kept in `leftOpen` until the next salat read has passed them.
 * - A fast only planned on one of her days would complete itself once those days are ordinary,
 *   and a past plan left as it is would name the day. So the plan goes with the record; the
 *   night's tarawih stays. A period that began after Maghrib came after that day's fast: it
 *   stays, an ordinary fast.
 *
 * - The fasts her days took are worked out from the record, so they would go with it. How many
 *   are left (`fastsLeft`, from her device: it knows her Ramadan dates) stays as a plain number.
 *
 * `today` is the person's prayer date, for a period that is still running.
 */
export async function deleteAllCycleData(
  userId: string,
  today: string,
  fastsLeft?: number
): Promise<void> {
  const latest = latestPossibleToday();
  const t = today > latest ? latest : today;
  // A period logged since the last salat visit has not released its prayers yet.
  await releaseExcusedMarks(userId, t);
  await releaseExcusedDebt(userId, t);

  await runInTransactionRetryingDuplicates(async () => {
    // One after the other: a transaction cannot begin with parallel reads.
    const debt = await SalatDebt.findOne({ userId }).select('lastAccrualDate counting').lean();
    const auto = await findAuto(userId);
    const isRest = await getRestDayTest(userId);
    const fastWasOver = await lateStartDays(userId);
    const intended = await FastingLog.find({ userId, status: 'intended', date: { $lte: t } })
      .select('date')
      .lean();
    if (debt) {
      const cursors = [
        debt.counting !== false && debt.lastAccrualDate
          ? debt.lastAccrualDate
          : shiftDay(t, -OPEN_DAYS_BACK),
        ...(auto?.on ? [auto.through] : []),
      ].sort();
      const open = await getExcusedPrayersByDay(userId, shiftDay(cursors[0]!, 1), t);
      const leftOpen = [...open].map(([date, excused]) => ({
        date,
        prayers: PRAYER_ORDER.filter((p) => excused.has(p)),
      }));
      await SalatDebt.updateOne(
        { userId },
        {
          $set: { skippedRestDays: [], restDaysSeeded: true },
          ...(leftOpen.length ? { $push: { leftOpen: { $each: leftOpen } } } : {}),
        }
      );
    }
    for (const { date } of intended) {
      if (isRest(date) && !fastWasOver.has(date)) await clearLog(userId, date);
    }
    if (fastsLeft !== undefined) {
      const madeUp = await FastingLog.countDocuments({
        userId,
        status: 'completed',
        category: 'qada',
      });
      await FastingProfile.updateOne(
        { userId },
        { $set: { qadaOwed: madeUp + fastsLeft } },
        { upsert: true, setDefaultsOnInsert: true }
      );
    }
    await CycleLog.deleteMany({ userId });
    await CycleProfile.deleteMany({ userId });
    await CycleDay.deleteMany({ userId });
  });
}
