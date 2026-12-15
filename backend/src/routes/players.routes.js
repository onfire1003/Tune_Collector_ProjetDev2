/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   players.routes.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getPlayers, addFriend, acceptFriend, deleteFriend } from '../controllers/players.controller.js';

const router = Router();

// Le joueur qui agit vient toujours de la session ; :id est l'autre joueur
router.get('/', requireAuth, getPlayers);
router.post('/:id/friend', requireAuth, addFriend);
router.post('/:id/friend/accept', requireAuth, acceptFriend);
router.delete('/:id/friend', requireAuth, deleteFriend);

export default router;
