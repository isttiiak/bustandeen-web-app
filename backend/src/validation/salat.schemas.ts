import { z } from 'zod';
import { clientToday, replayedClientToday } from './clientDay.js';

/**
 * The last day of the window shown, when it is a past month. Any date: it only picks
 * which rows are read. `today` stays the real day, because the missed-prayer sweep
 * stops there (a past `today` is refused, so past months could not be opened at all).
 */
const windowEnd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Sent in the Hijri day mode by apps that store prayers by prayer date: the first one marks
 * the switch (services/prayerDateSwitch.service.ts). Old apps of that mode do not send it. */
const prayerDates = z.literal('1').optional();

/** How many of `today`'s five prayers had begun at the place; `none` when no place is known.
 * Read when a record starts (salatDebt.service FirstDay). Old apps do not send it. */
const begun = z.enum(['none', '0', '1', '2', '3', '4', '5']).optional();

/** Today's prayers whose time is over at the place, and whether the person is on a journey:
 * for "Auto-mark prayers". Isha is over with the date itself. Old apps send neither. */
const closed = z
  .string()
  .regex(/^(fajr|dhuhr|asr|maghrib)(,(fajr|dhuhr|asr|maghrib)){0,3}$/)
  .optional();
const travel = z.literal('1').optional();

export const updatePrayerSchema = z.object({
  body: z.object({
    prayer: z.enum(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']),
    status: z.enum(['completed', 'kaza', 'missed', 'pending']),
    date: replayedClientToday.optional(),
    location: z.enum(['home', 'mosque', 'jamat']).optional(),
    tasbeeh: z.boolean().optional(),
    ayatulKursi: z.boolean().optional(),
    // Client-computed prayer-window bounds (adhan library) — only meaningful
    // alongside status completed/kaza; ignored otherwise. ISO datetime.
    windowStart: z.string().datetime().optional(),
    windowEnd: z.string().datetime().optional(),
    // Optional, user-chosen context for a 'missed' tap — never required.
    missedReason: z.enum(['sleep', 'travel', 'forgot', 'busy', 'other']).optional(),
    // Musafir mode — only kept alongside completed/kaza. Omitted = unchanged.
    qasr: z.boolean().optional(),
    // null clears a previous jamʿ; omitted = unchanged.
    jam: z.enum(['taqdim', 'takhir']).nullable().optional(),
    // The moment of the tap: an offline write is replayed days later.
    prayedAt: z.string().datetime().optional(),
  }),
});

export const getSalatLogSchema = z.object({
  query: z.object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    // The user's Fajr-tracking day — the server clock runs UTC civil time
    // and is the wrong "today" for the missed-prayer rollover sweep.
    today: clientToday.optional(),
    openDay: clientToday.optional(),
    prayerDates,
    begun,
    closed,
    travel,
  }),
  body: z.object({}).optional(),
});

export const getSalatDebtSchema = z.object({
  query: z.object({
    today: clientToday.optional(),
    openDay: clientToday.optional(),
    prayerDates,
    begun,
    closed,
    travel,
  }),
  body: z.object({}).optional(),
});

// GET /journey reads the caller's history up to `today`: the same bound as every other
// salat read (audit P0-3; flagged by CodeQL js/sql-injection triage 2026-11-27).
export const getSalatJourneySchema = z.object({
  query: z.object({
    today: clientToday.optional(),
    openDay: clientToday.optional(),
    timezoneOffset: z.coerce.number().int().min(-720).max(840).optional(),
  }),
  body: z.object({}).optional(),
});

export const salatBounceBackSchema = z.object({
  query: z.object({
    today: clientToday.optional(),
    timezoneOffset: z.coerce.number().int().min(-720).max(840).optional(),
  }),
  body: z.object({}).optional(),
});

export const salatHistorySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().positive().max(3650).default(30),
    // The user's local calendar date — the server clock runs UTC and is the
    // wrong "today" for part of every day in non-UTC timezones.
    today: clientToday.optional(),
    openDay: clientToday.optional(),
    prayerDates,
    begun,
    closed,
    travel,
    // Where the sign-up date is read (analytics).
    timezoneOffset: z.coerce.number().int().min(-720).max(840).optional(),
    until: windowEnd.optional(),
  }),
  body: z.object({}).optional(),
});

const prayerIdEnum = z.enum(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);

export const adjustSalatDebtSchema = z.object({
  body: z.object({
    prayer: prayerIdEnum,
    delta: z.number().int().min(-9999).max(9999),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    // Pay back this exact missed day's itemized unit (with delta -1).
    missedDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  }),
});

