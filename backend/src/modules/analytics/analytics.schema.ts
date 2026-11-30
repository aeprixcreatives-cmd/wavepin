import { z } from 'zod';

export const analyticsQuerySchema = z.object({
  query: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    vehicleId: z.string().uuid().optional(),
    routeId: z.string().uuid().optional(),
    groupBy: z.enum(['day', 'week', 'month']).default('day'),
  }),
});

export const vehicleAnalyticsSchema = z.object({
  params: z.object({
    vehicleId: z.string().uuid(),
  }),
  query: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }),
});

export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>['query'];
export type VehicleAnalyticsQueryInput = z.infer<typeof vehicleAnalyticsSchema>['query'];
