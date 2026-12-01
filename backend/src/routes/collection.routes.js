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
    getMyCollection
} from '../controllers/collection.controller.js';

const router = Router();

// Toutes les routes utilisent le joueur présent dans la session, jamais un id envoyé par le client.
router.get('/me', requireAuth, getMyCollection);
router.post('/me/cards', requireAuth, addCardToMyCollection);

export default router;
