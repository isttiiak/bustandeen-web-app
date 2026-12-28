import { Request, Response, NextFunction } from 'express';
import type { CronJob } from '../services/cron.service.js';
import * as healthService from '../services/health.service.js';

/** GET /api/health/deep (LT-3): 200 when MongoDB answers, else 503, so an
 *  uptime monitor set to "URL becomes unavailable" alerts on a database outage. */
export const deepHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const db = await healthService.checkDatabase();
    res.setHeader('Cache-Control', 'no-store');
    res.status(db.ok ? 200 : 503).json({
      ok: db.ok,
      database: db.ok ? 'up' : 'down',
      latencyMs: db.latencyMs,
    });
  } catch (err) {
    next(err);
  }
};

const jobHandler =
  (job: CronJob) =>
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const health = await healthService.jobHealth(job);
      res.setHeader('Cache-Control', 'no-store');
      res.status(health.state === 'ok' ? 200 : 503).json({ ok: health.state === 'ok', ...health });
    } catch (err) {
      next(err);
    }
  };

/** GET /api/health/email (LT-2): 200 when today's SMTP login check passed,
 *  else 503 (failed, stale or never run), for a status-page monitor. */
export const emailHandler = jobHandler('email-check');

/** GET /api/health/alerts (NL2): the same for the morning job that emails the
 *  Servant about everything else. */
export const alertsHandler = jobHandler('admin-morning');
