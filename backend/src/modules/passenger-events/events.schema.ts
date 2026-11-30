import { z } from 'zod';
import { EventDirection, FareType } from '@/types/enums';

export const manualCountEventSchema = z.object({
  body: z.object({
    tripId: z.string().uuid(),
    direction: z.nativeEnum(EventDirection),
    count: z.number().int().positive().default(1),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
  }),
});

export const farePaymentEventSchema = z.object({
  body: z.object({
    tripId: z.string().uuid(),
    fareType: z.nativeEnum(FareType).default(FareType.REGULAR),
    fareAmount: z.number().positive(),
    passengerCount: z.number().int().positive().default(1),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
  }),
});

export const getTripEventsSchema = z.object({
  params: z.object({
    tripId: z.string().uuid(),
  }),
  query: z.object({
    source: z.enum(['MANUAL', 'COMPUTER_VISION']).optional(),
    direction: z.nativeEnum(EventDirection).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const getTripSummarySchema = z.object({
  params: z.object({
    tripId: z.string().uuid(),
  }),
});

export type ManualCountEventInput = z.infer<typeof manualCountEventSchema>['body'];
export type FarePaymentEventInput = z.infer<typeof farePaymentEventSchema>['body'];
