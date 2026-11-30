import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { ResultSetHeader } from 'mysql2/promise';
import pool from '../config/db';
import { LoginResult, PublicUserRow, UserRow } from '../types/auth';
import { AppError } from '../types/errors';
import { AuthPayload, PublicUser, TrainingPhase } from '../types/models';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('Error de configuración de autenticación en el servidor.', 500);
  }
  return secret;
}

export async function loginUser(username: string, password: string): Promise<LoginResult> {
  const [rows] = await pool.execute<UserRow[]>(
    'SELECT id, username, password_hash, display_name, active_phase, created_at FROM users WHERE username = ? LIMIT 1',
    [username]
  );

  const user = rows[0];
  if (!user) {
    throw new AppError('Usuario o contraseña incorrectos.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Usuario o contraseña incorrectos.', 401);
  }

  const payload: AuthPayload = {
    userId: user.id,
    username: user.username,
  };

  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'];
  const token = jwt.sign(payload, getJwtSecret(), { expiresIn });

  const publicUser: PublicUser = {
    id: user.id,
    username: user.username,
    display_name: user.display_name,
    active_phase: user.active_phase,
    created_at: user.created_at,
  };

  return { token, user: publicUser };
}

export async function getUserById(userId: number): Promise<PublicUser> {
  const [rows] = await pool.execute<PublicUserRow[]>(
    'SELECT id, username, display_name, active_phase, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  const user = rows[0];
  if (!user) {
    throw new AppError('Usuario no encontrado.', 404);
  }

  return {
    id: user.id,
    username: user.username,
    display_name: user.display_name,
    active_phase: user.active_phase,
    created_at: user.created_at,
  };
}

export async function updateActivePhase(
  userId: number,
  phase: TrainingPhase
): Promise<PublicUser> {
  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE users SET active_phase = ? WHERE id = ?',
    [phase, userId]
  );

  if (result.affectedRows === 0) {
    throw new AppError('Usuario no encontrado.', 404);
  }

  return getUserById(userId);
}
