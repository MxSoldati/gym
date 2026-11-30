import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { checkDatabaseConnection } from './config/db';
import authRoutes from './routes/auth.routes';
import routinesRoutes from './routes/routines.routes';
import workoutRoutes from './routes/workout.routes';
import { AppError } from './types/errors';

const app = express();
const port = Number(process.env.PORT) || 3000;
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:4200';

app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await checkDatabaseConnection();
    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('Error al verificar conexión con MySQL:', error);
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      message: 'No se pudo conectar con la base de datos MySQL.',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/routines', routinesRoutes);
app.use('/api/workout', workoutRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: 'Ruta no encontrada.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ message: 'El cuerpo JSON enviado no es válido.' });
    return;
  }

  console.error('Error interno no controlado:', err);
  res.status(500).json({ message: 'Ocurrió un error interno en el servidor.' });
});

app.listen(port, () => {
  console.log(`GymMax API corriendo en http://localhost:${port}`);
});
