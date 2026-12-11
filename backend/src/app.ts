import cors from 'cors';
import express, { Express } from 'express';
import { AuthController } from './controllers/authController.js';
import { AppDatabase } from './db/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { UserRepository } from './repositories/userRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { AuthService } from './services/authService.js';

export interface AppOptions {
  jwtSecret: string;
  jwtExpiresIn?: string;
}

export function createApp(db: AppDatabase, options: AppOptions): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const userRepository = new UserRepository(db);
  const authService = new AuthService(
    userRepository,
    options.jwtSecret,
    options.jwtExpiresIn ?? '24h'
  );
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);
  return app;
}
