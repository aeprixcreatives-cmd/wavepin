import { z } from 'zod';
import { EventDirection } from '@/types/enums';

const rawDirectionSchema = z.enum(['BOARDING', 'ALIGHTING', 'BOARD', 'ALIGHT']);

const normalizeDirection = (val: z.infer<typeof rawDirectionSchema>): EventDirection => {
  if (val === 'BOARD' || val === 'BOARDING') return EventDirection.BOARDING;
  return EventDirection.ALIGHTING;
};

const normalizeHeartbeatStatus = (raw: string): 'ONLINE' | 'DEGRADED' | 'OFFLINE' => {
  const upper = raw.trim().toUpperCase();
  if (upper === 'RUNNING' || upper === 'ONLINE') return 'ONLINE';
  if (upper === 'DEGRADED') return 'DEGRADED';
  return 'OFFLINE';
};

export const cvDetectionEventSchema = z.object({
  body: z
    .object({
      tripId: z.string().uuid().optional(),
      vehicleId: z.string().min(1),
      deviceId: z.string().optional(),
      direction: rawDirectionSchema.optional(),
      eventType: rawDirectionSchema.optional(),
      count: z.number().int().positive().default(1),
      confidence: z.number().min(0).max(1).default(0.85),
      snapshotUrl: z.string().url().optional().nullable(),
      latitude: z.number().optional().nullable(),
      longitude: z.number().optional().nullable(),
      timestamp: z.union([z.string().datetime(), z.number()]).optional(),
      trackId: z
        .union([z.string(), z.number()])
        .transform((val) => String(val))
        .optional(),
    })
    .refine((data) => Boolean(data.direction ?? data.eventType), {
      message: 'Either direction or eventType is required',
      path: ['direction'],
    })
    .transform((data) => {
      const resolvedDirection = normalizeDirection((data.direction ?? data.eventType)!);
      const isoTimestamp =
        typeof data.timestamp === 'number'
          ? new Date(data.timestamp * 1000).toISOString()
          : data.timestamp;
      return {
        tripId: data.tripId,
        vehicleId: data.vehicleId,
        deviceId: data.deviceId,
        direction: resolvedDirection,
        count: data.count,
        confidence: data.confidence,
        snapshotUrl: data.snapshotUrl,
        latitude: data.latitude,
        longitude: data.longitude,
        timestamp: isoTimestamp,
        trackId: data.trackId,
      };
    }),
});

export const cvHeartbeatSchema = z.object({
  body: z
    .object({
      deviceId: z.string().min(1),
      vehicleId: z.string().min(1),
      fps: z.number().optional(),
      currentFps: z.number().optional(),
      model: z.string().default('YOLOv8-nano'),
      status: z.string().default('ONLINE'),
    })
    .transform((data) => ({
      deviceId: data.deviceId,
      vehicleId: data.vehicleId,
      fps: data.fps ?? data.currentFps ?? 0,
      model: data.model,
      status: normalizeHeartbeatStatus(data.status),
    })),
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
