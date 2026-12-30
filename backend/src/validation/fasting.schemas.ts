import { z } from 'zod';
import { clientToday } from './clientDay.js';
import { OATH_DAYS } from '../services/kaffarahCount.js';
import { haramFast } from '../utils/fastingDay.js';
import { FASTING_CATEGORIES, VOLUNTARY_KINDS, FASTING_STATUSES } from '../models/FastingLog.js';

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * Machine-readable marker on the refusal of a fast on a ḥarām day. `validate()` copies it to the top of the 400
 * body (`code`), so the website and the app show their own message. Do not rename it: the app reads it.
 */
export const FAST_DAY_HARAM_CODE = 'fast_day_haram';

/**
 * The person's own Hijri date of the fast's day, as their client resolved it when they tapped (their offset, then
 * their country's moon-sighting records, then Umm al-Qura), and whether it is `certain` (their own offset, or a day
 * the country's announced records fix) or a forecast. Optional: clients from before v5.208.2 do not send it, and
 * are not checked. The server never computes a Hijri date itself: it does not know the person's settings.
 */
const hijriDay = z.object({
  year: z.number().int().min(1300).max(1700),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(30),
  certain: z.boolean(),
});

export const getFastingLogSchema = z.object({
  query: z.object({
    date: dateStr.optional(),
  }),
  body: z.object({}).optional(),
});

export const upsertFastingLogSchema = z.object({
  body: z
    .object({
      date: dateStr,
      category: z.enum(FASTING_CATEGORIES),
      voluntaryKind: z.enum(VOLUNTARY_KINDS).optional(),
      vowId: z.string().max(48).optional(),
      status: z.enum(FASTING_STATUSES),
      /** Display label only (for example "14 Muḥarram 1448"); never read as a date. */
      hijri: z.string().max(60).optional(),
      hijriDay: hijriDay.optional(),
      note: z.string().max(200).optional(),
      /** Ramadan tracker: did she/he pray tarawih this night? */
      tarawih: z.boolean().optional(),
    })
    .refine((b) => b.category !== 'nadhr' || !!b.vowId, {
      message: 'vowId is required for nadhr fasts',
    })
    // A fast on a day that is ḥarām by the person's own CERTAIN Hijri date is refused, whatever its status or
    // category (owner, 2026-12-15). A forecast day is never refused: Ramaḍān 1448 may run 30 days in Bangladesh
    // while Umm al-Qura's has 29, so a forecast 1 Shawwāl can be a real 30th fast.
    .refine((b) => !b.hijriDay?.certain || haramFast(b.hijriDay) === null, {
      message: 'Fasting is not allowed on this day (Eid or the days of Tashrīq).',
      params: { code: FAST_DAY_HARAM_CODE },
      path: ['date'],
    }),
});

export const tarawihSchema = z.object({
  body: z.object({
    /** The fast that follows the night (YYYY-MM-DD). */
    night: dateStr,
    tarawih: z.boolean(),
  }),
});

export const clearFastingLogSchema = z.object({
  query: z.object({
    date: dateStr,
  }),
  body: z.object({}).optional(),
});

export const fastingSummarySchema = z.object({
  query: z.object({
    today: clientToday.optional(),
    /**
     * The ḥarām days the person's country has announced (core `announcedHaramDays`), comma-separated: a fast logged
     * there is left out of the counts. Optional: clients from before v5.212.2 do not send it and count as before.
     */
    haram: z
      .string()
      .max(1200)
      .regex(/^\d{4}-\d{2}-\d{2}(,\d{4}-\d{2}-\d{2})*$/)
      .optional(),
  }),
  body: z.object({}).optional(),
});

export const fastingHistorySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().positive().max(400).default(60),
    today: clientToday.optional(),
  }),
  body: z.object({}).optional(),
});

export const updateFastingProfileSchema = z.object({
  body: z.object({
    qadaOwed: z.number().int().min(0).max(10_000).optional(),
    kaffarah: z
      .object({
        active: z.boolean(),
        targetDays: z.number().int().min(1).max(10_000),
        startDate: dateStr.optional(),
        oathCount: z.enum(['in_a_row', 'apart']).optional(),
      })
      // The 60 days are in a row (Bukhārī 1936), and fasts kept apart need a day to count from.
      .refine((k) => k.oathCount !== 'apart' || (k.targetDays === OATH_DAYS && !!k.startDate), {
        message: 'Only the 3 days of an oath may be apart, counted from a start date.',
        path: ['oathCount'],
      })
      .optional(),
  }),
});

export const addVowSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(100).trim(),
    targetDays: z.number().int().min(1).max(10_000),
  }),
});
