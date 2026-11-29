import { Router } from 'express';
import { requireAdminAuth, requireDomain } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  referenceCheckIdSchema,
  saveReferenceCheckSchema,
} from '../validation/referenceCheck.schemas.js';
import * as referenceCheckController from '../controllers/referenceCheck.controller.js';

const router = Router();

// A mark tells the public that a reference was checked by a person or a
// scholar. The Servant and the 'general' Ansar set it (the sadaqah Ansar stays
// out). Every save and clear is audit-logged with who did it.
router.use(requireAdminAuth, requireDomain('general'));

router.get('/checks', referenceCheckController.listAdminHandler);
router.put('/checks', validate(saveReferenceCheckSchema), referenceCheckController.saveHandler);
router.delete(
  '/checks/:refId',
  validate(referenceCheckIdSchema),
  referenceCheckController.clearHandler
);

export default router;
