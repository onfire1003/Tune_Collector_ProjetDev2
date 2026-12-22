import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { listEvents, openEventPack } from '../controllers/events.controller.js';

const router = Router();

router.get('/', requireAuth, listEvents);
router.post('/:id/open', requireAuth, openEventPack);

export default router;
