import { Router } from 'express';
import * as appConfigController from '../controllers/appConfig.controller.js';

const router = Router();

// GET /api/app/config: which native app builds are still supported (public)
router.get('/config', appConfigController.getHandler);

export default router;
