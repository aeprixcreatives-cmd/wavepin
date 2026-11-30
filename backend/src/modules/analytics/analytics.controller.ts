import { Request, Response, NextFunction } from 'express';
import { analyticsService } from './analytics.service';

export class AnalyticsController {
  async getRevenue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getRevenueAnalytics(req.query as any);
      res.status(200).json({
        status: 'success',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async getRidership(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getRidershipAnalytics(req.query as any);
      res.status(200).json({
        status: 'success',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDiscrepancies(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getDiscrepancyAnalytics(req.query as any);
      res.status(200).json({
        status: 'success',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async getPerVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getVehicleAnalytics(
        req.params.vehicleId,
        req.query as any,
      );
      if (!data) {
        res.status(404).json({ status: 'error', message: 'Vehicle not found' });
        return;
      }
      res.status(200).json({
        status: 'success',
        data,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
