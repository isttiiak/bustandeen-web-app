import { Request, Response, NextFunction } from 'express';
import * as quranService from '../services/quran.service.js';
import * as quranNoteService from '../services/quranNote.service.js';
import {
  getRecitation as findRecitation,
  type ReciterKey,
} from '../services/recitation.service.js';
import {
  getTafsir as findTafsir,
  getTranslation as findTranslation,
  getTransliteration as findTransliteration,
  listTafsirEditions,
} from '../services/quranText.service.js';
import {
  getMushafFont as findMushafFont,
  getMushafIndex as findMushafIndex,
  getMushafPage as findMushafPage,
  type MushafFont,
} from '../services/quranMushaf.service.js';
import { QfUnavailableError } from '../services/quranFoundation.client.js';
import { runIdempotent } from '../middleware/idempotency.js';

export const read = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { date, pages, advancePosition } = req.body as {
      date: string;
      pages: number;
      advancePosition: boolean;
    };
    const body = await runIdempotent(res, async () => {
      const result = await quranService.addReading(req.user.uid, date, pages, advancePosition);
      return { ok: true, ...result };
    });
    res.json(body);
  } catch (err) {
    next(err);
  }
};

export const readAyat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const input = req.body as Parameters<typeof quranService.addAyatReading>[1];
    const body = await runIdempotent(res, async () => {
      const result = await quranService.addAyatReading(req.user.uid, input);
      return {
        ok: true,
        khatmCompleted: result.khatmCompleted,
        currentAyah: result.profile.currentAyah,
        todayAyat: quranService.unitsOf(result.log),
      };
    });
    res.json(body);
  } catch (err) {
    next(err);
  }
};

/** Answers a save the full list refused; false when it was another error. */
function refusedAsFull(res: Response, err: unknown): boolean {
  if (!(err instanceof quranService.BookmarkLimitError)) return false;
  res.status(400).json({ ok: false, error: err.message, code: err.code });
  return true;
}

export const toggleBookmark = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { surah, ayah, saved } = req.body as { surah: number; ayah: number; saved?: boolean };
    const bookmarks =
      saved === undefined
        ? await quranService.toggleBookmark(req.user.uid, surah, ayah)
        : await quranService.setBookmark(req.user.uid, surah, ayah, saved);
    res.json({ ok: true, bookmarks });
  } catch (err) {
    if (refusedAsFull(res, err)) return;
    next(err);
  }
};

// GET /api/quran/notes: every personal note, newest first
export const getNotes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json({ ok: true, notes: await quranNoteService.listNotes(req.user.uid) });
  } catch (err) {
    next(err);
  }
};

// PUT /api/quran/notes: write (or, with empty text, remove) the note on an āyah
export const saveNote = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { surah, ayah, text } = req.body as { surah: number; ayah: number; text: string };
    res.json({ ok: true, ...(await quranNoteService.saveNote(req.user.uid, surah, ayah, text)) });
  } catch (err) {
    next(err);
  }
};

export const getHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const days = Number(req.query.days) || 30;
    const today = typeof req.query.today === 'string' ? req.query.today : undefined;
    const history = await quranService.getHistory(req.user.uid, days, today);
    res.json({ ok: true, history });
  } catch (err) {
    next(err);
  }
};

// GET /api/quran/range?from=&to= — daily units + read/listen totals for a window
export const getRange = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const from = req.query.from as string;
    const to = req.query.to as string;
    const range = await quranService.getRange(req.user.uid, from, to);
    res.json({ ok: true, ...range });
  } catch (err) {
    next(err);
  }
};

export const getSummary = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const today = req.query['today'] as string | undefined;
    const summary = await quranService.getSummary(req.user.uid, today);
    res.json({ ok: true, ...summary });
  } catch (err) {
    next(err);
  }
};

export const setResume = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { surah, ayah, reach } = req.body as {
      surah: number;
      ayah: number;
      reach?: [number, number];
    };
    await quranService.setResume(req.user.uid, surah, ayah, reach);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

export const toggleDuaBookmark = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { duaId, saved } = req.body as { duaId: string; saved?: boolean };
    const savedDuas =
      saved === undefined
        ? await quranService.toggleDuaBookmark(req.user.uid, duaId)
        : await quranService.setDuaBookmark(req.user.uid, duaId, saved);
    res.json({ ok: true, savedDuas });
  } catch (err) {
    if (refusedAsFull(res, err)) return;
    next(err);
  }
};

export const startKhatam = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const profile = await quranService.startKhatam(req.user.uid);
    res.json({ ok: true, khatamStartedAt: profile.khatamStartedAt });
  } catch (err) {
    next(err);
  }
};

export const resetKhatam = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await quranService.resetKhatam(req.user.uid);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

