import { Router } from 'express';
import { today } from '../controllers/workout.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/today', today);

export default router;
