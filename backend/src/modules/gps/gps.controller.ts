import { Request, Response, NextFunction } from 'express';
import { gpsService } from './gps.service';

export class GpsController {
  async updateLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const log = await gpsService.recordLocation(req.body, req.user);
      res.status(201).json({
        status: 'success',
        message: 'GPS location recorded',
        data: { log },
      });
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await gpsService.getHistory(req.params.vehicleId, req.query as any);
      res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getLatestLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const location = await gpsService.getLatestLocation(req.params.vehicleId);
      res.status(200).json({
        status: 'success',
        data: { location },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const gpsController = new GpsController();
