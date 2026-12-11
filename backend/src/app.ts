import cors from 'cors';
import express, { Express } from 'express';
import { AuthController } from './controllers/authController.js';
import { EventController } from './controllers/eventController.js';
import { AppDatabase } from './db/database.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { EventRepository } from './repositories/eventRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';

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

  const requireAuth = createAuthMiddleware(options.jwtSecret);

  const userRepository = new UserRepository(db);
  const authService = new AuthService(
    userRepository,
    options.jwtSecret,
    options.jwtExpiresIn ?? '24h'
  );
  const authController = new AuthController(authService);

  const eventRepository = new EventRepository(db);
  const eventService = new EventService(eventRepository);
  const eventController = new EventController(eventService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, requireAuth));

  app.use(errorHandler);
  return app;
}
