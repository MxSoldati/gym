import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getUserById, loginUser, updateActivePhase } from '../services/auth.service';
import { AppError } from '../types/errors';

const loginSchema = z.object({
  username: z
    .string({
      required_error: 'Ingresá tu nombre de usuario.',
      invalid_type_error: 'El nombre de usuario debe ser texto.',
    })
    .trim()
    .min(1, 'Ingresá tu nombre de usuario.'),
  password: z
    .string({
      required_error: 'Ingresá tu contraseña.',
      invalid_type_error: 'La contraseña debe ser texto.',
    })
    .min(1, 'Ingresá tu contraseña.'),
});

const updatePhaseSchema = z.object({
  phase: z.enum(['strength', 'endurance', 'power'], {
    errorMap: () => ({
      message: 'La fase debe ser strength, endurance o power.',
    }),
  }),
});

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Datos de inicio de sesión inválidos.',
      });
      return;
    }

    const result = await loginUser(parsed.data.username, parsed.data.password);
    res.json(result);
  } catch (error: unknown) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Necesitás iniciar sesión para acceder a este recurso.', 401);
    }

    const user = await getUserById(req.user.userId);
    res.json({ user });
  } catch (error: unknown) {
    next(error);
  }
}

export async function changePhase(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Necesitás iniciar sesión para acceder a este recurso.', 401);
    }

    const parsed = updatePhaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'La fase enviada no es válida.',
      });
      return;
    }

    const user = await updateActivePhase(req.user.userId, parsed.data.phase);
    res.json({ user });
  } catch (error: unknown) {
    next(error);
  }
}
