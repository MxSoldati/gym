import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getTodayWorkout } from '../services/workout.service';
import { AppError } from '../types/errors';

const todayQuerySchema = z.object({
  phase: z
    .enum(['strength', 'endurance', 'power'], {
      errorMap: () => ({
        message: 'La fase solicitada debe ser strength, endurance o power.',
      }),
    })
    .optional(),
});

export async function today(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Necesitás iniciar sesión para ver tu entrenamiento de hoy.', 401);
    }

    const parsed = todayQuerySchema.safeParse({
      phase: typeof req.query.phase === 'string' && req.query.phase.length > 0 ? req.query.phase : undefined,
    });

    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'El parámetro phase no es válido.',
      });
      return;
    }

    const workout = await getTodayWorkout(req.user.userId, parsed.data.phase);
    res.json(workout);
  } catch (error: unknown) {
    next(error);
  }
}
