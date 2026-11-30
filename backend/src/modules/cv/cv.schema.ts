import { z } from 'zod';
import { EventDirection } from '@/types/enums';

export const cvDetectionEventSchema = z.object({
  body: z.object({
    tripId: z.string().uuid(),
    vehicleId: z.string().uuid(),
    direction: z.nativeEnum(EventDirection),
    count: z.number().int().positive().default(1),
    confidence: z.number().min(0).max(1),
    snapshotUrl: z.string().url().optional().nullable(),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
    timestamp: z.string().datetime().optional(),
    trackId: z.string().optional(),
  }),
});

export const cvHeartbeatSchema = z.object({
  body: z.object({
    deviceId: z.string(),
    vehicleId: z.string().uuid(),
    fps: z.number(),
    model: z.string().default('YOLOv8-nano'),
    status: z.enum(['ONLINE', 'DEGRADED', 'OFFLINE']).default('ONLINE'),
  }),
});

export const queryCvEventsSchema = z.object({
  params: z.object({
    tripId: z.string().uuid(),
  }),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export type CvDetectionEventInput = z.infer<typeof cvDetectionEventSchema>['body'];
export type CvHeartbeatInput = z.infer<typeof cvHeartbeatSchema>['body'];
