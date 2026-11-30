import { Request, Response, NextFunction } from 'express';
import { routesService } from './routes.service';

export class RoutesController {
  async listRoutes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await routesService.listRoutes(req.query as any);
      res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getRouteById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const route = await routesService.getRouteById(req.params.id);
      res.status(200).json({
        status: 'success',
        data: { route },
      });
    } catch (error) {
      next(error);
    }
  }

  async createRoute(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const route = await routesService.createRoute(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Route created successfully',
        data: { route },
      });
    } catch (error) {
      next(error);
    }
  }

  async updateRoute(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const route = await routesService.updateRoute(req.params.id, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Route updated successfully',
        data: { route },
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteRoute(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await routesService.deleteRoute(req.params.id);
      res.status(200).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const routesController = new RoutesController();
