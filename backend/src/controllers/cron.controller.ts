import { Request, Response, NextFunction } from 'express';
import { recordBackup } from '../services/backupReport.service.js';
import * as cronService from '../services/cron.service.js';
import { runAdminMorning } from '../services/adminMorning.service.js';
import { runMoonReminder } from '../services/moonReminder.service.js';
import { sendWaitingCampaigns } from '../services/updateEmail.service.js';
import { deleteDueAccounts } from '../services/accountDeletion.service.js';
import { syncQuranTexts } from '../services/quranSync.service.js';

/** GET /api/cron/email-check (Vercel Cron, daily). 502 when a sender fails. */
export const emailCheckHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await cronService.checkEmailSenders();
    await cronService.recordCronRun('email-check', result);
    res.status(result.ok ? 200 : 502).json({ ok: result.ok, detail: result.detail });
  } catch (err) {
    next(err);
  }
};

/** GET /api/cron/rebuild (Vercel Cron, monthly). A failed run answers 502 so
 *  it shows as failed in Vercel's cron list too. */
export const rebuildHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await cronService.triggerRebuild();
    await cronService.recordCronRun('rebuild', result);
    res.status(result.ok ? 200 : 502).json({ ok: result.ok, detail: result.detail });
  } catch (err) {
    next(err);
  }
};

/** GET /api/cron/admin-morning (Vercel Cron, daily at 08:00 in Bangladesh).
 *  502 when an email to an admin could not be sent. */
export const adminMorningHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await runAdminMorning();
    await cronService.recordCronRun('admin-morning', result);
    res.status(result.ok ? 200 : 502).json({ ok: result.ok, detail: result.detail });
  } catch (err) {
    await cronService.recordCronRun('admin-morning', { ok: false, detail: 'It stopped halfway' });
    next(err);
  }
};

const moonReminderHandler =
  (slot: 'evening' | 'night') =>
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await runMoonReminder(slot);
      await cronService.recordCronRun(`moon-${slot}`, result);
      res.status(result.ok ? 200 : 502).json({ ok: result.ok, detail: result.detail });
    } catch (err) {
      await cronService.recordCronRun(`moon-${slot}`, { ok: false, detail: 'It stopped halfway' });
      next(err);
    }
  };

/** GET /api/cron/moon-evening and /moon-night (Vercel Cron, daily at 19:00 and
 *  21:00 in Bangladesh; Vercel calls at any minute within the hour). They email
 *  only around the 29th of a Hijri month. 502 when an email could not be sent. */
export const moonEveningHandler = moonReminderHandler('evening');
export const moonNightHandler = moonReminderHandler('night');

/** GET /api/cron/update-emails (Vercel Cron, daily at 10:00 in Bangladesh):
 *  finishes update emails whose sending stopped. Daily is the most the Hobby
 *  plan allows; a more frequent schedule makes the deployment fail. */
export const updateEmailsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { continued, left } = await sendWaitingCampaigns();
    const detail = `${continued} update emails continued, ${left} not finished yet`;
    await cronService.recordCronRun('update-emails', { ok: true, detail });
    res.json({ ok: true, detail });
  } catch (err) {
    await cronService.recordCronRun('update-emails', { ok: false, detail: 'It stopped halfway' });
    next(err);
  }
};

/** GET /api/cron/quran-texts (Vercel Cron, daily): brings our copy of Quran Foundation's texts
 *  up to date. 502 when a text is missing or has not been synced for more than a day. */
export const quranTextsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await syncQuranTexts();
    await cronService.recordCronRun('quran-texts', result);
    res.status(result.ok ? 200 : 502).json({ ok: result.ok, detail: result.detail });
  } catch (err) {
    await cronService.recordCronRun('quran-texts', { ok: false, detail: 'It stopped halfway' });
    next(err);
  }
};

/** GET /api/cron/account-deletions (Vercel Cron, daily): deletes the closed accounts whose
 *  day has come. 502 when one could not be deleted. */
export const accountDeletionsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await deleteDueAccounts();
    await cronService.recordCronRun('account-deletions', result);
    res.status(result.ok ? 200 : 502).json({ ok: result.ok, detail: result.detail });
  } catch (err) {
    await cronService.recordCronRun('account-deletions', {
      ok: false,
      detail: 'It stopped halfway',
    });
    next(err);
  }
};

/** POST /api/cron/backup-report: how the daily backup went (ops/backup/report.sh). */
export const backupReportHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { detail } = await recordBackup(req.body);
    res.json({ ok: true, detail });
  } catch (err) {
    next(err);
  }
};
