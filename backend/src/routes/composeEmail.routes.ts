import { Router } from 'express';
import { requireAdminAuth, requireAdminPublishAuth, requireServant } from '../middleware/auth.js';
import { composeEmailLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { composeEmailSchema } from '../validation/composeEmail.schemas.js';
import * as composeEmailController from '../controllers/composeEmail.controller.js';

const router = Router();

// Servant-only free-form send — always from istiak@bustandeen.com, see
// composeEmail.service.ts for why this isn't domain-gated like other admin
// email actions.
router.use(requireAdminAuth, requireServant);

router.post(
  '/send',
  requireAdminPublishAuth,
  validate(composeEmailSchema),
  composeEmailLimiter,
  composeEmailController.sendHandler
);

export default router;
