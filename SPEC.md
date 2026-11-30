# SPEC.md — GymMax (App Mobile Personal de Entrenamiento)

## 1. Visión y Alcance

**GymMax** es una PWA mobile-first de uso personal. En esta primera etapa se prueba **solo con Máximo**, manteniendo la arquitectura multi-usuario lista para sumar luego a **Fernando** (papá) y **Valentina** (novia).

### Fase 1 — MVP (Alcance actual obligatorio)
- Login simple con JWT (estructura multi-usuario; arranca con el usuario de Máximo).
- **Planes por fase de entrenamiento (`strength`, `endurance`, `power`):** por defecto activo el plan de **Fuerza**, permitiendo elegir puntualmente un día de **Potencia** o **Resistencia** o cambiar la fase activa cuando el usuario quiera.
- **Pantalla "Hoy":** sugiere el próximo día de la rotación con el último peso registrado en cada ejercicio.
- **Modo Entreno:** indica claramente en qué ejercicio estás, permite abrir la explicación técnica de cualquier ejercicio, cargar cada serie en vivo con cronómetro de descanso, cambiar un ejercicio puntual (*swap* por gusto, dolor o cambio de músculo) o reemplazar una serie/bloque completo, y cerrar con valoración (1–5), energía y notas.
- **Días no entrenados (`skipped`):** registro del motivo por el cual no se entrenó ese día.
- **Calendario de entrenamiento (inmutable):** registro histórico permanente (nunca se eliminan sesiones ni series) con días entrenados, puntajes y motivos de días salteados.
- **Motor adaptativo determinístico en MySQL:** tabla de preferencias que aprende qué ejercicios le gustan al usuario y cuáles evita o le generan molestia.
- **Gestor de rutinas:** crear y editar días de rutina organizados por fase (`strength`, `endurance`, `power`).

### Fase 2 — Post-MVP (Implementar recién cuando Fase 1 funcione bien)
- Agente de teoría y fundamentos de gimnasio para diseñar y ajustar rutinas sobre la base de datos.
- Agente especialista en ejercicios para roller hockey que sugiera y nutra el catálogo.
- Gráficos avanzados de progresión y notificaciones push.

## 2. Stack Tecnológico y Deploy

- **Hosting objetivo:** Hostinger Hosting web Business (Node.js Web App + MySQL; **NO** usar Python, Docker ni PostgreSQL).
- **Frontend:** Angular (standalone components, mobile-first) + TypeScript + `@angular/pwa`.
- **Backend:** Node.js + Express + TypeScript.
- **Base de datos:** MySQL 8 con `mysql2/promise` (**sin ORM**, SQL directo con *prepared statements*).
- **Validación y Auth:** `zod`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`.

## 3. Estructura del Repositorio

```text
gymmax/
├── SPEC.md
├── AGENTS.md
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   ├── sql/
│   │   ├── schema.sql
│   │   └── seed.sql
│   └── src/
│       ├── index.ts
│       ├── config/db.ts
│       ├── middleware/auth.ts
│       ├── routes/
│       ├── controllers/
│       ├── services/
│       └── types/
└── frontend/
    └── (proyecto Angular PWA mobile-first)
```

## 4. Modelo de Datos (MySQL — `backend/sql/schema.sql`)

```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  active_phase ENUM('strength', 'endurance', 'power') NOT NULL DEFAULT 'strength',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  muscle_group VARCHAR(50) NOT NULL,
  movement_pattern VARCHAR(50) NOT NULL,
  is_low_impact BOOLEAN NOT NULL DEFAULT FALSE,
  instructions TEXT NULL
);

CREATE TABLE routine_days (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  phase ENUM('strength', 'endurance', 'power') NOT NULL DEFAULT 'strength',
  name VARCHAR(100) NOT NULL,
  order_index INT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE routine_exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  routine_day_id INT NOT NULL,
  exercise_id INT NOT NULL,
  order_index INT NOT NULL,
  target_sets INT NOT NULL,
  target_reps VARCHAR(30) NOT NULL,
  rest_seconds INT NOT NULL DEFAULT 90,
  FOREIGN KEY (routine_day_id) REFERENCES routine_days(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id)
);

CREATE TABLE workout_sessions (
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
);

CREATE TABLE set_logs (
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
);

