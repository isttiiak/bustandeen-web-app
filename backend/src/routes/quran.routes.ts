import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as quranController from '../controllers/quran.controller.js';
import {
  quranReadSchema,
  quranSummarySchema,
  quranProfileSchema,
  quranReadAyatSchema,
  quranBookmarkSchema,
  quranNoteSchema,
  quranHistorySchema,
  quranTafsirSchema,
  quranTranslationSchema,
  quranTransliterationSchema,
  quranMushafPageSchema,
  quranMushafFontSchema,
  quranRecitationSchema,
  quranResumeSchema,
  quranDuaBookmarkSchema,
  quranSessionSaveSchema,
  quranSessionsQuerySchema,
  quranRangeSchema,
  quranTimeOfDaySchema,
} from '../validation/quran.schemas.js';
import { idempotent } from '../middleware/idempotency.js';

const router = Router();

// POST /api/quran/read — add pages for a day (optionally advance the bookmark)
router.post('/read', requireAuth, validate(quranReadSchema), idempotent(), quranController.read);

// POST /api/quran/read-ayat — v4 ayah engine (surah credit + khatam advance)
router.post(
  '/read-ayat',
  requireAuth,
  validate(quranReadAyatSchema),
  idempotent(),
  quranController.readAyat
);

// POST /api/quran/bookmark — toggle a saved ayah, or set it with `saved`
router.post(
  '/bookmark',
  requireAuth,
  validate(quranBookmarkSchema),
  quranController.toggleBookmark
);

// Personal notes on āyāt: the person's own, encrypted at rest
router.get('/notes', requireAuth, quranController.getNotes);
router.put('/notes', requireAuth, validate(quranNoteSchema), quranController.saveNote);

// GET /api/quran/history?days=&today= — daily units for analytics
router.get('/history', requireAuth, validate(quranHistorySchema), quranController.getHistory);

// GET /api/quran/range?from=&to= — analytics window: daily units + read/listen time totals
router.get('/range', requireAuth, validate(quranRangeSchema), quranController.getRange);

// Content from Quran Foundation. No account needed: guests can read and listen, and the
// answers hold nothing personal. The schemas let only our own editions and reciters, and
// āyāt that exist, through to Quran Foundation.
// GET /api/quran/tafsir/editions — the tafsirs we offer
router.get('/tafsir/editions', quranController.getTafsirEditions);

// GET /api/quran/tafsir?surah=&ayah=&editionId= — the whole tafsir of an āyah
router.get('/tafsir', validate(quranTafsirSchema), quranController.getTafsir);

// GET /api/quran/transliteration?surah= — a surah in Latin letters, one line per āyah
router.get(
  '/transliteration',
  validate(quranTransliterationSchema),
  quranController.getTransliteration
);

// GET /api/quran/translation?id=&surah= — a surah in one of our Bangla translations
router.get('/translation', validate(quranTranslationSchema), quranController.getTranslation);

// GET /api/quran/mushaf/index — the first āyah that begins on each page of the muṣḥaf
router.get('/mushaf/index', quranController.getMushafIndex);

// GET /api/quran/mushaf/page?page= — which word stands on which line (codes for the page's font)
router.get('/mushaf/page', validate(quranMushafPageSchema), quranController.getMushafPage);

// GET /api/quran/mushaf/font?font=&page= — the font of one page, for our own reader
router.get('/mushaf/font', validate(quranMushafFontSchema), quranController.getMushafFont);

// GET /api/quran/recitation?reciter=&surah= — where a surah's audio is
router.get('/recitation', validate(quranRecitationSchema), quranController.getRecitation);

// POST /api/quran/session — periodic upsert of the in-progress reading session
router.post('/session', requireAuth, validate(quranSessionSaveSchema), quranController.saveSession);

// DELETE /api/quran/session-details — forget what past sessions held, keep their times
router.delete('/session-details', requireAuth, quranController.clearSessionDetails);

// GET /api/quran/sessions?date= — reading sessions for a day (history list)
router.get(
  '/sessions',
  requireAuth,
  validate(quranSessionsQuerySchema),
  quranController.getSessions
);

// GET /api/quran/time-of-day?days=&timezoneOffset= — when engagement happens
router.get(
  '/time-of-day',
  requireAuth,
  validate(quranTimeOfDaySchema),
  quranController.getTimeOfDay
);

// GET /api/quran/summary?today= — profile, streak, khatm progress, pace
router.get('/summary', requireAuth, validate(quranSummarySchema), quranController.getSummary);

// PATCH /api/quran/profile — daily goal / bookmark position
router.patch('/profile', requireAuth, validate(quranProfileSchema), quranController.updateProfile);

// PUT /api/quran/resume — per-surah reader position (cross-device continue)
router.put('/resume', requireAuth, validate(quranResumeSchema), quranController.setResume);

// POST /api/quran/dua-bookmark — toggle a curated dua in the saved list, or set it with `saved`
router.post(
  '/dua-bookmark',
  requireAuth,
  validate(quranDuaBookmarkSchema),
  quranController.toggleDuaBookmark
);

// Khatam journey is OPT-IN: explicit start + reset (Istiak's spec)
router.post('/khatam/start', requireAuth, quranController.startKhatam);
router.post('/khatam/reset', requireAuth, quranController.resetKhatam);
router.post('/reset-reading', requireAuth, quranController.resetReading);

// DELETE /api/quran/all — wipe all Quran data for the user
router.delete('/all', requireAuth, quranController.deleteAll);

export default router;
