import { Request, Response, NextFunction } from 'express';
import * as adminUsersService from '../services/adminUsers.service.js';
import { getUserTimeline } from '../services/adminTimeline.service.js';
import { logUserView } from '../services/adminAudit.service.js';
import { adminSearch, queryDate, queryText } from '../utils/adminSearch.js';
import { audit, isoDate } from '../utils/audit.js';
import { handleServiceError } from '../utils/httpError.js';

const SHOWS: adminUsersService.UserListShow[] = [
  'all',
  'disabled',
  'closed',
  'staff',
  'neverWelcomed',
];
const GENDERS: adminUsersService.UserListGender[] = ['brother', 'sister', 'notSet'];
const INACTIVE_DAYS = [30, 60, 90];

const paramString = (v: string | string[] | undefined): string =>
  (Array.isArray(v) ? v[0] : v) ?? '';

export const listHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const q = req.query;
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 25));
    const result = await adminUsersService.listUsers(
      {
        search: adminSearch(req),
        show: SHOWS.find((v) => v === q.show),
        gender: GENDERS.find((v) => v === q.gender),
        country: queryText(q.country),
        joinedFrom: queryDate(q.joinedFrom),
        joinedBefore: queryDate(q.joinedBefore),
        inactiveDays: INACTIVE_DAYS.find((d) => String(d) === q.inactiveDays),
      },
      page,
      limit,
      q.sort === 'inactive' ? 'inactive' : 'newest'
    );
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const countriesHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, countries: await adminUsersService.listUserCountries() });
  } catch (err) {
    next(err);
  }
};

export const timelineHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, events: await getUserTimeline(paramString(req.params.uid)) });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const welcomeBackfillStatusHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const missing = await adminUsersService.countMissingWelcomeEmail();
    res.json({ ok: true, missing });
  } catch (err) {
    next(err);
  }
};

export const welcomeBackfillSendHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // welcomeBackfillSchema already capped it at WELCOME_BACKFILL_MAX.
    const limit = (req.body as { limit?: number } | undefined)?.limit;
    const result = await adminUsersService.sendWelcomeBackfill(limit);
    await audit(req, 'user.welcomeBackfill', 'User', 'batch', {
      sent: result.sent,
      failed: result.failed,
      remaining: result.remaining,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const detailHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await adminUsersService.getUserDetail(paramString(req.params.uid));
    await logUserView(req.admin!, user.uid);
    res.json({ ok: true, user });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const welcomeDraftHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const draft = await adminUsersService.getWelcomeDraft(paramString(req.params.uid));
    res.json({ ok: true, ...draft });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const welcomeSendHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    const { subject, body } = req.body as { subject: string; body: string };
    await adminUsersService.sendWelcomeEmailEdited(uid, subject, body);
    await audit(req, 'user.resendWelcome', 'User', uid);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const customEmailSendHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    const { subject, body } = req.body as { subject: string; body: string };
    await adminUsersService.sendCustomEmail(uid, subject, body);
    await audit(req, 'user.customEmail', 'User', uid);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const reengagementDraftHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const draft = await adminUsersService.getReengagementDraft(paramString(req.params.uid));
    res.json({ ok: true, ...draft });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const reengagementSendHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    const { subject, body } = req.body as { subject: string; body: string };
    await adminUsersService.sendReengagementEmail(uid, subject, body);
    await audit(req, 'user.reengagementEmail', 'User', uid);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const disableHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    const { reason } = req.body as { reason?: string };
    await adminUsersService.disableUser(uid, reason);
    await audit(req, 'user.disable', 'User', uid, reason ? { reason } : undefined);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const enableHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    await adminUsersService.enableUser(uid);
    await audit(req, 'user.enable', 'User', uid);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

/** Closes the account now; the daily job deletes it when the wait is over. */
export const deleteUserLaterHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    const { days, reason } = req.body as { days: number; reason?: string };
    const deleteAfter = await adminUsersService.deleteUserLater(uid, days);
    await audit(req, 'user.deleteLater', 'User', uid, { days, ...(reason ? { reason } : {}) });
    res.json({ ok: true, deleteAfter });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const keepUserHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    await adminUsersService.keepUser(uid);
    await audit(req, 'user.keep', 'User', uid);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const deleteUserHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const uid = paramString(req.params.uid);
    const { reason } = (req.body ?? {}) as { reason?: string };
    const { joined } = await adminUsersService.deleteUserByAdmin(uid);
    // Not the email: what the person asked to have deleted stays deleted.
    await audit(req, 'user.delete', 'User', uid, {
      joined: isoDate(joined),
      ...(reason ? { reason } : {}),
    });
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
