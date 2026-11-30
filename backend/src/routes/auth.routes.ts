import { Router } from 'express';
import { changePhase, login, me } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/login', login);
router.get('/me', requireAuth, me);
router.patch('/phase', requireAuth, changePhase);

export default router;
