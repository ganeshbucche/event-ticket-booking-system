import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/bookingController.js';

export function createBookingRouter(
  bookingController: BookingController,
  requireAuth: RequestHandler
): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/me', bookingController.myBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}
