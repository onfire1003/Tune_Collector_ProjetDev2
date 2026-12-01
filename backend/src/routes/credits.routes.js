import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getMyCredits } from '../controllers/credits.controller.js';

const router = Router();

// Lecture seule : volontairement aucune route POST/PUT/PATCH/DELETE
router.get('/', requireAuth, getMyCredits);

export default router;
