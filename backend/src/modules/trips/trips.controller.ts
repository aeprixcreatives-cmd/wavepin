import { Request, Response, NextFunction } from 'express';
import { tripsService } from './trips.service';

export class TripsController {
  async startTrip(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const trip = await tripsService.startTrip(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Trip started successfully',
        data: { trip },
      });
    } catch (error) {
      next(error);
    }
  }

  async endTrip(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const trip = await tripsService.endTrip(req.params.id);
      res.status(200).json({
        status: 'success',
        message: 'Trip ended successfully',
        data: { trip },
      });
    } catch (error) {
      next(error);
    }
  }

  async getTripById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const trip = await tripsService.getTripById(req.params.id);
      res.status(200).json({
        status: 'success',
        data: { trip },
      });
    } catch (error) {
      next(error);
    }
  }

  async getActiveTrips(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const trips = await tripsService.getActiveTrips();
      res.status(200).json({
        status: 'success',
        data: { trips },
      });
    } catch (error) {
      next(error);
    }
  }

  async listTripHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await tripsService.listTripHistory(req.query as any);
      res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const tripsController = new TripsController();
