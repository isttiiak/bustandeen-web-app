import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { donationIdParamSchema, submitDonationSchema } from '../validation/sadaqah.schemas.js';
import {
  ownReceiptLimiter,
  sadaqahSubmitLimiter,
  sadaqahVerifyLimiter,
} from '../middleware/rateLimiter.js';
import * as sadaqahController from '../controllers/sadaqah.controller.js';

const router = Router();

// Public: guests and signed-in users can both donate — no requireAuth.
router.post(
  '/submit',
  sadaqahSubmitLimiter,
  validate(submitDonationSchema),
  sadaqahController.submitHandler
);

// A signed-in donor's own history (only what they chose to keep).
router.get('/mine', requireAuth, sadaqahController.listMineHandler);
router.get(
  '/mine/:id/receipt',
  requireAuth,
  ownReceiptLimiter,
  validate(donationIdParamSchema),
  sadaqahController.myReceiptHandler
);
router.delete(
  '/mine/:id',
  requireAuth,
  validate(donationIdParamSchema),
  sadaqahController.removeMineHandler
);

router.get('/verify/:id', sadaqahVerifyLimiter, sadaqahController.verifyReceiptHandler);
router.get('/stats', sadaqahController.getStatsHandler);
router.get('/config', sadaqahController.getConfigHandler);

export default router;
