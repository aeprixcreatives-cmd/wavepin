import { z } from 'zod';
import { AlertSeverity, AlertStatus } from '@/types/enums';

export const queryDiscrepanciesSchema = z.object({
  query: z.object({
    tripId: z.string().uuid().optional(),
    vehicleId: z.string().uuid().optional(),
    severity: z.nativeEnum(AlertSeverity).optional(),
    status: z.nativeEnum(AlertStatus).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const getDiscrepancyByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const updateDiscrepancyStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    status: z.nativeEnum(AlertStatus),
    notes: z.string().optional(),
  }),
});

export type QueryDiscrepanciesInput = z.infer<typeof queryDiscrepanciesSchema>['query'];
export type UpdateDiscrepancyStatusInput = z.infer<typeof updateDiscrepancyStatusSchema>['body'];
