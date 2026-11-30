import { Request, Response, NextFunction } from 'express';
import { cvService } from './cv.service';

export class CvController {
  async receiveDetection(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await cvService.processDetectionEvent(req.body);
      res.status(201).json({
        status: 'success',
        message: 'CV detection event processed',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  }

  async heartbeat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await cvService.handleHeartbeat(req.body);
      res.status(200).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getEventsByTrip(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await cvService.getEventsByTrip(req.params.tripId, req.query);
      res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const cvController = new CvController();
