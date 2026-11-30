import { Request, Response, NextFunction } from 'express';
import { passengerEventsService } from './events.service';

export class PassengerEventsController {
  async recordManualBoarding(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await passengerEventsService.recordManualCount(
        { ...req.body, direction: 'BOARDING' },
        req.user?.id,
      );
      res.status(201).json({
        status: 'success',
        message: 'Boarding event recorded',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  }

  async recordManualAlighting(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await passengerEventsService.recordManualCount(
        { ...req.body, direction: 'ALIGHTING' },
        req.user?.id,
      );
      res.status(201).json({
        status: 'success',
        message: 'Alighting event recorded',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  }

  async recordFarePayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await passengerEventsService.recordFarePayment(
        req.body,
        req.user?.id,
      );
      res.status(201).json({
        status: 'success',
        message: 'Fare payment recorded',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  }

  async getTripEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await passengerEventsService.getTripEvents(
        req.params.tripId,
        req.query,
      );
      res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getTripSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const summary = await passengerEventsService.getTripSummary(req.params.tripId);
      res.status(200).json({
        status: 'success',
        data: { summary },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const passengerEventsController = new PassengerEventsController();
