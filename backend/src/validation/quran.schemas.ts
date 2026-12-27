import { z } from 'zod';
import { ayahCountOf } from '../utils/surahAyahCounts.js';
import { QURAN_NOTE_MAX } from '../models/QuranNote.js';
import { QURAN_SESSION_MODES } from '../models/QuranReadingSession.js';
import { RECITER_KEYS } from '../services/recitation.service.js';
import { isTafsirEdition, TRANSLATION_IDS } from '../services/quranText.service.js';
import { MUSHAF_FONTS } from '../services/quranMushaf.service.js';
import { MUSHAF_PAGES } from '../services/quranMushaf.shape.js';
import { clientToday, replayedClientToday } from './clientDay.js';

/**
 * The state a bookmark write asks for. With it the server sets that state, so a
 * write the app sends again (lost answer, offline queue) changes nothing the
 * second time. Without it the bookmark flips, as older apps and the site expect.
 */
const saved = z.boolean().optional();

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const quranReadSchema = z.object({
  body: z.object({
    date: replayedClientToday,
    // Half pages allowed; bounded so a typo can't corrupt stats
    pages: z.number().min(0.5).max(604),
    advancePosition: z.boolean().default(true),
  }),
});

export const quranSummarySchema = z.object({
  query: z.object({
    today: clientToday.optional(),
  }),
  body: z.object({}).optional(),
});

export const quranProfileSchema = z.object({
  body: z.object({
    dailyGoalPages: z.number().int().min(1).max(604).optional(),
    currentPage: z.number().int().min(0).max(603).optional(),
    // 0 = no goal (opt-in habit, Istiak's spec)
    dailyGoalAyat: z.number().int().min(0).max(6236).optional(),
    currentAyah: z.number().int().min(0).max(6235).optional(),
    // Display/reading preferences — cross-device sync (ranges mirror
    // frontend/src/utils/quranPrefs.ts's FONT_RANGES exactly).
    arabicFont: z.enum(['clean', 'naskh', 'uthmani']).optional(),
    fontArabicPx: z.number().int().min(22).max(52).optional(),
    fontTranslationPx: z.number().int().min(12).max(26).optional(),
    fontTranslitPx: z.number().int().min(11).max(24).optional(),
    fontTafsirPx: z.number().int().min(13).max(28).optional(),
    translitEnabled: z.boolean().optional(),
    listenCountsAsAyat: z.boolean().optional(),
    reciterId: z.string().trim().min(1).max(40).optional(),
    translations: z.array(z.string().trim().min(1).max(20)).max(2).optional(),
    sessionDetails: z.boolean().optional(),
  }),
});

export const quranResumeSchema = z.object({
  body: z.object({
    surah: z.number().int().min(1).max(114),
    // ayah 0 clears the resume position for that surah
    ayah: z.number().int().min(0).max(286),
    /** The stretch read in this reading: [first āyah, furthest reached] (v5.205.0) */
    reach: z.tuple([z.number().int().min(1).max(286), z.number().int().min(1).max(286)]).optional(),
  }),
});

export const quranDuaBookmarkSchema = z.object({
  body: z.object({
    duaId: z
      .string()
      .min(1)
      .max(60)
      .regex(/^[a-z0-9-]+$/),
    saved,
  }),
});

export const quranReadAyatSchema = z.object({
  body: z
    .object({
      date: replayedClientToday,
      // count 0 is allowed only to carry a pure surah-completion signal
      count: z.number().int().min(0).max(700),
      surah: z.number().int().min(1).max(114).optional(),
      /** Which āyāt of `surah` (v5.205.0). With it the server ignores
       * `count`, which older apps send alone. */
      ayat: z.array(z.number().int().min(1).max(286)).min(1).max(286).optional(),
      track: z.enum(['khatam', 'read', 'listen']).optional(),
      advanceKhatm: z.boolean().default(false),
      /** Set when this reading reached the LAST ayah of `surah` — credits a
       * completion toward the "top surahs" list. */
      completedSurah: z.boolean().default(false),
    })
    .refine((b) => !b.ayat || b.ayat.every((a) => a <= ayahCountOf(b.surah ?? 0)), {
      message: 'ayat must be āyāt of the given surah',
      path: ['ayat'],
    }),
});

export const quranBookmarkSchema = z.object({
  body: z.object({
    surah: z.number().int().min(1).max(114),
    ayah: z.number().int().min(1).max(286),
    saved,
  }),
});

// PUT /api/quran/notes: the whole note on one āyah; empty text removes it
export const quranNoteSchema = z.object({
  body: z
    .object({
      surah: z.number().int().min(1).max(114),
      ayah: z.number().int().min(1),
      text: z.string().max(QURAN_NOTE_MAX),
    })
    .refine((b) => b.ayah <= ayahCountOf(b.surah), {
      message: 'ayah must be an āyah of the given surah',
      path: ['ayah'],
    }),
});