export const resetReading = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await quranService.resetReading(req.user.uid, req.body?.today as string | undefined);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const profile = await quranService.updateProfile(
      req.user.uid,
      req.body as quranService.QuranProfileUpdate
    );
    res.json({ ok: true, profile });
  } catch (err) {
    next(err);
  }
};

export const deleteAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await quranService.deleteAllUserQuranData(req.user.uid);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};

// POST /api/quran/session — periodic upsert of the in-progress reading session
export const saveSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await quranService.saveReadingSession(
      req.user.uid,
      req.body as quranService.QuranSessionSavePayload
    );
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/quran/session-details — forget what past sessions held, keep their times
export const clearSessionDetails = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await quranService.clearSessionDetails(req.user.uid);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};

// GET /api/quran/sessions?date= — reading + listening sessions for a day
export const getSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const date = req.query.date as string;
    const sessions = await quranService.getReadingSessionsForDay(req.user.uid, date);
    res.json({ ok: true, sessions });
  } catch (err) {
    next(err);
  }
};

// GET /api/quran/time-of-day?days=&timezoneOffset= — when engagement happens
export const getTimeOfDay = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const days = req.query.days !== undefined ? Number(req.query.days) : undefined;
    const timezoneOffset =
      req.query.timezoneOffset !== undefined ? Number(req.query.timezoneOffset) : undefined;
    const hours = await quranService.getQuranTimeOfDayDistribution(
      req.user.uid,
      days,
      timezoneOffset
    );
    res.json({ ok: true, hours });
  } catch (err) {
    next(err);
  }
};

/**
 * Answers with content from Quran Foundation, or 503 with a code the app has its own words for.
 * The reason goes to the log only.
 */
const answerFromQf = async (
  what: 'mushaf' | 'recitation' | 'tafsir' | 'translation' | 'transliteration',
  find: () => Promise<object>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const found = await find();
    if (Buffer.isBuffer(found)) res.send(found);
    else res.json({ ok: true, ...found });
  } catch (err) {
    if (!(err instanceof QfUnavailableError)) {
      next(err);
      return;
    }
    console.warn(JSON.stringify({ tag: what, reason: err.reason }));
    res.status(503).json({
      ok: false,
      error: `This ${what} is not available right now`,
      code: `${what}_unavailable`,
    });
  }
};

// GET /api/quran/recitation?reciter=&surah= — where a surah's audio is
export const getRecitation = (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { reciter, surah } = req.query as unknown as { reciter: ReciterKey; surah: number };
  return answerFromQf('recitation', () => findRecitation(reciter, surah), res, next);
};

// GET /api/quran/tafsir?surah=&ayah=&editionId= — the whole tafsir of an āyah
export const getTafsir = (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { surah, ayah, editionId } = req.query as unknown as Record<
    'surah' | 'ayah' | 'editionId',
    number
  >;
  return answerFromQf('tafsir', () => findTafsir(surah, ayah, editionId), res, next);
};

// GET /api/quran/tafsir/editions — the tafsirs we offer
export const getTafsirEditions = (_req: Request, res: Response): void => {
  res.json({ ok: true, editions: listTafsirEditions() });
};

// GET /api/quran/transliteration?surah= — a surah in Latin letters, one line per āyah
export const getTransliteration = (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { surah } = req.query as unknown as { surah: number };
  return answerFromQf('transliteration', () => findTransliteration(surah), res, next);
};

// GET /api/quran/translation?id=&surah= — a surah in one of our Bangla translations
export const getTranslation = (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { id, surah } = req.query as unknown as { id: number; surah: number };
  return answerFromQf('translation', () => findTranslation(id, surah), res, next);
};

// GET /api/quran/mushaf/index — the first āyah that begins on each page
export const getMushafIndex = (_req: Request, res: Response, next: NextFunction): Promise<void> =>
  answerFromQf('mushaf', findMushafIndex, res, next);

// GET /api/quran/mushaf/page?page= — the lines of a page
export const getMushafPage = (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { page } = req.query as unknown as { page: number };
  return answerFromQf('mushaf', () => findMushafPage(page), res, next);
};

// GET /api/quran/mushaf/font?font=&page= — the font of a page
export const getMushafFont = (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { font, page } = req.query as unknown as { font: MushafFont; page: number };
  return answerFromQf(
    'mushaf',
    async () => {
      const file = await findMushafFont(font, page);
      // Vercel's own cache keeps it too, so Quran Foundation is asked for a page now and then
      // only. A month: they correct a font at times.
      res.set('Cache-Control', 'public, max-age=2592000, s-maxage=2592000');
      res.type('font/woff2');
      return file;
    },
    res,
    next
  );
};
