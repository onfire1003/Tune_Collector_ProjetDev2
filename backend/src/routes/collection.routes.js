/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   collection.routes.js
author              :   Joel Cunha Faria
creation date       :   01.12.2026
modification date   :   01.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
    addCardToMyCollection,
    getMyCardDetails,
    getMyCollection
} from '../controllers/collection.controller.js';
import { getCardInstance } from '../controllers/profile.controller.js';

const router = Router();

// Toutes les routes utilisent le joueur présent dans la session, jamais un id envoyé par le client.
router.get('/me', requireAuth, getMyCollection);
router.post('/me/cards', requireAuth, addCardToMyCollection);
router.get('/me/cards/:id', requireAuth, getMyCardDetails);
// Détail public d'un exemplaire (vitrines, collections des autres joueurs)
router.get('/cards/:id', requireAuth, getCardInstance);

export default router;
