import { Router } from 'express';
import { requireAdminAuth } from '../middleware/auth.js';
import { searchHandler } from '../controllers/adminSearch.controller.js';

const router = Router();

// Any admin: the service looks only where this role and area may.
router.get('/', requireAdminAuth, searchHandler);

export default router;