export const quranHistorySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().min(1).max(365).default(30),
    today: clientToday.optional(),
  }),
  body: z.object({}).optional(),
});

export const quranRangeSchema = z.object({
  query: z.object({ from: dateStr, to: dateStr }).refine((q) => q.from <= q.to, {
    message: 'from must not be after to',
  }),
  body: z.object({}).optional(),
});

/** Digits only, so "" or "1e2" is not read as a number. */
const digits = z
  .string()
  .regex(/^\d{1,4}$/)
  .transform(Number);
const surahInQuery = digits.pipe(z.number().int().min(1).max(114));

export const quranTafsirSchema = z.object({
  query: z
    .object({
      surah: surahInQuery,
      ayah: digits.pipe(z.number().int().min(1).max(286)),
      editionId: digits.refine(isTafsirEdition, 'Unknown tafsir edition'),
    })
    .refine((q) => q.ayah <= ayahCountOf(q.surah), {
      message: 'This surah has fewer āyāt',
      path: ['ayah'],
    }),
  body: z.object({}).optional(),
});

export const quranTranslationSchema = z.object({
  query: z.object({
    id: digits.refine((id) => TRANSLATION_IDS.includes(id), 'Unknown translation'),
    surah: surahInQuery,
  }),
  body: z.object({}).optional(),
});

export const quranTransliterationSchema = z.object({
  query: z.object({ surah: surahInQuery }),
  body: z.object({}).optional(),
});

const pageInQuery = digits.pipe(z.number().int().min(1).max(MUSHAF_PAGES));

export const quranMushafPageSchema = z.object({
  query: z.object({ page: pageInQuery }),
  body: z.object({}).optional(),
});

export const quranMushafFontSchema = z.object({
  query: z.object({ font: z.enum(MUSHAF_FONTS), page: pageInQuery }),
  body: z.object({}).optional(),
});

export const quranRecitationSchema = z.object({
  query: z.object({ reciter: z.enum(RECITER_KEYS), surah: surahInQuery }),
  body: z.object({}).optional(),
});

// POST /api/quran/session — periodic upsert of the in-progress reading
// session (idempotent by clientSessionId; safe to retry on flaky networks).
export const quranSessionSaveSchema = z.object({
  body: z.object({
    clientSessionId: z
      .string()
      .min(8)
      .max(64)
      .regex(/^[a-zA-Z0-9-]+$/),
    date: replayedClientToday,
    startedAt: z.coerce.date(),
    endedAt: z.coerce.date(),
    // Bounded generously above the client's own idle/tafsir caps — this is a
    // last-resort backstop, not the primary defense (that's clamping to
    // wall-clock elapsed time in the service).
    activeDurationSec: z
      .number()
      .int()
      .min(0)
      .max(6 * 3600),
    ayahCount: z.number().int().min(0).max(7000).default(0),
    pagesRead: z.number().int().min(0).max(700).default(0),
    surahs: z.array(z.number().int().min(1).max(114)).max(50).default([]),
    source: z.enum(['read', 'listen']).default('read'),
    mode: z.enum(QURAN_SESSION_MODES).optional(),
    tafsirSec: z
      .number()
      .int()
      .min(0)
      .max(6 * 3600)
      .default(0),
    parts: z
      .array(
        z.object({
          surah: z.number().int().min(1).max(114),
          sec: z
            .number()
            .int()
            .min(0)
            .max(6 * 3600),
          ayat: z.number().int().min(0).max(7000),
          from: z.number().int().min(1).max(286).optional(),
          to: z.number().int().min(1).max(286).optional(),
        })
      )
      .max(114)
      .default([]),
    tafsir: z
      .array(
        z.object({
          surah: z.number().int().min(1).max(114),
          ayah: z.number().int().min(1).max(286),
          edition: z.number().int().min(1),
          sec: z
            .number()
            .int()
            .min(0)
            .max(6 * 3600),
        })
      )
      .max(200)
      .default([]),
    notesSec: z
      .number()
      .int()
      .min(0)
      .max(6 * 3600)
      .default(0),
    notes: z
      .array(
        z.object({
          surah: z.number().int().min(1).max(114),
          ayah: z.number().int().min(1).max(286),
          sec: z
            .number()
            .int()
            .min(0)
            .max(6 * 3600),
        })
      )
      .max(200)
      .default([]),
  }),
});

export const quranSessionsQuerySchema = z.object({
  query: z.object({
    date: dateStr,
  }),
  body: z.object({}).optional(),
});

export const quranTimeOfDaySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).optional(),
    timezoneOffset: z.coerce.number().min(-720).max(840).optional(),
  }),
  body: z.object({}).optional(),
});
