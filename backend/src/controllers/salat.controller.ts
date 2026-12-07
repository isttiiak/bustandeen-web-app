import { Request, Response, NextFunction } from 'express';
import * as salatService from '../services/salat.service.js';
import { runIdempotent } from '../middleware/idempotency.js';
import * as tahajjudService from '../services/tahajjud.service.js';
import * as salatDebtService from '../services/salatDebt.service.js';
import * as prayerDateSwitch from '../services/prayerDateSwitch.service.js';
import {
  PrayerId,
  PrayerStatus,
  PrayerLocation,
  NaflType,
  MissedReason,
  JamKind,
} from '../models/SalatLog.js';

/**
 * The day the missed-prayer sweep stops at. Clients send `openDay`, the earliest day whose
 * prayers are not over, when it is before `today` (no saved place: yesterday stays open
 * until noon). One that sends only `today` is swept up to it, as before.
 */
const sweepDay = (req: Request): string | undefined => {
  const today = req.query['today'] as string | undefined;
  const openDay = req.query['openDay'] as string | undefined;
  if (!openDay) return today;
  return today && today < openDay ? today : openDay;
};

/** The place's offset in minutes east of UTC; an app that does not send it gets UTC. */
const placeOffset = (req: Request): number => {
  const raw = Number(req.query['timezoneOffset']);
  return Number.isFinite(raw) ? raw : 0;
};

/** How many of today's five had begun: null when the app does not know (no place), undefined
 * for an app that does not say. */
const begunCount = (req: Request): number | null | undefined => {
  const raw = req.query['begun'];
  if (raw === undefined) return undefined;
  return raw === 'none' ? null : Number(raw);
};

/** The sweep every salat read starts with. The switch to prayer dates is marked first: if
 * that fails nothing is swept, and the next request tries again. */
async function catchUp(req: Request): Promise<void> {
  const today = req.query['today'] as string | undefined;
  if (req.query['prayerDates'] && today) {
    try {
      await prayerDateSwitch.noteSwitch(req.user.uid, today);
    } catch (err) {
      console.error('prayer date switch failed (will retry):', (err as Error).message);
      return;
    }
  }
  await salatDebtService.ensureCaughtUpOrLog(req.user.uid, sweepDay(req), today, begunCount(req));
}

export const getLog = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const date = req.query['date'] as string | undefined;
    await catchUp(req);
    const log = await salatService.getLogReadOnly(req.user.uid, date);
    res.json({ ok: true, log });
  } catch (err) {
    next(err);
  }
};

export const updatePrayer = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      prayer,
      status,
      date,
      location,
      tasbeeh,
      ayatulKursi,
      windowStart,
      windowEnd,
      missedReason,
      qasr,
      jam,
      prayedAt,
    } = req.body as {
      prayer: PrayerId;
      status: PrayerStatus;
      date?: string;
      location?: PrayerLocation;
      tasbeeh?: boolean;
      ayatulKursi?: boolean;
      windowStart?: string;
      windowEnd?: string;
      missedReason?: MissedReason;
      qasr?: boolean;
      jam?: JamKind | null;
      prayedAt?: string;
    };
    const log = await salatService.updatePrayerStatus(
      req.user.uid,
      prayer,
      status,
      date,
      location,
      tasbeeh,
      ayatulKursi,
      windowStart,
      windowEnd,
      missedReason,
      { qasr, jam },
      prayedAt
    );
    res.json({ ok: true, log });
  } catch (err) {
    next(err);
  }
};

export const updateNafl = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { completed, types, rakat, date, completedAt } = req.body as {
      completed: boolean;
      types: NaflType[];
      rakat: number;
      date?: string;
      completedAt?: string;
    };
    const log = await salatService.updateNafl(
      req.user.uid,
      completed,
      types,
      rakat,
      date,
      completedAt
    );
    res.json({ ok: true, log });
  } catch (err) {
    next(err);
  }
};

export const getTahajjud = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const night = String(req.query['night']);
    res.json({ ok: true, ...(await tahajjudService.getTahajjud(req.user.uid, night)) });
  } catch (err) {
    next(err);
  }
};

export const setTahajjud = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const b = req.body as tahajjudService.SetTahajjudInput;
    await tahajjudService.setTahajjud(req.user.uid, {
      night: String(b.night),
      done: b.done === true,
      rakat: Number(b.rakat),
      ...(b.at ? { at: String(b.at) } : {}),
      ...(b.date ? { date: String(b.date) } : {}),
    });
    res.json({ ok: true });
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
    const days = Number(req.query['days'] ?? 30);
    await catchUp(req);
    const today = req.query['today'] as string | undefined;
    const logs = await salatService.getSalatHistory(req.user.uid, days, today);
    res.json({ ok: true, logs });
  } catch (err) {
    next(err);
  }
};

