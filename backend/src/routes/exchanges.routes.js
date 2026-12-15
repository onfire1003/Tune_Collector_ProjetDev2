import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
    createExchange,
    getMyExchanges,
    getPlayerCollection,
    getPlayers
} from '../controllers/exchanges.controller.js';

const router = Router();

// Le joueur est lu dans la session, jamais dans l'URL ou le corps de la requête.
router.get('/me', requireAuth, getMyExchanges);
router.get('/players', requireAuth, getPlayers);
router.get('/players/:playerId/collection', requireAuth, getPlayerCollection);
router.post('/', requireAuth, createExchange);

export default router;