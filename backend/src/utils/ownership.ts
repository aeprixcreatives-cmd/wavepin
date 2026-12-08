import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { AuthUser } from '@/types/express';
import { Role, TripStatus } from '@/types/enums';

export const isAdminOrOperator = (role: Role | string): boolean => {
  return role === Role.ADMIN || role === Role.OPERATOR;
};

/**
 * Verifies whether the actor can access or mutate a specific trip.
 * Admins/Operators have full access; Drivers/Conductors must be assigned to the trip or its vehicle.
 */
export const assertTripAccess = async (
  trip: { driverId: string; conductorId?: string | null; vehicleId: string },
  actor?: AuthUser,
): Promise<void> => {
  if (!actor) {
    throw new AppError(401, 'Unauthenticated user');
  }
  if (isAdminOrOperator(actor.role)) {
    return;
  }

  if (trip.driverId === actor.id || trip.conductorId === actor.id) {
    return;
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: trip.vehicleId },
    select: { assignedDriverId: true },
  });

  if (vehicle?.assignedDriverId === actor.id) {
    return;
  }

  throw new AppError(403, 'Forbidden: You are not assigned to this trip');
};

/**
 * Verifies whether the actor can push telemetry for a specific vehicle.
 * Admins/Operators have full access; Drivers/Conductors must be assigned to the vehicle
 * or an active IN_PROGRESS trip on that vehicle.
 */
export const assertVehicleAccess = async (
  vehicleId: string,
  assignedDriverId: string | null | undefined,
  actor?: AuthUser,
): Promise<void> => {
  if (!actor) {
    throw new AppError(401, 'Unauthenticated user');
  }
  if (isAdminOrOperator(actor.role)) {
    return;
  }
  if (assignedDriverId === actor.id) {
    return;
  }

  const activeTrip = await prisma.trip.findFirst({
    where: {
      vehicleId,
      status: TripStatus.IN_PROGRESS,
      OR: [{ driverId: actor.id }, { conductorId: actor.id }],
    },
    select: { id: true },
  });

  if (activeTrip) {
    return;
  }

  throw new AppError(403, 'Forbidden: You are not assigned to this vehicle');
};

/**
 * Parses an optional date string safely, throwing a clean 400 AppError on invalid formats.
 */
export const parseOptionalDate = (value: string | undefined, fieldName: string): Date | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, `Invalid ${fieldName} date format`);
  }
  return date;
};
