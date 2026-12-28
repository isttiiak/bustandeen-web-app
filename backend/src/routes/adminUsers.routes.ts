import { Router } from 'express';
import {
  requireAdminAuth,
  requireAdminPublishAuth,
  requireAdminRecentAuth,
  requireServant,
} from '../middleware/auth.js';
import * as adminUsersController from '../controllers/adminUsers.controller.js';
import { validate } from '../middleware/validate.js';
import {
  adminUserDeleteLaterSchema,
  adminUserReasonSchema,
  adminUserEmailSchema,
  adminUserParamSchema,
  welcomeBackfillSchema,
} from '../validation/adminUsers.schemas.js';

const router = Router();

// Owner-only — sending a batch of real emails to real users is exactly the
// kind of "bulk/override" action reserved for istiak@bustandeen.com.
router.use(requireAdminAuth, requireServant);

router.get('/', adminUsersController.listHandler);
router.get('/countries', adminUsersController.countriesHandler);
router.get('/welcome-backfill', adminUsersController.welcomeBackfillStatusHandler);
router.post(
  '/welcome-backfill',
  requireAdminPublishAuth,
  validate(welcomeBackfillSchema),
  adminUsersController.welcomeBackfillSendHandler
);
router.get('/:uid', validate(adminUserParamSchema), adminUsersController.detailHandler);
router.get('/:uid/timeline', validate(adminUserParamSchema), adminUsersController.timelineHandler);
router.get('/:uid/welcome-draft', adminUsersController.welcomeDraftHandler);
router.post(
  '/:uid/welcome-send',
  requireAdminPublishAuth,
  validate(adminUserEmailSchema),
  adminUsersController.welcomeSendHandler
);
router.get('/:uid/reengagement-draft', adminUsersController.reengagementDraftHandler);
router.post(
  '/:uid/reengagement-send',
  requireAdminPublishAuth,
  validate(adminUserEmailSchema),
  adminUsersController.reengagementSendHandler
);
router.post(
  '/:uid/custom-email',
  requireAdminPublishAuth,
  validate(adminUserEmailSchema),
  adminUsersController.customEmailSendHandler
);
router.post(
  '/:uid/disable',
  requireAdminRecentAuth,
  validate(adminUserReasonSchema),
  adminUsersController.disableHandler
);
router.post('/:uid/enable', adminUsersController.enableHandler);
router.post(
  '/:uid/delete-later',
  requireAdminRecentAuth,
  validate(adminUserDeleteLaterSchema),
  adminUsersController.deleteUserLaterHandler
);
router.post('/:uid/keep', validate(adminUserParamSchema), adminUsersController.keepUserHandler);
// Single-UID only, explicit confirm required client-side — no bulk-delete
// variant, per TODO-v3.md's explicit note.
router.delete(
  '/:uid',
  requireAdminRecentAuth,
  validate(adminUserReasonSchema),
  adminUsersController.deleteUserHandler
);

export default router;
