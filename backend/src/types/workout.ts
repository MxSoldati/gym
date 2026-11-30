import { RowDataPacket } from 'mysql2/promise';
import { TrainingPhase } from './models';

export interface UserPhaseRow extends RowDataPacket {
  active_phase: TrainingPhase;
}

export interface WorkoutRoutineDayRow extends RowDataPacket {
  id: number;
  phase: TrainingPhase;
  name: string;
  order_index: number;
}

export interface LastCompletedSessionRow extends RowDataPacket {
  routine_day_id: number;
}

export interface WorkoutExerciseJoinedRow extends RowDataPacket {
  id: number;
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

export interface LastPerformanceRow extends RowDataPacket {
  exercise_id: number;
  session_id: number;
  session_date: string;
  weight_kg: number;
  reps: number;
  pain_flag: number | boolean;
  sets_count: number;
}

export interface ExerciseLastPerformance {
  session_id: number;
  session_date: string;
  weight_kg: number;
  reps: number;
  sets_count: number;
  pain_flag: boolean;
}

export interface TodayExercise {
  id: number;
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
  last_performance: ExerciseLastPerformance | null;
}

export interface TodaySuggestedDay {
  id: number;
  phase: TrainingPhase;
  name: string;
  order_index: number;
  exercises: TodayExercise[];
}

export interface AvailableRoutineDaySummary {
  id: number;
  phase: TrainingPhase;
  name: string;
  order_index: number;
}

export interface TodayWorkoutResponse {
  active_phase: TrainingPhase;
  selected_phase: TrainingPhase;
  last_completed_day_id: number | null;
  suggested_day: TodaySuggestedDay | null;
  available_days: AvailableRoutineDaySummary[];
}
