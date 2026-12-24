import { Router } from 'express';
import {
  requireAdminAuth,
  requireAdminIdentity,
  requireAdminRecentAuth,
} from '../middleware/auth.js';
import {
  adminForgotEmailLimiter,
  adminForgotIpLimiter,
  adminInviteLimiter,
  adminMfaLimiter,
  adminPasswordChangedLimiter,
  adminSessionLimiter,
  adminSessionUidLimiter,
} from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  adminEmailChoicesSchema,
  acceptInviteSchema,
  adminForgotPasswordSchema,
  adminMfaCodeSchema,
  openInviteSchema,
  renameSelfSchema,
} from '../validation/adminAccount.schemas.js';
import {
  emailChoicesHandler,
  forgotPasswordHandler,
  ownAccountHandler,
  passwordChangedHandler,
  renameSelfHandler,
  sessionHandler,
  setEmailChoicesHandler,
  signOutEverywhereHandler,
} from '../controllers/adminAccount.controller.js';
import { acceptHandler, openHandler } from '../controllers/adminInvite.controller.js';
import {
  confirmEnrolmentHandler,
  removeOwnHandler,
  renewBackupCodesHandler,
  startEnrolmentHandler,
  verifyHandler,
} from '../controllers/adminMfa.controller.js';

const router = Router();

// Firebase sign-in itself happens client-side (a secondary Firebase app
// instance, isolated from the main app's own auth). This just confirms that
// identity is an active AdminAccount and reports which role it holds — the
// frontend calls it once right after sign-in.
// Also reports the second-factor state ('ok' / 'verify' / 'enroll'), so it
// runs before the MFA check.
router.get(
  '/session',
  adminSessionLimiter,
  requireAdminIdentity,
  adminSessionUidLimiter,
  sessionHandler
);

// Second factor (T1.4). The only other routes reachable without an MFA
// proof: they exist to get one. Enrolment needs a fresh password entry, so a
// long-lived stolen session can't attach its own authenticator.
router.post(
  '/mfa/enroll/start',
  requireAdminIdentity,
  adminMfaLimiter,
  requireAdminRecentAuth,
  startEnrolmentHandler
);
router.post(
  '/mfa/enroll/confirm',
  requireAdminIdentity,
  adminMfaLimiter,
  validate(adminMfaCodeSchema),
  confirmEnrolmentHandler
);
router.post(
  '/mfa/verify',
  requireAdminIdentity,
  adminMfaLimiter,
  validate(adminMfaCodeSchema),
  verifyHandler
);

// "My account" (N6): new backup codes and a new phone need a fresh password and
// a code. requireAdminAuth, so they never work before the second factor.
router.post(
  '/mfa/backup-codes',
  requireAdminAuth,
  adminMfaLimiter,
  requireAdminRecentAuth,
  validate(adminMfaCodeSchema),
  renewBackupCodesHandler
);
router.post(
  '/mfa/remove',
  requireAdminAuth,
  adminMfaLimiter,
  requireAdminRecentAuth,
  validate(adminMfaCodeSchema),
  removeOwnHandler
);
router.get('/account', requireAdminAuth, ownAccountHandler);
router.patch('/account', requireAdminAuth, validate(renameSelfSchema), renameSelfHandler);
router.post('/sign-out-everywhere', requireAdminAuth, signOutEverywhereHandler);

// After a password change in the panel (which needs a fresh sign-in anyway):
// every other sign-in of this admin stops working.
router.post(
  '/password-changed',
  requireAdminAuth,
  adminPasswordChangedLimiter,
  requireAdminRecentAuth,
  passwordChangedHandler
);

// Which emails about the panel this admin gets: always their own choice.
router.get('/email-choices', requireAdminAuth, emailChoicesHandler);
router.patch(
  '/email-choices',
  requireAdminAuth,
  validate(adminEmailChoicesSchema),
  setEmailChoicesHandler
);

// An invited Ansar has no sign-in yet: the token from their email opens these.
router.post('/invite/open', adminInviteLimiter, validate(openInviteSchema), openHandler);
router.post('/invite/accept', adminInviteLimiter, validate(acceptInviteSchema), acceptHandler);

// "Forgot password?" on the sign-in page: anyone can ask, so it answers the
// same for every address.
router.post(
  '/forgot-password',
  adminForgotIpLimiter,
  validate(adminForgotPasswordSchema),
  adminForgotEmailLimiter,
  forgotPasswordHandler
);

export default router;
