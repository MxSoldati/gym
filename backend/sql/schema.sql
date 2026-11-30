-- GymMax Phase 1 - MySQL 8 Schema
-- Execute against an existing database, e.g.:
--   mysql -u root -p gymmax < backend/sql/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  active_phase ENUM('strength', 'endurance', 'power') NOT NULL DEFAULT 'strength',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  muscle_group VARCHAR(50) NOT NULL,
  movement_pattern VARCHAR(50) NOT NULL,
  is_low_impact BOOLEAN NOT NULL DEFAULT FALSE,
  instructions TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS routine_days (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  phase ENUM('strength', 'endurance', 'power') NOT NULL DEFAULT 'strength',
  name VARCHAR(100) NOT NULL,
  order_index INT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS routine_exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  routine_day_id INT NOT NULL,
  exercise_id INT NOT NULL,
  order_index INT NOT NULL,
  target_sets INT NOT NULL,
  target_reps VARCHAR(30) NOT NULL,
  rest_seconds INT NOT NULL DEFAULT 90,
  FOREIGN KEY (routine_day_id) REFERENCES routine_days(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workout_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  routine_day_id INT NULL,
  phase ENUM('strength', 'endurance', 'power') NOT NULL DEFAULT 'strength',
  session_date DATE NOT NULL,
  status ENUM('in_progress', 'completed', 'skipped') NOT NULL DEFAULT 'in_progress',
  rating TINYINT NULL,
  energy_level TINYINT NULL,
  skip_reason VARCHAR(50) NULL,
  notes TEXT NULL,
  started_at TIMESTAMP NULL,
  finished_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (routine_day_id) REFERENCES routine_days(id) ON DELETE SET NULL,
  INDEX idx_user_date (user_id, session_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS set_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  exercise_id INT NOT NULL,
  set_number INT NOT NULL,
  weight_kg DECIMAL(5,2) NOT NULL DEFAULT 0,
  reps INT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT TRUE,
  pain_flag BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id),
  INDEX idx_session_exercise (session_id, exercise_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_exercise_preferences (
  user_id INT NOT NULL,
  exercise_id INT NOT NULL,
  like_score INT NOT NULL DEFAULT 0,
  swap_count INT NOT NULL DEFAULT 0,
  pain_count INT NOT NULL DEFAULT 0,
  last_feedback_note VARCHAR(255) NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, exercise_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