CREATE TABLE user_exercise_preferences (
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
);
```

## 5. Reglas de Negocio Clave

1. **Inmutabilidad del historial:** NO crear endpoints `DELETE` para `workout_sessions` ni `set_logs`. Todo entrenamiento completado o salteado queda registrado permanentemente en el *Calendario de entrenamiento*.
2. **Rotación por fase (`GET /api/workout/today`):** filtra por la `active_phase` del usuario (o una fase solicitada por query `?phase=power`), busca la última sesión `completed` y sugiere el siguiente `routine_day` con el `last_performance` de cada ejercicio y sus `instructions`.
3. **Swap de ejercicio o serie completa (`GET /api/exercises/:id/alternatives`):**
   - `reason=dislike`: resta `-1` a `like_score`, suma `+1` a `swap_count`, sugiere alternativas del mismo `muscle_group`.
   - `reason=pain`: suma `+1` a `pain_count`, resta `-2` a `like_score`, prioriza `is_low_impact = TRUE` y `pain_count = 0`.
   - `reason=change_muscle`: sugiere alternativas del `target_muscle` elegido.
   - Permite reemplazar un ejercicio puntual o toda la serie/bloque en la sesión activa.
4. **Días salteados (`POST /api/sessions/skip`):** guarda `status = 'skipped'`, `skip_reason` y `notes` sin avanzar la rotación.

## 6. Endpoints REST (Fase 1)

Todos excepto `/api/auth/login` requieren `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Recibe `{ username, password }`, devuelve `{ token, user }` |
| `GET` | `/api/auth/me` | Perfil y `active_phase` del usuario autenticado |
| `PATCH` | `/api/auth/phase` | Cambia `active_phase` (`strength`, `endurance`, `power`) |
| `GET` | `/api/workout/today` | Próximo día sugerido (acepta `?phase=...`), ejercicios, `instructions` y `last_performance` |
| `POST` | `/api/sessions` | Inicia una sesión `{ routine_day_id, phase }` |
| `POST` | `/api/sessions/:id/sets` | Guarda una serie `{ exercise_id, set_number, weight_kg, reps, pain_flag }` |
| `PATCH` | `/api/sessions/:id/finish` | Cierra la sesión `{ rating, energy_level, notes, liked_exercise_ids?, disliked_exercise_ids? }` |
| `POST` | `/api/sessions/skip` | Registra día no entrenado `{ session_date, skip_reason, notes }` |
| `GET` | `/api/sessions/calendar?month=YYYY-MM` | Datos para el *Calendario de entrenamiento* |
| `GET` | `/api/exercises/:id/alternatives` | Alternativas por `?reason=dislike\|pain\|change_muscle&target_muscle=...` |
| `POST` | `/api/exercises/:id/feedback` | Registra feedback y actualiza `user_exercise_preferences` |
| `GET` | `/api/exercises/:id/history?limit=10` | Historial de cargas de un ejercicio |
| `GET` | `/api/routines` | Lista rutinas del usuario agrupadas por fase |
| `POST` | `/api/routines/days` | Crea un día de rutina `{ phase, name, order_index }` |
| `PUT` | `/api/routines/days/:id/exercises` | Actualiza los ejercicios ordenados del día |

## 7. Pantallas del MVP (Frontend Angular PWA)

1. **Login:** usuario y contraseña, guarda JWT en `localStorage`.
2. **Hoy (Home):** tarjeta con el día sugerido de la fase activa, selector rápido para cambiar de fase si ese día quiere hacer otra, y 3 acciones claras: *Empezar entreno*, *Elegir otro día* y *Hoy no entreno*.
3. **Modo Entreno:** vista mobile-first con botones grandes para una sola mano; indica en qué ejercicio estás, botón para ver explicación técnica (`instructions`), último peso de referencia, carga rápida de series, botón *Cambiar ejercicio / serie* (motivo: no me gusta / molestia / otro músculo), cronómetro de descanso y cierre con puntaje 1–5 y comentario.
4. **Calendario de entrenamiento:** registro histórico inmutable con días entrenados (y su puntaje), días salteados (y su motivo) y vista detalle al tocar cualquier fecha.
5. **Mis Rutinas:** gestor de días de rutina organizados por fase (`Fuerza`, `Resistencia`, `Potencia`) para agregar, quitar o reordenar ejercicios.
