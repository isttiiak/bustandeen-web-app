import { Router } from 'express';
import {
  requireAdminAuth,
  requireAdminRecentAuth,
  requireDomain,
  requireServant,
} from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createUpdateEmailSchema } from '../validation/updateEmail.schemas.js';
import * as updateEmailController from '../controllers/updateEmail.controller.js';

const router = Router();

// The Servant and the 'general' Ansar, same as the in-app banner it sits
// beside (U8 S4): the audience lists users' names and emails. Always sent
// from ansar@bustandeen.com.
router.use(requireAdminAuth, requireDomain('general'));

router.get('/audience', updateEmailController.audienceHandler);
router.get('/', updateEmailController.listHandler);
// Only the Servant sends (owner decision D2); an Ansar's update is saved for
// them. Starting one to up to 2,000 people needs a recent password. The others
// do not: they only finish or stop what was started with one.
router.post(
  '/',
  requireAdminRecentAuth,
  validate(createUpdateEmailSchema),
  updateEmailController.createHandler
);
router.post('/:id/send', requireServant, requireAdminRecentAuth, updateEmailController.sendHandler);
router.get('/:id', updateEmailController.getHandler);
router.post('/:id/continue', updateEmailController.continueHandler);
router.post('/:id/pause', updateEmailController.pauseHandler);
router.post('/:id/resume', requireServant, updateEmailController.resumeHandler);
router.post('/:id/cancel', updateEmailController.cancelHandler);
router.post('/:id/retry-failed', requireServant, updateEmailController.retryHandler);

export default router;
