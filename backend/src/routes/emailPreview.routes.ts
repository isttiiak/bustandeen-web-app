import { Router } from 'express';
import { requireAdminAuth, requireDomain } from '../middleware/auth.js';
import { adminTestEmailLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { emailPreviewSchema } from '../validation/emailPreview.schemas.js';
import * as emailPreviewController from '../controllers/emailPreview.controller.js';

const router = Router();

router.use(requireAdminAuth, requireDomain('general'));

// POST, so the text of the email is never part of an address.
const checked = [validate(emailPreviewSchema), emailPreviewController.requireSenderOfKind];
router.post('/', ...checked, emailPreviewController.previewHandler);
router.post('/test', ...checked, adminTestEmailLimiter, emailPreviewController.testHandler);

export default router;
