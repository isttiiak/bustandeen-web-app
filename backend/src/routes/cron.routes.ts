import { Router } from 'express';
import { requireBackupKey, requireCronSecret } from '../middleware/cronAuth.js';
import { validate } from '../middleware/validate.js';
import { backupReportSchema } from '../validation/backupReport.schemas.js';
import * as cronController from '../controllers/cron.controller.js';

// Vercel Cron jobs (schedules in /vercel.json "crons"). Vercel calls them with
// GET and the CRON_SECRET bearer; nobody else can.
const router = Router();

// Not a Vercel job: the backup runs in a private GitHub repo and reports here.
router.post(
  '/backup-report',
  requireBackupKey,
  validate(backupReportSchema),
  cronController.backupReportHandler
);

router.use(requireCronSecret);

router.get('/rebuild', cronController.rebuildHandler);
router.get('/email-check', cronController.emailCheckHandler);
router.get('/admin-morning', cronController.adminMorningHandler);
router.get('/moon-evening', cronController.moonEveningHandler);
router.get('/moon-night', cronController.moonNightHandler);
router.get('/update-emails', cronController.updateEmailsHandler);
router.get('/quran-texts', cronController.quranTextsHandler);
router.get('/account-deletions', cronController.accountDeletionsHandler);

export default router;
