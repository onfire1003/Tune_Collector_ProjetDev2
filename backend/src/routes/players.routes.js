import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
    getLeaderboard, getPlayerCollection, getPlayerProfile, listPlayers
} from '../controllers/profile.controller.js';

const router = Router();

router.get('/', requireAuth, listPlayers);
router.get('/leaderboard', requireAuth, getLeaderboard);
router.get('/:id', requireAuth, getPlayerProfile);
router.get('/:id/collection', requireAuth, getPlayerCollection);

export default router;
