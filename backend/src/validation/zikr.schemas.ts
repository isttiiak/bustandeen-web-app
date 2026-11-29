import { z } from 'zod';
import { clientToday, replayedClientToday } from './clientDay.js';

// zikrType is used as a Mongoose Map key and in $inc dot-paths — names
// containing "." would corrupt the update path and "$" is a Mongo operator
// prefix. Block both. (Arabic, spaces, apostrophes etc. are all fine.)
const zikrTypeName = z
  .string()
  .min(1)
  .max(100)
  .refine((s) => !s.includes('.') && !s.startsWith('$'), {
    message: 'Name may not contain "." or start with "$"',
  });

// Bound a single increment so a stray client (or manual API call) can't
// corrupt lifetime stats with a giant number. Negative amounts are the
// counter's minus button — the service clamps day buckets at 0.
const amountField = z
  .number()
  .int()
  .min(-10_000)
  .max(10_000)
  .refine((a) => a !== 0, { message: 'amount may not be 0' })
  .default(1);

// Backfill window: today plus the two previous days — sized to the default
// 1-day grace period, with a little slack for timezones/clock skew. A user
// who raises graceDays beyond the default (see ZikrGoal.graceDays) can have
// their streak automatically bridge a longer gap once they resume tapping
// normally, but this static bound is NOT scaled to their setting — manually
// repairing ("Log Missed Counts") a day older than 2 days back is still
// refused even with a wider grace window. Widening this would need the
// per-user graceDays value available inside the schema, which Zod's static
// validation doesn't have; left as a known limitation rather than plumbing
// a DB lookup into request validation for an edge case.
//
// The bound is 4 x 24h, not 3: `ts` is the NOON of the target tracking day,
// and the tracking day can lag the civil date (Maghrib mode: until sunset
// "today" is still yesterday). Two days back from a Maghrib-mode afternoon
// is noon three civil days ago, i.e. more than 72h, and was refused.
const TS_MAX_AGE_MS = 4 * 24 * 60 * 60 * 1000;
// The noon of the coming date: from Maghrib the Hijri day already carries it. Near the polar
// night Maghrib can come before noon by the clock, so that noon is a little over 24h away.
const TS_MAX_AHEAD_MS = 26 * 60 * 60 * 1000;
const tsField = z
  .number()
  .optional()
  .refine((ts) => ts === undefined || ts < Date.now() + TS_MAX_AHEAD_MS, {
    message: 'ts out of allowed range',
  });

const DAY_MS = 24 * 60 * 60 * 1000;
/** A batch counted offline may be sent up to 14 days later (outboxRetry.ts), plus slack. */
const OFFLINE_MAX_AGE_MS = 16 * DAY_MS;

/**
 * Counts may be at most 2 days before the day they are sent as. For a batch that waited
 * offline that is its own `today`, not the day it arrives (time audit M8: anything that
 * waited over 4 days was refused and lost). The noon of `today` minus 2 days, at UTC+14, is
 * still inside the third date before `today`.
 */
function tsRecentEnough(ts: number | undefined, today: string | undefined): boolean {
  if (ts === undefined || ts > Date.now() - TS_MAX_AGE_MS) return true;
  if (!today || ts <= Date.now() - OFFLINE_MAX_AGE_MS) return false;
  return ts > Date.parse(`${today}T00:00:00Z`) - 3 * DAY_MS;
}
const TS_TOO_OLD = { message: 'ts out of allowed range (max 2 days back)' };

// Increments are flushed from an offline queue, so their `today` may be old.
const todayField = replayedClientToday.optional();

// Real wall-clock moment of the tap (for time-of-day/session analytics): not used for
// day-bucketing, just "recent enough to be real" for a batch that waited offline.
const realTsField = z
  .number()
  .optional()
  .refine(
    (ts) =>
      ts === undefined ||
      (ts > Date.now() - OFFLINE_MAX_AGE_MS && ts < Date.now() + 24 * 60 * 60 * 1000),
    { message: 'realTs out of allowed range' }
  );

export const incrementSchema = z.object({
  body: z
    .object({
      zikrType: zikrTypeName,
      amount: amountField,
      ts: tsField,
      realTs: realTsField,
      timezoneOffset: z.number().min(-720).max(840).optional(),
      today: todayField,
    })
    .refine((b) => tsRecentEnough(b.ts, b.today), TS_TOO_OLD),
});

export const batchIncrementSchema = z.object({
  body: z
    .object({
      increments: z
        .array(
          z.object({
            zikrType: zikrTypeName,
            amount: amountField,
            ts: tsField,
            realTs: realTsField,
            startTs: realTsField,
            untimedAmount: z.number().int().min(-10_000).max(10_000).optional(),
            manual: z.boolean().optional(),
          })
        )
        .min(1)
        .max(100),
      timezoneOffset: z.number().min(-720).max(840).optional(),
      today: todayField,
    })
    .refine((b) => b.increments.every((i) => tsRecentEnough(i.ts, b.today)), TS_TOO_OLD),
});

export const timeOfDaySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).optional(),
    timezoneOffset: z.coerce.number().min(-720).max(840).optional(),
  }),
});

export const sessionsSchema = z.object({
  query: z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      timezoneOffset: z.coerce.number().min(-720).max(840).optional(),
      // The moments the person's own day begins and ends (older apps: the civil day).
      start: z.coerce.number().int().optional(),
      end: z.coerce.number().int().optional(),
    })
    .refine(
      ({ start, end }) =>
        start === undefined
          ? end === undefined
          : end !== undefined && end > start && end - start <= 2 * DAY_MS,
      { message: 'start and end must span one day' }
    ),
});

export const addZikrTypeSchema = z.object({
  body: z.object({
    name: zikrTypeName.transform((s) => s.trim()),
  }),
});

export const renameZikrTypeSchema = z.object({
  body: z.object({
    oldName: zikrTypeName.transform((s) => s.trim()),
    newName: zikrTypeName.transform((s) => s.trim()),
  }),
});

// "Correct a day" (U7): set the exact counts of a past tracking day. The
// client offers 3 days back by default (up to 30 in Zikr settings); the
// server allows yesterday back to CORRECT_MAX_DAYS before `today`.
export const CORRECT_MAX_DAYS = 30;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const getDaySchema = z.object({
  query: z.object({ date: day }),
});

export const correctDaySchema = z.object({
  body: z.object({
    date: day,
    today: clientToday,
    counts: z
      .record(zikrTypeName, z.number().int().min(0).max(1_000_000))
      .refine((r) => Object.keys(r).length >= 1 && Object.keys(r).length <= 200, {
        message: 'Between 1 and 200 zikr per correction',
      }),
  }),
});
