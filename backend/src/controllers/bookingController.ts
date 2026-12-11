import { NextFunction, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { BookingService } from '../services/bookingService.js';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const booking = this.bookingService.bookTickets(
        req.user.userId,
        String(req.params.id),
        req.body?.tickets
      );
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  };

  addSeats = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const updatedEvent = this.bookingService.addSeats(
        String(req.params.id),
        req.body?.seats
      );
      res.status(200).json(updatedEvent);
    } catch (error) {
      next(error);
    }
  };

  myBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = this.bookingService.getUserBookings(req.user.userId);
      res.status(200).json(bookings);
    } catch (error) {
      next(error);
    }
  };

  cancel = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const booking = this.bookingService.cancelBooking(
        req.user.userId,
        String(req.params.id)
      );
      res.status(200).json(booking);
    } catch (error) {
      next(error);
    }
  };
}
