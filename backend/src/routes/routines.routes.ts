import { Router } from 'express';
import {
  addRoutineDay,
  listRoutines,
  updateRoutineDayExercises,
} from '../controllers/routines.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', listRoutines);
router.post('/days', addRoutineDay);
router.put('/days/:id/exercises', updateRoutineDayExercises);

export default router;
