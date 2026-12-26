import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idempotent } from '../middleware/idempotency.js';
import {
  updatePrayerSchema,
  updateNaflSchema,
  setNaflDaySchema,
  getNaflDaysSchema,
  getTahajjudSchema,
  setTahajjudSchema,
  getSalatLogSchema,
  getSalatDebtSchema,
  getSalatJourneySchema,
  salatHistorySchema,
  adjustSalatDebtSchema,
  setSalatDebtSchema,
  resetSalatDebtSchema,
  getAutoMarkSchema,
  setAutoMarkSchema,
  answerCheckInSchema,
  setSalatDebtCountingSchema,
  salatDebtHistorySchema,
  resetSalatSchema,
  salatBounceBackSchema,
} from '../validation/salat.schemas.js';
import * as salatController from '../controllers/salat.controller.js';

const router = Router();

// GET /api/salat          — today's log (or ?date=YYYY-MM-DD)
router.get('/', requireAuth, validate(getSalatLogSchema), salatController.getLog);

// PATCH /api/salat/prayer — update a single fard prayer
router.patch('/prayer', requireAuth, validate(updatePrayerSchema), salatController.updatePrayer);

// PATCH /api/salat/nafl   — update nafl prayer entry
router.patch('/nafl', requireAuth, validate(updateNaflSchema), salatController.updateNafl);

// The nafl of a Hijri day (Maghrib to Maghrib), for the Ramadan page: set one day, read a range
router.put(
  '/nafl/day',
  requireAuth,
  validate(setNaflDaySchema),
  idempotent(),
  salatController.setNaflDay
);
router.get('/nafl/days', requireAuth, validate(getNaflDaysSchema), salatController.getNaflDays);

// GET /api/salat/history
router.get('/tahajjud', requireAuth, validate(getTahajjudSchema), salatController.getTahajjud);
router.put('/tahajjud', requireAuth, validate(setTahajjudSchema), salatController.setTahajjud);

router.get('/history', requireAuth, validate(salatHistorySchema), salatController.getHistory);

// GET /api/salat/analytics
router.get('/analytics', requireAuth, validate(salatHistorySchema), salatController.getAnalytics);

// GET /api/salat/bounce-back — how often a full day follows a day with a missed prayer
router.get(
  '/bounce-back',
  requireAuth,
  validate(salatBounceBackSchema),
  salatController.getBounceBack
);

// "Auto-mark prayers": the setting (with its waiting check-in), a change, and the answer
router.get('/auto-mark', requireAuth, validate(getAutoMarkSchema), salatController.getAutoMark);
router.put('/auto-mark', requireAuth, validate(setAutoMarkSchema), salatController.setAutoMark);
router.post(
  '/auto-mark/check-in',
  requireAuth,
  validate(answerCheckInSchema),
  salatController.answerCheckIn
);

// GET /api/salat/debt — kaza (missed-prayer) debt per prayer
router.get('/debt', requireAuth, validate(getSalatDebtSchema), salatController.getDebt);
// PATCH /api/salat/debt/adjust — +/- one prayer's owed count (e.g. "paid one back")
router.patch(
  '/debt/adjust',
  requireAuth,
  validate(adjustSalatDebtSchema),
  idempotent(),
  salatController.adjustDebt
);
// PATCH /api/salat/debt/set — absolute set (initial estimate from before tracking)
router.patch('/debt/set', requireAuth, validate(setSalatDebtSchema), salatController.setDebt);
// POST /api/salat/debt/reset — zero the running debt and start counting fresh from today
router.post('/debt/reset', requireAuth, validate(resetSalatDebtSchema), salatController.resetDebt);
// PUT /api/salat/debt/counting — "Count kaza debt" on/off (WEB-04)
router.put(
  '/debt/counting',
  requireAuth,
  validate(setSalatDebtCountingSchema),
  salatController.setDebtCounting
);
// GET /api/salat/debt/history — weekly accumulation-vs-payback buckets for the chart
router.get(
  '/debt/history',
  requireAuth,
  validate(salatDebtHistorySchema),
  salatController.getDebtHistory
);
// GET /api/salat/debt/insights — derived from the itemized kaza ledger (oldest
// owed, average payoff time) — see KazaUnit's doc comment
router.get('/debt/insights', requireAuth, salatController.getDebtInsights);
// GET /api/salat/debt/units — itemized still-owed missed prayers, newest first
router.get('/debt/units', requireAuth, salatController.getDebtUnits);

// GET /api/salat/journey — full history of phases (account creation → each reset → today)
router.get('/journey', requireAuth, validate(getSalatJourneySchema), salatController.getJourney);
// POST /api/salat/reset — start fresh without deleting history
router.post('/reset', requireAuth, validate(resetSalatSchema), salatController.resetSalat);
// DELETE /api/salat/all — delete all salat logs for the authenticated user
router.delete('/all', requireAuth, salatController.deleteAllLogs);

export default router;
