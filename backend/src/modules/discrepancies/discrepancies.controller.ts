import { Request, Response, NextFunction } from 'express';
import { discrepanciesService } from './discrepancies.service';

export class DiscrepanciesController {
  async listDiscrepancies(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await discrepanciesService.listDiscrepancies(req.query as any);
      res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDiscrepancyById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const alert = await discrepanciesService.getDiscrepancyById(req.params.id);
      res.status(200).json({
        status: 'success',
        data: { alert },
      });
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const alert = await discrepanciesService.updateStatus(
        req.params.id,
        req.body,
        req.user?.id,
      );
      res.status(200).json({
        status: 'success',
        message: 'Discrepancy status updated',
        data: { alert },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const discrepanciesController = new DiscrepanciesController();
