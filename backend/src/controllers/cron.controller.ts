import { Request, Response, NextFunction } from 'express';
import * as cronService from '../services/cron.service.js';
import { runAdminMorning } from '../services/adminMorning.service.js';
import { sendWaitingCampaigns } from '../services/updateEmail.service.js';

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
