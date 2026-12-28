import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';

/**
 * Vercel Cron calls each job with `Authorization: Bearer <CRON_SECRET>` once
 * the CRON_SECRET env var is set on the project. Anyone else gets 401, and
 * without the variable every cron route refuses (fails closed), so a job can
 * never be triggered by a stranger.
 */
const requireSecret =
  (name: 'CRON_SECRET' | 'BACKUP_REPORT_KEY', missing: string) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const secret = process.env[name];
    if (!secret) {
      res.status(503).json({ ok: false, error: missing });
      return;
    }
    const got = Buffer.from(req.get('authorization') ?? '');
    const want = Buffer.from(`Bearer ${secret}`);
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) {
      res.status(401).json({ ok: false, error: 'Unauthorized' });
      return;
    }
    next();
  };

export const requireCronSecret = requireSecret('CRON_SECRET', 'Cron is not configured');

/** The backup workflow has a key of its own: it lives in another repo, and
 *  CRON_SECRET there could start every job. This one only reports a result. */
export const requireBackupKey = requireSecret(
  'BACKUP_REPORT_KEY',
  'Backup reports are not configured'
);
