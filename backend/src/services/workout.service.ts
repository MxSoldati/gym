import pool from '../config/db';
import { AppError } from '../types/errors';
import { TrainingPhase } from '../types/models';
import {
  AvailableRoutineDaySummary,
  ExerciseLastPerformance,
  LastCompletedSessionRow,
  LastPerformanceRow,
  TodayExercise,
  TodayWorkoutResponse,
  UserPhaseRow,
  WorkoutExerciseJoinedRow,
  WorkoutRoutineDayRow,
} from '../types/workout';

async function fetchLastPerformances(
  userId: number,
  exerciseIds: number[]
): Promise<Map<number, ExerciseLastPerformance>> {
  const resultMap = new Map<number, ExerciseLastPerformance>();
  if (exerciseIds.length === 0) {
    return resultMap;
  }

  const uniqueIds = Array.from(new Set(exerciseIds));
  const placeholders = uniqueIds.map(() => '?').join(', ');

  const [rows] = await pool.execute<LastPerformanceRow[]>(
    `SELECT
       t.exercise_id,
       t.session_id,
       DATE_FORMAT(t.session_date, '%Y-%m-%d') AS session_date,
       t.weight_kg,
       t.reps,
       t.pain_flag,
       t.sets_count
     FROM (
       SELECT
         sl.exercise_id,
         ws.id AS session_id,
         ws.session_date,
         sl.weight_kg,
         sl.reps,
         MAX(sl.pain_flag) OVER (PARTITION BY sl.exercise_id, ws.id) AS pain_flag,
         COUNT(*) OVER (PARTITION BY sl.exercise_id, ws.id) AS sets_count,
         ROW_NUMBER() OVER (
           PARTITION BY sl.exercise_id
           ORDER BY ws.session_date DESC, ws.finished_at DESC, ws.id DESC, sl.weight_kg DESC, sl.reps DESC, sl.set_number DESC
         ) AS rn
       FROM set_logs sl
       INNER JOIN workout_sessions ws ON ws.id = sl.session_id
       WHERE ws.user_id = ?
         AND ws.status = 'completed'
         AND sl.completed = TRUE
         AND sl.exercise_id IN (${placeholders})
     ) t
     WHERE t.rn = 1`,
    [userId, ...uniqueIds]
  );

  for (const row of rows) {
    resultMap.set(row.exercise_id, {
      session_id: row.session_id,
      session_date: row.session_date,
      weight_kg: Number(row.weight_kg),
      reps: row.reps,
      sets_count: Number(row.sets_count),
      pain_flag: Boolean(row.pain_flag),
    });
  }

  return resultMap;
}

export async function getTodayWorkout(
  userId: number,
  requestedPhase?: TrainingPhase
): Promise<TodayWorkoutResponse> {
  const [userRows] = await pool.execute<UserPhaseRow[]>(
    'SELECT active_phase FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  const user = userRows[0];
  if (!user) {
    throw new AppError('Usuario no encontrado.', 404);
  }

  const activePhase = user.active_phase;
  const selectedPhase = requestedPhase ?? activePhase;

  const [dayRows] = await pool.execute<WorkoutRoutineDayRow[]>(
    `SELECT id, phase, name, order_index
     FROM routine_days
     WHERE user_id = ? AND phase = ? AND is_active = TRUE
     ORDER BY order_index ASC, id ASC`,
    [userId, selectedPhase]
  );

  const availableDays: AvailableRoutineDaySummary[] = dayRows.map((day) => ({
    id: day.id,
    phase: day.phase,
    name: day.name,
    order_index: day.order_index,
  }));

  if (dayRows.length === 0) {
    return {
      active_phase: activePhase,
      selected_phase: selectedPhase,
      last_completed_day_id: null,
      suggested_day: null,
      available_days: availableDays,
    };
  }

  const [lastSessionRows] = await pool.execute<LastCompletedSessionRow[]>(
    `SELECT routine_day_id
     FROM workout_sessions
     WHERE user_id = ?
       AND phase = ?
       AND status = 'completed'
       AND routine_day_id IS NOT NULL
     ORDER BY session_date DESC, finished_at DESC, id DESC
     LIMIT 1`,
    [userId, selectedPhase]
  );

  const lastCompletedDayId = lastSessionRows[0]?.routine_day_id ?? null;

  let nextDayIndex = 0;
  if (lastCompletedDayId !== null) {
    const lastIndex = dayRows.findIndex((day) => day.id === lastCompletedDayId);
    if (lastIndex !== -1) {
      nextDayIndex = (lastIndex + 1) % dayRows.length;
    }
  }

  const suggestedDayRow = dayRows[nextDayIndex];

  const [exerciseRows] = await pool.execute<WorkoutExerciseJoinedRow[]>(
    `SELECT
       re.id,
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
    [suggestedDayRow.id]
  );

  const exerciseIds = exerciseRows.map((row) => row.exercise_id);
  const lastPerformanceMap = await fetchLastPerformances(userId, exerciseIds);

  const exercises: TodayExercise[] = exerciseRows.map((row) => ({
    id: row.id,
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
    last_performance: lastPerformanceMap.get(row.exercise_id) ?? null,
  }));

  return {
    active_phase: activePhase,
    selected_phase: selectedPhase,
    last_completed_day_id: lastCompletedDayId,
    suggested_day: {
      id: suggestedDayRow.id,
      phase: suggestedDayRow.phase,
      name: suggestedDayRow.name,
      order_index: suggestedDayRow.order_index,
      exercises,
    },
    available_days: availableDays,
  };
}
