import { Router } from 'express';
import { requireAdminAuth, requireDomain, requireServant } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createReplyTemplateSchema,
  replyTemplateIdSchema,
  updateReplyTemplateSchema,
} from '../validation/replyTemplate.schemas.js';
import * as replyTemplateController from '../controllers/replyTemplate.controller.js';

const router = Router();

// Saved replies for the feedback inbox, so the same people as the inbox: the
// Servant and the 'general' Ansar. Deleting is the Servant's, as it is there.
router.use(requireAdminAuth, requireDomain('general'));

router.get('/', replyTemplateController.listHandler);
router.post('/', validate(createReplyTemplateSchema), replyTemplateController.createHandler);
router.put('/:id', validate(updateReplyTemplateSchema), replyTemplateController.updateHandler);
router.delete(
  '/:id',
  requireServant,
  validate(replyTemplateIdSchema),
  replyTemplateController.deleteHandler
);

export default router;
