import { Request, Response, NextFunction } from 'express';
import * as quranService from '../services/quran.service.js';
import * as quranNoteService from '../services/quranNote.service.js';
import {
  getRecitation as findRecitation,
  RecitationUnavailableError,
  type ReciterKey,
} from '../services/recitation.service.js';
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

// GET /api/quran/recitation?reciter=&surah= — where a surah's audio is (Quran Foundation)
export const getRecitation = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { reciter, surah } = req.query as unknown as { reciter: ReciterKey; surah: number };
    res.json({ ok: true, ...(await findRecitation(reciter, surah)) });
  } catch (err) {
    if (!(err instanceof RecitationUnavailableError)) {
      next(err);
      return;
    }
    console.warn(JSON.stringify({ tag: 'recitation', reason: err.reason }));
    res.status(503).json({ ok: false, error: err.message, code: err.code });
  }
};

// GET /api/quran/tafsir?surah=&ayah=&editionId= — authentic tafsir (quran.com)
export const getTafsir = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const surah = Number(req.query.surah);
    const ayah = Number(req.query.ayah);
    const editionId = Number(req.query.editionId);
    const result = await quranService.getTafsir(surah, ayah, editionId);
    res.json({ ok: true, ...result });
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status) {
      res.status(status).json({ ok: false, error: (err as Error).message });
      return;
    }
    next(err);
  }
};
