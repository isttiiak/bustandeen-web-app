import express, { Router } from 'express';
import {
  requireAuth,
  requireRecentAuth,
  requireAuthAllowUnverified,
  requireNotRevoked,
  requireAuthAllowClosed,
} from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as userController from '../controllers/user.controller.js';
import {
  updateUserSchema,
  linkGoogleSchema,
  unlinkGoogleSchema,
  setPrimaryEmailSchema,
  putPrefsSchema,
  importBackupSchema,
} from '../validation/user.schemas.js';
import { importLimiter, dataExportLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/me', requireAuth, userController.getUserHandler);
router.patch('/me', requireAuth, validate(updateUserSchema), userController.updateUserHandler);

// Cross-device app preferences (theme-like settings that used to be
// localStorage-only). GET returns every stored key; PUT merges newest-wins.
router.get('/prefs', requireAuth, userController.getPrefsHandler);
router.put('/prefs', requireAuth, validate(putPrefsSchema), userController.putPrefsHandler);

// Linked Google account management
router.post(
  '/link-google',
  requireAuth,
  requireNotRevoked,
  validate(linkGoogleSchema),
  userController.linkGoogleHandler
);
router.post(
  '/unlink-google',
  requireAuth,
  requireNotRevoked,
  validate(unlinkGoogleSchema),
  userController.unlinkGoogleHandler
);
router.patch(
  '/primary-email',
  requireAuth,
  requireNotRevoked,
  validate(setPrimaryEmailSchema),
  userController.setPrimaryEmailHandler
);

// GDPR: delete all user data + Firebase auth account. requireRecentAuth
// rejects a token whose original sign-in is more than a few minutes old —
// pairs with the re-auth prompt in Settings.tsx before this is ever called.
router.delete(
  '/me',
  requireAuthAllowUnverified,
  requireNotRevoked,
  requireRecentAuth,
  userController.deleteAccountHandler
);

// The website's own delete: closes the account now, deletes it after 30 days. A separate
// address, so that a request that arrives incomplete never deletes at once. The Android app
// still calls DELETE /me, and says so to the person: that one stays immediate.
router.post(
  '/me/close',
  requireAuth,
  requireNotRevoked,
  requireRecentAuth,
  userController.closeAccountHandler
);
router.post(
  '/me/reopen',
  requireAuthAllowClosed,
  requireNotRevoked,
  userController.reopenAccountHandler
);

// Backup file v3 (every domain + settings; also feeds the Excel report) and
// the merge-restore of that file
router.get(
  '/export',
  requireAuth,
  dataExportLimiter,
  requireNotRevoked,
  userController.exportAllHandler
);
// UID-keyed limiter after requireAuth — prevents backup-flood abuse
router.post(
  '/import',
  requireAuth,
  importLimiter,
  requireNotRevoked,
  // The one big body (20 MB decoded), read only now (audit P2-6); see app.ts.
  express.json({ limit: '20mb' }),
  validate(importBackupSchema),
  userController.importAllHandler
);

export default router;
