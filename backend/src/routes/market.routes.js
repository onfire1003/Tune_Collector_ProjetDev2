import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getQuote, quickSell } from '../controllers/market.controller.js';

const router = Router();

router.get('/quote/:instanceId', requireAuth, getQuote);
router.post('/sell', requireAuth, quickSell);

export default router;
