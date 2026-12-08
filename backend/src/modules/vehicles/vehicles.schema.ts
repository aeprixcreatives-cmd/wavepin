import { z } from 'zod';
import { VehicleType } from '@/types/enums';

export const createVehicleSchema = z.object({
  body: z.object({
    plateNumber: z.string().min(3),
    model: z.string().min(1),
    capacity: z.number().int().positive(),
    type: z.nativeEnum(VehicleType),
    assignedDriverId: z.string().uuid().optional().nullable(),
  }),
});

export const updateVehicleSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    plateNumber: z.string().min(3).optional(),
    model: z.string().min(1).optional(),
    capacity: z.number().int().positive().optional(),
    type: z.nativeEnum(VehicleType).optional(),
    assignedDriverId: z.string().uuid().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
});

export const getVehicleByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const queryVehiclesSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    type: z.nativeEnum(VehicleType).optional(),
    isActive: z.string().optional(),
    search: z.string().optional(),
  }),
});

export const updateVehicleLocationSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    speed: z.number().min(0).optional().nullable(),
    heading: z.number().min(0).max(360).optional().nullable(),
    tripId: z.string().uuid().optional().nullable(),
  }),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>['body'];
export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>['body'];
export type UpdateVehicleLocationInput = z.infer<typeof updateVehicleLocationSchema>['body'];
export type QueryVehiclesInput = z.infer<typeof queryVehiclesSchema>['query'];
