export type TrainingPhase = 'strength' | 'endurance' | 'power';

export type SessionStatus = 'in_progress' | 'completed' | 'skipped';

export type SwapReason = 'dislike' | 'pain' | 'change_muscle';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  display_name: string;
  active_phase: TrainingPhase;
  created_at: Date;
}

export interface PublicUser {
  id: number;
  username: string;
  display_name: string;
  active_phase: TrainingPhase;
  created_at: Date;
}

export interface AuthPayload {
  userId: number;
  username: string;
}

export interface Exercise {
  id: number;
  name: string;
  muscle_group: string;
  movement_pattern: string;
  is_low_impact: boolean;
  instructions: string | null;
}

export interface RoutineDay {
  id: number;
  user_id: number;
  phase: TrainingPhase;
  name: string;
  order_index: number;
  is_active: boolean;
}

export interface RoutineExercise {
  id: number;
  routine_day_id: number;
  exercise_id: number;
  order_index: number;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
}

export interface WorkoutSession {
  id: number;
  user_id: number;
  routine_day_id: number | null;
  phase: TrainingPhase;
  session_date: string;
  status: SessionStatus;
  rating: number | null;
  energy_level: number | null;
  skip_reason: string | null;
  notes: string | null;
  started_at: Date | null;
  finished_at: Date | null;
}

export interface SetLog {
  id: number;
  session_id: number;
  exercise_id: number;
  set_number: number;
  weight_kg: number;
  reps: number;
  completed: boolean;
  pain_flag: boolean;
  created_at: Date;
}

export interface UserExercisePreference {
  user_id: number;
  exercise_id: number;
  like_score: number;
  swap_count: number;
  pain_count: number;
  last_feedback_note: string | null;
  updated_at: Date;
}
