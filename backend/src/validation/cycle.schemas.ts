import { z } from 'zod';
import { replayedClientToday } from './clientDay.js';

import { MOMENT_SLOTS } from '../utils/cycleExcusal.js';

const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

const slotField = z.enum(MOMENT_SLOTS);
/** Before or after which salat it started (see utils/cycleExcusal.ts). */
const startMarkField = z
  .object({
    slot: slotField,
    prayed: z.boolean().nullable().optional(),
    enough: z.boolean().nullable().optional(),
  })
  .strict();
/** Before or after which salat it ended. */
const endMarkField = z
  .object({ slot: slotField, enough: z.boolean().nullable().optional() })
  .strict();

const madhabField = z.enum(['hanafi', 'majority']);

export const startCycleSchema = z.object({
  body: z.object({
    date: replayedClientToday,
    type: z.enum(['hayd', 'nifas']).default('hayd'),
    startMark: startMarkField.optional(),
    /** Her school, when she is asked for it before this period. */
    madhab: madhabField.optional(),
  }),
});

export const endCycleSchema = z.object({
  body: z.object({
    date: replayedClientToday,
    endMark: endMarkField.optional(),
  }),
});

export const cycleProfileSchema = z.object({
  body: z.object({
    madhab: madhabField,
  }),
});

export const pregnancySchema = z.object({
  body: z.object({
    active: z.boolean(),
    dueDate: dateField.optional(),
  }),
});

export const pastCycleSchema = z.object({
  body: z.object({
    startDate: replayedClientToday,
    endDate: replayedClientToday,
    type: z.enum(['hayd', 'nifas']).default('hayd'),
    today: replayedClientToday,
    // Optional: released apps and queued requests send none, and "I don't remember" is none.
    startMark: startMarkField.optional(),
    endMark: endMarkField.optional(),
    /** Her school, when she is asked for it before this period. */
    madhab: madhabField.optional(),
  }),
});

export const editCycleLogSchema = z.object({
  body: z
    .object({
      startDate: replayedClientToday.optional(),
      // null = REOPEN the episode ("I'm not done yet")
      endDate: replayedClientToday.nullable().optional(),
      startMark: startMarkField.optional(),
      endMark: endMarkField.optional(),
      // Her choice past the longest days; null takes it back
      lastExcusedDay: replayedClientToday.nullable().optional(),
      stillGoingOn: replayedClientToday.optional(),
    })
    .refine(
      (b) =>
        b.startDate !== undefined ||
        b.endDate !== undefined ||
        b.lastExcusedDay !== undefined ||
        b.stillGoingOn !== undefined,
      { message: 'Nothing to change' }
    ),
});

export const partnerSyncSchema = z.object({
  body: z.object({
    enabled: z.boolean(),
    partnerUid: z.string().min(1).max(128).optional(),
  }),
});

export const bodyStatsSchema = z.object({
  body: z.object({
    // null = clear that value
    heightCm: z.number().min(50).max(300).nullable().optional(),
    weightKg: z.number().min(20).max(500).nullable().optional(),
  }),
});

/** DELETE /all. Older apps send no body. */
export const deleteAllSchema = z.object({
  body: z
    .object({
      // How many fasts are still to be made up, worked out on her device: kept as a number.
      fastsLeft: z.number().int().min(0).max(10_000).optional(),
    })
    .optional(),
});

export const cycleDaySchema = z.object({
  body: z.object({
    date: replayedClientToday,
    flow: z.enum(['light', 'medium', 'heavy']).nullable().optional(),
    symptoms: z
      .array(
        z.enum([
          'cramps',
          'headache',
          'fatigue',
          'nausea',
          'backache',
          'bloating',
          'tenderness',
          'insomnia',
        ])
      )
      .max(8)
      .optional(),
    moods: z
      .array(z.enum(['calm', 'happy', 'low', 'irritable', 'anxious', 'tired']))
      .max(6)
      .optional(),
    garden: z
      .array(z.enum(['adhkar', 'dhikr', 'salawat', 'istighfar', 'listen', 'learn', 'kindness']))
      .max(7)
      .optional(),
  }),
});
