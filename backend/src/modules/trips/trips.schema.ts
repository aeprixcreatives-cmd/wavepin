import { z } from 'zod';
import { TripStatus } from '@/types/enums';

export const startTripSchema = z.object({
  body: z.object({
    vehicleId: z.string().uuid(),
    routeId: z.string().uuid(),
    driverId: z.string().uuid(),
    conductorId: z.string().uuid().optional().nullable(),
    initialPassengerCount: z.number().int().min(0).default(0),
  }),
});

export const endTripSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    finalPassengerCount: z.number().int().min(0).optional(),
  }).optional(),
});

export const getTripByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const queryTripsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    vehicleId: z.string().uuid().optional(),
    driverId: z.string().uuid().optional(),
    routeId: z.string().uuid().optional(),
    status: z.nativeEnum(TripStatus).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }),
});

export type StartTripInput = z.infer<typeof startTripSchema>['body'];
export type EndTripInput = z.infer<typeof endTripSchema>['body'];
export type QueryTripsInput = z.infer<typeof queryTripsSchema>['query'];
