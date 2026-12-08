import { z } from 'zod';

export const updateLocationSchema = z.object({
  body: z.object({
    vehicleId: z.string().uuid(),
    tripId: z.string().uuid().optional().nullable(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    speed: z.number().min(0).optional().nullable(),
    heading: z.number().min(0).max(360).optional().nullable(),
    timestamp: z.string().datetime().optional(),
  }),
});

export const getGpsHistorySchema = z.object({
  params: z.object({
    vehicleId: z.string().uuid(),
  }),
  query: z.object({
    tripId: z.string().uuid().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const getLatestGpsSchema = z.object({
  params: z.object({
    vehicleId: z.string().uuid(),
  }),
});

export type UpdateLocationInput = z.infer<typeof updateLocationSchema>['body'];
export type GetGpsHistoryQuery = z.infer<typeof getGpsHistorySchema>['query'];
