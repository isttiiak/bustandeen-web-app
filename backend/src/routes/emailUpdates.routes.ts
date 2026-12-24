import express, { Router } from 'express';
import { emailUpdatesLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { emailUpdatesSchema, oneClickSchema } from '../validation/emailUpdates.schemas.js';
import * as emailUpdatesController from '../controllers/emailUpdates.controller.js';

const router = Router();

// Public: the signed token in the email is the permission, and it can only
// turn update emails off or on for the one account it names. POST only, so a
// scanner that opens links never unsubscribes anyone.
router.use(emailUpdatesLimiter);
router.post('/unsubscribe', validate(oneClickSchema), emailUpdatesController.oneClickHandler);
router.post(
  '/updates',
  express.json({ limit: '2kb' }),
  validate(emailUpdatesSchema),
  emailUpdatesController.pageHandler
);

export default router;
