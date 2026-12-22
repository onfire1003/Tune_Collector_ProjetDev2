import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getMyHistory } from '../controllers/market.controller.js';

const router = Router();

router.get('/me', requireAuth, getMyHistory);

export default router;