export const setSalatDebtSchema = z.object({
  body: z.object({
    prayer: prayerIdEnum,
    count: z.number().int().min(0).max(9999),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  }),
});

export const resetSalatDebtSchema = z.object({
  body: z.object({
    today: clientToday.optional(),
  }),
});

// "Count kaza debt" on/off (WEB-04). The query carries the sweep's day, as on every salat read.
export const setSalatDebtCountingSchema = z.object({
  query: z.object({
    today: clientToday.optional(),
    openDay: clientToday.optional(),
    prayerDates,
    begun,
    closed,
    travel,
  }),
  body: z.object({
    on: z.boolean(),
  }),
});

const autoMarkQuery = z.object({
  today: clientToday,
  openDay: clientToday.optional(),
  prayerDates,
  begun,
  closed,
  travel,
});

export const getAutoMarkSchema = z.object({
  query: autoMarkQuery,
  body: z.object({}).optional(),
});

export const setAutoMarkSchema = z.object({
  query: autoMarkQuery,
  body: z.object({
    on: z.boolean(),
    place: z.enum(['home', 'mosque', 'jamat']).nullable(),
    tasbeeh: z.boolean(),
    ayatulKursi: z.boolean(),
    every: z.number().int().min(1).max(30),
  }),
});

export const answerCheckInSchema = z.object({
  query: autoMarkQuery,
  body: z.object({
    due: windowEnd,
    changes: z
      .array(
        z.object({ date: windowEnd, prayer: prayerIdEnum, status: z.enum(['kaza', 'missed']) })
      )
      .max(2000),
  }),
});

export const salatDebtHistorySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().positive().max(3650).default(30),
    today: clientToday.optional(),
    until: windowEnd.optional(),
  }),
  body: z.object({}).optional(),
});

export const resetSalatSchema = z.object({
  body: z.object({
    today: clientToday.optional(),
    note: z
      .string()
      .max(120)
      .refine(
        (s) => !s.includes('.') && !s.startsWith('$'),
        'Note may not contain "." or start with "$"'
      )
      .optional(),
  }),
});

export const getTahajjudSchema = z.object({
  query: z.object({ night: replayedClientToday }),
  body: z.object({}).optional(),
});

export const setTahajjudSchema = z.object({
  body: z.object({
    /** The night, named after the daylight that follows it. May be queued offline. */
    night: replayedClientToday,
    done: z.boolean(),
    rakat: z.number().int().min(2).max(200).default(2),
    at: z.string().datetime().optional(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  }),
});

const naflTypes = z
  .array(
    z.enum([
      'tahajjud',
      'ishraq',
      'duha',
      'awwabin',
      'witr',
      'tahiyyat_wudu',
      'tahiyyat_masjid',
      'hajat',
      'istikharah',
      'tarawih',
    ])
  )
  .default([]);

/** A prayer date (Fajr to Fajr) touches two Hijri days: its own date, and the next from Maghrib. */
const onPrayerDate = (day: string, date: string): boolean => {
  const next = new Date(Date.parse(`${date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return day === date || day === next;
};
const dayIssue = { message: 'day must be the prayer date or the next date', path: ['day'] };

export const updateNaflSchema = z.object({
  body: z
    .object({
      completed: z.boolean(),
      types: naflTypes,
      rakat: z.number().int().min(2).max(200).default(2),
      date: replayedClientToday.optional(),
      completedAt: z.string().datetime().optional(),
      /** The Hijri day of the tap (from v5.214.0): where a kind it adds is counted. */
      day: replayedClientToday.optional(),
    })
    .refine((b) => !b.day || (!!b.date && onPrayerDate(b.day, b.date)), dayIssue),
});

export const setNaflDaySchema = z.object({
  body: z
    .object({
      /** The Hijri day, named by the date of its daylight. May be queued offline. */
      day: replayedClientToday,
      /** The prayer date of the tap. */
      date: replayedClientToday,
      completed: z.boolean(),
      types: naflTypes,
      rakat: z.number().int().min(2).max(200).default(2),
      completedAt: z.string().datetime().optional(),
    })
    .refine((b) => onPrayerDate(b.day, b.date), dayIssue),
});

const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const MAX_NAFL_DAYS = 62;
export const getNaflDaysSchema = z.object({
  query: z
    .object({ from: DAY, to: DAY })
    .refine(
      (q) => q.from <= q.to && Date.parse(q.to) - Date.parse(q.from) < MAX_NAFL_DAYS * 86_400_000,
      { message: `from must not be after to, at most ${MAX_NAFL_DAYS} days` }
    ),
  body: z.object({}).optional(),
});
