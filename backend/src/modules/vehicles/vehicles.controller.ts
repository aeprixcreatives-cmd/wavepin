import { Request, Response, NextFunction } from 'express';
import { vehiclesService } from './vehicles.service';

export class VehiclesController {
  async listVehicles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await vehiclesService.listVehicles(req.query as any);
      res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getVehicleById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vehicle = await vehiclesService.getVehicleById(req.params.id);
      res.status(200).json({
        status: 'success',
        data: { vehicle },
      });
    } catch (error) {
      next(error);
    }
  }

  async createVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vehicle = await vehiclesService.createVehicle(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Vehicle created successfully',
        data: { vehicle },
      });
    } catch (error) {
      next(error);
    }
  }

  async updateVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vehicle = await vehiclesService.updateVehicle(req.params.id, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Vehicle updated successfully',
        data: { vehicle },
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await vehiclesService.deleteVehicle(req.params.id);
      res.status(200).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vehicle = await vehiclesService.updateLocation(req.params.id, req.body, req.user);
      res.status(200).json({
        status: 'success',
        message: 'Vehicle location updated',
        data: { vehicle },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const vehiclesController = new VehiclesController();
