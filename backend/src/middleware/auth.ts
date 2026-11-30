import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AuthPayload } from '../types/models';

function isAuthPayload(value: unknown): value is AuthPayload {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return typeof candidate.userId === 'number' && typeof candidate.username === 'string';
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Necesitás iniciar sesión para acceder a este recurso.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ message: 'Token de autenticación vacío.' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ message: 'Error de configuración de autenticación en el servidor.' });
    return;
  }

  try {
    const decoded: unknown = jwt.verify(token, secret);
    if (!isAuthPayload(decoded)) {
      res.status(401).json({ message: 'El token de sesión no es válido.' });
      return;
    }

    req.user = {
      userId: decoded.userId,
      username: decoded.username,
    };
    next();
  } catch (error: unknown) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Tu sesión venció. Volvé a iniciar sesión.' });
      return;
    }

    res.status(401).json({ message: 'El token de sesión no es válido.' });
  }
}
