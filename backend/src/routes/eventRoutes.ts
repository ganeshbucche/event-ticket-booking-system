import { RequestHandler, Router } from 'express';
import { EventController } from '../controllers/eventController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

export function createEventRouter(
  eventController: EventController,
  requireAuth: RequestHandler
): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', eventController.list);
  router.get('/search', eventController.search);
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);

  return router;
}
