import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  createRoutineDay,
  getUserRoutinesGroupedByPhase,
  replaceRoutineDayExercises,
} from '../services/routines.service';
import { AppError } from '../types/errors';

const createDaySchema = z.object({
  phase: z.enum(['strength', 'endurance', 'power'], {
    errorMap: () => ({
      message: 'La fase debe ser strength, endurance o power.',
    }),
  }),
  name: z
    .string({
      required_error: 'Ingresá un nombre para el día de rutina.',
      invalid_type_error: 'El nombre del día debe ser texto.',
    })
    .trim()
    .min(1, 'Ingresá un nombre para el día de rutina.')
    .max(100, 'El nombre del día no puede superar los 100 caracteres.'),
  order_index: z
    .number({
      required_error: 'Indicá el orden del día (order_index).',
      invalid_type_error: 'El orden del día debe ser un número entero.',
    })
    .int('El orden del día debe ser un número entero.')
    .min(1, 'El orden del día debe ser al menos 1.'),
});

const routineExerciseItemSchema = z.object({
  exercise_id: z
    .number({
      required_error: 'Cada ejercicio debe incluir exercise_id.',
      invalid_type_error: 'exercise_id debe ser un número entero.',
    })
    .int('exercise_id debe ser un número entero.')
    .min(1, 'exercise_id debe ser mayor a 0.'),
  order_index: z
    .number({
      required_error: 'Cada ejercicio debe incluir order_index.',
      invalid_type_error: 'order_index debe ser un número entero.',
    })
    .int('order_index debe ser un número entero.')
    .min(1, 'order_index debe ser al menos 1.'),
  target_sets: z
    .number({
      required_error: 'Indicá la cantidad de series objetivo (target_sets).',
      invalid_type_error: 'target_sets debe ser un número entero.',
    })
    .int('target_sets debe ser un número entero.')
    .min(1, 'Las series objetivo deben ser al menos 1.')
    .max(20, 'Las series objetivo no pueden superar 20.'),
  target_reps: z
    .string({
      required_error: 'Indicá las repeticiones objetivo (target_reps).',
      invalid_type_error: 'target_reps debe ser texto.',
    })
    .trim()
    .min(1, 'Indicá las repeticiones objetivo (target_reps).')
    .max(30, 'target_reps no puede superar los 30 caracteres.'),
  rest_seconds: z
    .number({
      invalid_type_error: 'rest_seconds debe ser un número entero.',
    })
    .int('rest_seconds debe ser un número entero.')
    .min(0, 'El descanso no puede ser negativo.')
    .max(600, 'El descanso no puede superar los 600 segundos.')
    .default(90),
});

const replaceExercisesSchema = z.object({
  exercises: z
    .array(routineExerciseItemSchema, {
      required_error: 'Tenés que enviar la lista de ejercicios.',
      invalid_type_error: 'exercises debe ser una lista de ejercicios.',
    })
    .min(1, 'El día de rutina debe tener al menos un ejercicio para no vaciarlo.'),
});

function parsePositiveId(rawId: string | string[] | undefined): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(value);
  if (!value || !Number.isInteger(id) || id < 1) {
    throw new AppError('El identificador del día de rutina no es válido.', 400);
  }
  return id;
}

export async function listRoutines(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Necesitás iniciar sesión para acceder a tus rutinas.', 401);
    }

    const routines = await getUserRoutinesGroupedByPhase(req.user.userId);
    res.json({ routines });
  } catch (error: unknown) {
    next(error);
  }
}

export async function addRoutineDay(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Necesitás iniciar sesión para crear un día de rutina.', 401);
    }

    const parsed = createDaySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Los datos del día de rutina no son válidos.',
      });
      return;
    }

    const day = await createRoutineDay(req.user.userId, parsed.data);
    res.status(201).json({ day });
  } catch (error: unknown) {
    next(error);
  }
}

export async function updateRoutineDayExercises(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Necesitás iniciar sesión para modificar una rutina.', 401);
    }

    const routineDayId = parsePositiveId(req.params.id);

    const parsed = replaceExercisesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'La lista de ejercicios enviada no es válida.',
      });
      return;
    }

    const day = await replaceRoutineDayExercises(
      req.user.userId,
      routineDayId,
      parsed.data.exercises
    );
    res.json({ day });
  } catch (error: unknown) {
    next(error);
  }
}
