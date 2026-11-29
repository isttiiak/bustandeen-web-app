import SalatLog, { type ITahajjudEntry } from '../models/SalatLog.js';
import { getExcusedDaySet } from './cycle.service.js';
import { believableMoment } from '../utils/clientMoment.js';
import { runInTransactionRetryingDuplicates } from '../utils/transaction.js';

/**
 * Tahajjud, kept by night on the row of the date that follows it (time audit g). One
 * night counts once, whatever hour it was prayed. Marks made before v5.195.0 are in
 * `nafl.types` of the old day and stay there: which night they were is not known.
 */

export interface SetTahajjudInput {
  night: string;
  done: boolean;
  rakat: number;
  at?: string;
  date?: string;
}

const DAY_MS = 86_400_000;
export async function setTahajjud(userId: string, input: SetTahajjudInput): Promise<void> {
  const { night, done, rakat } = input;
  await runInTransactionRetryingDuplicates(async () => {
    const log = await SalatLog.findOne({ userId, date: { $eq: night } });
    if (!done) {
      if (log?.tahajjud) {
        log.tahajjud = undefined;
        await log.save();
      }
      return;
    }
    const row = log ?? new SalatLog({ userId, date: night });
    const at = believableMoment(input.at);
    // The first moment of the night is kept: changing the rakat is not praying again.
    const moment = row.tahajjud?.at
      ? { at: row.tahajjud.at, date: row.tahajjud.date }
      : at
        ? { at, date: input.date }
        : {};
    row.tahajjud = { rakat, ...moment };
    await row.save();
  });
}

const shift = (day: string, by: number): string =>
  new Date(Date.parse(`${day}T12:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);

const STREAK_WINDOW_DAYS = 365;

/** The entry of `night`, and the nights up to it (a year back). A night that is a Rayhanah
 * rest day neither breaks nor extends a streak; `night` itself may still be open. */
export async function getTahajjud(
  userId: string,
  night: string
): Promise<{
  entry: ITahajjudEntry | null;
  nights: number;
  currentStreak: number;
  bestStreak: number;
}> {
  const from = shift(night, -STREAK_WINDOW_DAYS);
  const [rows, excused] = await Promise.all([
    SalatLog.find({
      userId,
      date: { $gte: from, $lte: String(night) },
      'tahajjud.rakat': { $exists: true },
    })
      .select('date tahajjud')
      .lean(),
    getExcusedDaySet(userId, from, night),
  ]);
  const done = new Map(rows.map((r) => [r.date, r.tahajjud ?? null]));
  let bestStreak = 0;
  let run = 0;
  let currentStreak = 0;
  for (let d = from; d <= night; d = shift(d, 1)) {
    if (done.has(d)) run++;
    else if (!excused.has(d) && d !== night) run = 0;
    bestStreak = Math.max(bestStreak, run);
    currentStreak = run;
  }
  return { entry: done.get(night) ?? null, nights: done.size, currentStreak, bestStreak };
}
