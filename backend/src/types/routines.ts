import { RowDataPacket } from 'mysql2/promise';
import { TrainingPhase } from './models';

export interface RoutineDayRow extends RowDataPacket {
  id: number;
  user_id: number;
  phase: TrainingPhase;
  name: string;
  order_index: number;
  is_active: number | boolean;
}

export interface RoutineExerciseJoinedRow extends RowDataPacket {
  id: number;
  routine_day_id: number;
  exercise_id: number;
  order_index: number;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
  exercise_name: string;
  muscle_group: string;
  movement_pattern: string;
  is_low_impact: number | boolean;
  instructions: string | null;
}

export interface ExerciseIdRow extends RowDataPacket {
  id: number;
}

export interface RoutineExerciseDetail {
  id: number;
  routine_day_id: number;
  exercise_id: number;
  order_index: number;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
  exercise_name: string;
  muscle_group: string;
  movement_pattern: string;
  is_low_impact: boolean;
  instructions: string | null;
}

export interface RoutineDayWithExercises {
  id: number;
  user_id: number;
  phase: TrainingPhase;
  name: string;
  order_index: number;
  is_active: boolean;
  exercises: RoutineExerciseDetail[];
}

export interface RoutinesByPhase {
  strength: RoutineDayWithExercises[];
  endurance: RoutineDayWithExercises[];
  power: RoutineDayWithExercises[];
}

export interface CreateRoutineDayInput {
  phase: TrainingPhase;
  name: string;
  order_index: number;
}

export interface ReplaceRoutineExerciseInput {
  exercise_id: number;
  order_index: number;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
}
