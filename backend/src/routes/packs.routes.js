/*
-----------------------------------------------------------------------------------------------------------------------
file name           :   packs.routes.js
author              :   Roux Loïc
creation date       :   15.12.2026
modification date   :   15.12.2026
-----------------------------------------------------------------------------------------------------------------------
*/
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getMyPacks, openMyPack } from '../controllers/packs.controller.js';

const router = Router();

// Le joueur vient toujours de la session, jamais du client
router.get('/me', requireAuth, getMyPacks);
router.post('/me/open', requireAuth, openMyPack);

export default router;
