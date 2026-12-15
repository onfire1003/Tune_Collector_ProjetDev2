import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { createAuction, getAuction, listAuctions, placeBid } from '../controllers/auctions.controller.js';

const router = Router();

// faut être connecté pour tout
router.get('/', requireAuth, listAuctions);
router.get('/:id', requireAuth, getAuction);
router.post('/', requireAuth, createAuction);
router.post('/:id/bids', requireAuth, placeBid);

export default router;
