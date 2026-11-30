import { z } from 'zod';

const stopSchema = z.object({
  name: z.string(),
  lat: z.number(),
  lng: z.number(),
  seq: z.number(),
});

export const createRouteSchema = z.object({
  body: z.object({
    code: z.string().min(2),
    name: z.string().min(3),
    origin: z.string().min(2),
    destination: z.string().min(2),
    distanceKm: z.number().positive(),
    stops: z.array(stopSchema).optional().default([]),
  }),
});

export const updateRouteSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    code: z.string().min(2).optional(),
    name: z.string().min(3).optional(),
    origin: z.string().min(2).optional(),
    destination: z.string().min(2).optional(),
    distanceKm: z.number().positive().optional(),
    stops: z.array(stopSchema).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const getRouteByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const queryRoutesSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    isActive: z.string().optional(),
    search: z.string().optional(),
  }),
});

export type CreateRouteInput = z.infer<typeof createRouteSchema>['body'];
export type UpdateRouteInput = z.infer<typeof updateRouteSchema>['body'];
export type QueryRoutesInput = z.infer<typeof queryRoutesSchema>['query'];
