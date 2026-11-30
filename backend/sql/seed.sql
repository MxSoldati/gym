-- GymMax Phase 1 - Seed inicial (usuario Maximo, catalogo de ejercicios y rutinas base)
-- Password inicial de 'maximo': gymmax123 (hash bcryptjs rounds=10)
-- Ejecutar luego de schema.sql:
--   mysql -u root -p gymmax < backend/sql/seed.sql

INSERT IGNORE INTO users (id, username, password_hash, display_name, active_phase) VALUES
  (1, 'maximo', '$2a$10$PTfaiyzMultNOiR94uW8/eL/lmhywUCJjkvFa9O7UpIO.xaIneEyi', 'Máximo', 'strength');

INSERT IGNORE INTO exercises (id, name, muscle_group, movement_pattern, is_low_impact, instructions) VALUES
  (1, 'Press de banca plano con barra', 'chest', 'horizontal_push', FALSE,
   'Apoyá bien pies, glúteos y escápulas en el banco. Bajá la barra controlada hacia la línea media del pecho con codos a ~45° y empujá firme sin despegar los hombros.'),
  (2, 'Press inclinado con mancuernas', 'chest', 'incline_push', FALSE,
   'Banco a 30°. Bajá las mancuernas controlando el recorrido hasta estirar bien el pecho y subí empujando sin chocarlas arriba.'),
  (3, 'Press de pecho en máquina', 'chest', 'horizontal_push', TRUE,
   'Ajustá el asiento para que las manijas queden a la altura media del pecho. Empujá suave sin trabar codos y volvé controlando el peso.'),
  (4, 'Remo con barra', 'back', 'horizontal_pull', FALSE,
   'Incliná el torso ~45° manteniendo la espalda neutra y el abdomen firme. Llevá la barra hacia la parte baja del abdomen juntando escápulas.'),
  (5, 'Jalón al pecho en polea', 'back', 'vertical_pull', TRUE,
   'Agarrá la barra un poco más ancho que los hombros. Sacá pecho y tirá los codos hacia abajo hasta llevar la barra cerca de la clavícula.'),
  (6, 'Remo sentado en polea baja', 'back', 'horizontal_pull', TRUE,
   'Sentate erguido con rodillas apenas flexionadas. Tirá el agarre hacia el ombligo juntando escápulas y evitá balancear la espalda.'),
  (7, 'Sentadilla trasera con barra', 'legs', 'squat', FALSE,
   'Pies al ancho de hombros, abdomen firme. Bajá controlando la cadera y rodillas en línea con la punta de los pies, y subí empujando todo el pie contra el piso.'),
  (8, 'Peso muerto rumano con mancuernas', 'legs', 'hinge', FALSE,
   'Rodillas apenas flexionadas y espalda derecha. Llevá la cadera hacia atrás deslizando las mancuernas pegadas a las piernas hasta sentir tensión en isquios y subí apretando glúteos.'),
  (9, 'Prensa de piernas 45°', 'legs', 'squat', TRUE,
   'Apoyá toda la espalda y la cadera sin despegar la zona lumbar. Bajá controlado hasta ~90° de rodilla y empujá sin trabar las rodillas al extender.'),
  (10, 'Salto al cajón (Box Jump)', 'legs', 'plyometric', FALSE,
   'Cargá la cadera hacia atrás, impulsate con brazos y piernas para aterrizar suave en el cajón con rodillas semiflexionadas. Bajá caminando, no saltando.'),
  (11, 'Press militar con barra', 'shoulders', 'vertical_push', FALSE,
   'De pie, apretá abdomen y glúteos para no arquear la espalda. Empujá la barra recto hacia arriba pasando cerca de la cara hasta extender brazos sobre la cabeza.'),
  (12, 'Elevaciones laterales en polea', 'shoulders', 'isolation_push', TRUE,
   'Con la polea abajo, elevá el brazo hacia el costado con el codo apenas flexionado hasta la altura del hombro y bajá controlado.'),
  (13, 'Curl de bíceps con mancuernas', 'arms', 'elbow_flexion', TRUE,
   'Mantené los codos pegados al torso sin balancear la espalda. Subí girando las palmas hacia arriba y bajá lento estirando completo.'),
  (14, 'Extensión de tríceps en polea con soga', 'arms', 'elbow_extension', TRUE,
   'Codos fijos pegados a las costillas. Extendé los brazos separando la soga al final del recorrido y volvé controlado sin mover los hombros.'),
  (15, 'Plancha frontal isométrica', 'core', 'anti_extension', TRUE,
   'Apoyá antebrazos debajo de los hombros. Apretá abdomen y glúteos manteniendo el cuerpo en línea recta sin dejar caer la cadera.'),
  (16, 'Press Pallof en polea', 'core', 'anti_rotation', TRUE,
   'De costado a la polea a la altura del pecho, extendé los brazos al frente resistiendo que el cable te rote el torso. Mantené 2 segundos y volvé.'),
  (17, 'Lanzamiento de medicine ball al pecho', 'chest', 'explosive_push', FALSE,
   'Frente a una pared firme, lanzá la pelota desde el pecho con máxima velocidad extendiendo brazos y acompañando con piernas.'),
  (18, 'Kettlebell Swing', 'legs', 'explosive_hinge', FALSE,
   'Hacé bisagra de cadera (no sentadilla) y extendé cadera de forma explosiva para impulsar la pesa hasta la altura del pecho con brazos relajados.');

INSERT IGNORE INTO routine_days (id, user_id, phase, name, order_index, is_active) VALUES
  (1, 1, 'strength', 'Fuerza A — Empuje y Pierna', 1, TRUE),
  (2, 1, 'strength', 'Fuerza B — Tirón y Cadena Posterior', 2, TRUE),
  (3, 1, 'endurance', 'Resistencia — Full Body', 1, TRUE),
  (4, 1, 'power', 'Potencia — Explosivo', 1, TRUE);

INSERT IGNORE INTO routine_exercises (id, routine_day_id, exercise_id, order_index, target_sets, target_reps, rest_seconds) VALUES
  -- Fuerza A (id 1)
  (1, 1, 7, 1, 4, '5-6', 150),
  (2, 1, 1, 2, 4, '5-6', 120),
  (3, 1, 11, 3, 3, '6-8', 120),
  (4, 1, 15, 4, 3, '45s', 60),
  -- Fuerza B (id 2)
  (5, 2, 8, 1, 4, '6-8', 120),
  (6, 2, 4, 2, 4, '6-8', 120),
  (7, 2, 5, 3, 3, '8-10', 90),
  (8, 2, 13, 4, 3, '8-10', 75),
  -- Resistencia (id 3)
  (9, 3, 9, 1, 3, '15-18', 60),
  (10, 3, 3, 2, 3, '15-18', 60),
  (11, 3, 6, 3, 3, '15-18', 60),
  (12, 3, 12, 4, 3, '15-20', 45),
  (13, 3, 15, 5, 3, '60s', 45),
  -- Potencia (id 4)
  (14, 4, 10, 1, 4, '5', 120),
  (15, 4, 18, 2, 4, '10', 90),
  (16, 4, 17, 3, 4, '6', 90),
  (17, 4, 16, 4, 3, '10 por lado', 60);