export const getAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const days = Number(req.query['days'] ?? 30);
    const today = req.query['today'] as string | undefined;
    await catchUp(req);
    const User = (await import('../models/User.js')).default;
    const user = await User.findOne({ uid: req.user.uid })
      .select('salatResetDate createdAt')
      .lean();
    // Tracking began at account creation, or at the first log if that's
    // earlier (restored backups / back-dated entries) — see getSalatAnalytics.
    const SalatLog = (await import('../models/SalatLog.js')).default;
    const firstLog = await SalatLog.findOne({ userId: req.user.uid })
      .sort({ date: 1 })
      .select('date')
      .lean();
    const createdDate = user?.createdAt
      ? salatService.signUpDate(new Date(user.createdAt), placeOffset(req))
      : undefined;
    const trackingStart =
      createdDate && firstLog?.date
        ? createdDate < firstLog.date
          ? createdDate
          : firstLog.date
        : (firstLog?.date ?? createdDate);
    const analytics = await salatService.getSalatAnalytics(
      req.user.uid,
      days,
      today,
      user?.salatResetDate,
      trackingStart,
      req.query['until'] as string | undefined,
      sweepDay(req)
    );
    res.json({ ok: true, ...analytics });
  } catch (err) {
    next(err);
  }
};

export const getBounceBack = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const today = req.query['today'] as string | undefined;
    const bounceBack = await salatService.getBounceBack(req.user.uid, today);
    res.json({ ok: true, ...bounceBack });
  } catch (err) {
    next(err);
  }
};

export const resetSalat = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const today = req.body?.today as string | undefined;
    const note = (req.body?.note as string | undefined) ?? '';
    const resetDate = today ?? salatService.todayDateString();
    const User = (await import('../models/User.js')).default;
    await User.updateOne(
      { uid: req.user.uid },
      {
        $set: { salatResetDate: resetDate },
        $push: { salatResetHistory: { date: resetDate, note, resetAt: new Date() } },
      }
    );
    res.json({ ok: true, resetDate });
  } catch (err) {
    next(err);
  }
};

export const getJourney = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const today = (req.query['today'] as string | undefined) ?? salatService.todayDateString();
    const User = (await import('../models/User.js')).default;
    const user = await User.findOne({ uid: req.user.uid })
      .select('createdAt salatResetHistory')
      .lean();
    if (!user) {
      res.status(404).json({ ok: false, error: 'User not found' });
      return;
    }
    const phases = await salatService.getSalatJourney(
      req.user.uid,
      user.createdAt,
      (user.salatResetHistory ?? []).map((e) => ({ date: e.date, note: e.note ?? '' })),
      today,
      placeOffset(req),
      sweepDay(req)
    );
    res.json({ ok: true, phases });
  } catch (err) {
    next(err);
  }
};

export const getDebt = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await catchUp(req);
    const [debt, confirmDates, firstDay] = await Promise.all([
      salatDebtService.getDebtReadOnly(req.user.uid),
      prayerDateSwitch.datesToConfirm(req.user.uid, sweepDay(req)),
      salatDebtService.getFirstDay(req.user.uid),
    ]);
    res.json({ ok: true, ...debt, confirmDates, firstDay });
  } catch (err) {
    next(err);
  }
};

export const resetDebt = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const today = req.body?.today as string | undefined;
    const debt = await salatDebtService.resetDebt(req.user.uid, today);
    res.json({ ok: true, ...debt });
  } catch (err) {
    next(err);
  }
};

/** "Count kaza debt" on or off (WEB-04). */
export const setDebtCounting = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { on } = req.body as { on: boolean };
    // The first salat read of a new account may be this one (onboarding): its first day too.
    await catchUp(req);
    const debt = await salatDebtService.setCounting(req.user.uid, on, sweepDay(req));
    res.json({ ok: true, ...debt });
  } catch (err) {
    next(err);
  }
};

export const adjustDebt = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { prayer, delta, date, missedDate } = req.body as {
      prayer: PrayerId;
      delta: number;
      date?: string;
      missedDate?: string;
    };
    const body = await runIdempotent(res, async () => ({
      ok: true,
      ...(await salatDebtService.adjustDebt(req.user.uid, prayer, delta, date, missedDate)),
    }));
    res.json(body);
  } catch (err) {
    next(err);
  }
};

export const setDebt = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { prayer, count, date } = req.body as { prayer: PrayerId; count: number; date?: string };
    const debt = await salatDebtService.setDebt(req.user.uid, prayer, count, date);
    res.json({ ok: true, ...debt });
  } catch (err) {
    next(err);
  }
};

export const getDebtHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const days = Number(req.query['days'] ?? 30);
    const today = req.query['today'] as string | undefined;
    const until = req.query['until'] as string | undefined;
    const weeks = await salatDebtService.getDebtHistory(req.user.uid, days, today, until);
    res.json({ ok: true, weeks });
  } catch (err) {
    next(err);
  }
};

export const getDebtUnits = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const units = await salatDebtService.listOwedKazaUnits(req.user.uid);
    res.json({ ok: true, units });
  } catch (err) {
    next(err);
  }
};

export const getDebtInsights = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const insights = await salatDebtService.getKazaInsights(req.user.uid);
    res.json({ ok: true, ...insights });
  } catch (err) {
    next(err);
  }
};

export const deleteAllLogs = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await salatService.deleteAllUserSalatLogs(req.user.uid);
    res.json({ ok: true, deletedCount: result.deletedCount });
  } catch (err) {
    next(err);
  }
};
