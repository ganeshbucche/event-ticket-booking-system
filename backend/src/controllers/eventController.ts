import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { EventService } from '../services/eventService.js';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json(event);
    } catch (error) {
      next(error);
    }
  };

  list = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.user?.role === 'admin' && req.query.includePast === 'true';
      const events = this.eventService.listUpcomingEvents(includePast);
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  search = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.user?.role === 'admin' && req.query.includePast === 'true';
      const events = this.eventService.searchEvents({
        name: req.query.name,
        venue: req.query.venue,
        category: req.query.category,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        minPrice: req.query.minPrice,
        maxPrice: req.query.maxPrice,
        includePast
      });
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  update = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.updateEvent(String(req.params.id), req.body ?? {});
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };

  remove = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      this.eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };
}
