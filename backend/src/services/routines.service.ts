import { PoolConnection, ResultSetHeader } from 'mysql2/promise';
import pool from '../config/db';
import { AppError } from '../types/errors';
import {
  CreateRoutineDayInput,
  ExerciseIdRow,
  ReplaceRoutineExerciseInput,
  RoutineDayRow,
  RoutineDayWithExercises,
  RoutineExerciseDetail,
  RoutineExerciseJoinedRow,
  RoutinesByPhase,
} from '../types/routines';

function mapRoutineDay(row: RoutineDayRow, exercises: RoutineExerciseDetail[]): RoutineDayWithExercises {
  return {
    id: row.id,
    user_id: row.user_id,
    phase: row.phase,
    name: row.name,
    order_index: row.order_index,
    is_active: Boolean(row.is_active),
    exercises,
  };
}

function mapRoutineExercise(row: RoutineExerciseJoinedRow): RoutineExerciseDetail {
  return {
    id: row.id,
    routine_day_id: row.routine_day_id,
    exercise_id: row.exercise_id,
    order_index: row.order_index,
    target_sets: row.target_sets,
    target_reps: row.target_reps,
    rest_seconds: row.rest_seconds,
    exercise_name: row.exercise_name,
    muscle_group: row.muscle_group,
    movement_pattern: row.movement_pattern,
    is_low_impact: Boolean(row.is_low_impact),
    instructions: row.instructions,
  };
}

async function fetchDayExercises(
  connection: PoolConnection,
  routineDayId: number
): Promise<RoutineExerciseDetail[]> {
  const [rows] = await connection.execute<RoutineExerciseJoinedRow[]>(
    `SELECT
       re.id,
       re.routine_day_id,
       re.exercise_id,
       re.order_index,
       re.target_sets,
       re.target_reps,
       re.rest_seconds,
       e.name AS exercise_name,
       e.muscle_group,
       e.movement_pattern,
       e.is_low_impact,
       e.instructions
     FROM routine_exercises re
     INNER JOIN exercises e ON e.id = re.exercise_id
     WHERE re.routine_day_id = ?
     ORDER BY re.order_index ASC, re.id ASC`,
    [routineDayId]
  );

  return rows.map(mapRoutineExercise);
}

export async function getUserRoutinesGroupedByPhase(userId: number): Promise<RoutinesByPhase> {
  const [dayRows] = await pool.execute<RoutineDayRow[]>(
    `SELECT id, user_id, phase, name, order_index, is_active
     FROM routine_days
     WHERE user_id = ? AND is_active = TRUE
     ORDER BY phase ASC, order_index ASC, id ASC`,
    [userId]
  );

  const grouped: RoutinesByPhase = {
    strength: [],
    endurance: [],
    power: [],
  };

  if (dayRows.length === 0) {
    return grouped;
  }

  const dayIds = dayRows.map((day) => day.id);
  const placeholders = dayIds.map(() => '?').join(', ');

  const [exerciseRows] = await pool.execute<RoutineExerciseJoinedRow[]>(
    `SELECT
       re.id,
       re.routine_day_id,
       re.exercise_id,
       re.order_index,
       re.target_sets,
       re.target_reps,
       re.rest_seconds,
       e.name AS exercise_name,
       e.muscle_group,
       e.movement_pattern,
       e.is_low_impact,
       e.instructions
     FROM routine_exercises re
     INNER JOIN exercises e ON e.id = re.exercise_id
     WHERE re.routine_day_id IN (${placeholders})
     ORDER BY re.routine_day_id ASC, re.order_index ASC, re.id ASC`,
    dayIds
  );

  const exercisesByDay = new Map<number, RoutineExerciseDetail[]>();
  for (const row of exerciseRows) {
    const list = exercisesByDay.get(row.routine_day_id) ?? [];
    list.push(mapRoutineExercise(row));
    exercisesByDay.set(row.routine_day_id, list);
  }

  for (const dayRow of dayRows) {
    const dayExercises = exercisesByDay.get(dayRow.id) ?? [];
    grouped[dayRow.phase].push(mapRoutineDay(dayRow, dayExercises));
  }

  return grouped;
}

export async function createRoutineDay(
  userId: number,
  input: CreateRoutineDayInput
): Promise<RoutineDayWithExercises> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [insertResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO routine_days (user_id, phase, name, order_index, is_active)
       VALUES (?, ?, ?, ?, TRUE)`,
      [userId, input.phase, input.name, input.order_index]
    );

    const [rows] = await connection.execute<RoutineDayRow[]>(
      `SELECT id, user_id, phase, name, order_index, is_active
       FROM routine_days
       WHERE id = ?
       LIMIT 1`,
      [insertResult.insertId]
    );

    const createdDay = rows[0];
    if (!createdDay) {
      throw new AppError('No se pudo recuperar el día de rutina creado.', 500);
    }

    await connection.commit();
    return mapRoutineDay(createdDay, []);
  } catch (error: unknown) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function replaceRoutineDayExercises(
  userId: number,
  routineDayId: number,
  exercises: ReplaceRoutineExerciseInput[]
): Promise<RoutineDayWithExercises> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [dayRows] = await connection.execute<RoutineDayRow[]>(
      `SELECT id, user_id, phase, name, order_index, is_active
       FROM routine_days
       WHERE id = ? AND user_id = ? AND is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [routineDayId, userId]
    );

    const dayRow = dayRows[0];
    if (!dayRow) {
      throw new AppError('Día de rutina no encontrado.', 404);
    }

    const uniqueExerciseIds = Array.from(new Set(exercises.map((item) => item.exercise_id)));
    const placeholders = uniqueExerciseIds.map(() => '?').join(', ');

    const [existingRows] = await connection.execute<ExerciseIdRow[]>(
      `SELECT id FROM exercises WHERE id IN (${placeholders})`,
      uniqueExerciseIds
    );

    if (existingRows.length !== uniqueExerciseIds.length) {
      throw new AppError(
        'Uno o más ejercicios indicados no existen en el catálogo. No se aplicaron cambios.',
        400
      );
    }

    await connection.execute<ResultSetHeader>(
      'DELETE FROM routine_exercises WHERE routine_day_id = ?',
      [routineDayId]
    );

    for (const item of exercises) {
      await connection.execute<ResultSetHeader>(
        `INSERT INTO routine_exercises
           (routine_day_id, exercise_id, order_index, target_sets, target_reps, rest_seconds)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          routineDayId,
          item.exercise_id,
          item.order_index,
          item.target_sets,
          item.target_reps,
          item.rest_seconds,
        ]
      );
    }

    const updatedExercises = await fetchDayExercises(connection, routineDayId);
    await connection.commit();

    return mapRoutineDay(dayRow, updatedExercises);
  } catch (error: unknown) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
