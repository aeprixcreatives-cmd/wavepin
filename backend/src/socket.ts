import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { verifyAccessToken } from '@/utils/jwt';
import { isAccessTokenRevoked } from '@/utils/tokenStore';
import { prisma } from '@/config/database';
import { isAdminOrOperator } from '@/utils/ownership';
import { Role } from '@/types/enums';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
} from '@/types/socket';

let ioInstance: Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
> | null = null;

export const initSocket = (
  httpServer: HttpServer,
): Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData> => {
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim());

  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Socket Authentication Middleware — require valid non-revoked JWT & active user
  io.use(async (socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization;
      const token =
        socket.handshake.auth?.token ||
        (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : undefined);

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const user = verifyAccessToken(token);
      if (user.jti && (await isAccessTokenRevoked(user.jti))) {
        return next(new Error('Token has been revoked'));
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { isActive: true, role: true },
      });

      if (!dbUser || !dbUser.isActive) {
        return next(new Error('Account is inactive or missing'));
      }

      socket.data.user = { ...user, role: dbUser.role as Role };
      next();
    } catch (error: any) {
      logger.warn(`Socket authentication failed for id ${socket.id}: ${error.message}`);
      next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.user?.id || 'unknown';
    const userRole = socket.data.user?.role;
    logger.info(`🔌 Socket connected: ${socket.id} (User: ${userId}, Role: ${userRole})`);

    socket.on('subscribe:vehicle', async (vehicleId: string) => {
      if (!userRole) return;
      if (!isAdminOrOperator(userRole)) {
        const assigned = await prisma.vehicle.findFirst({
          where: {
            id: vehicleId,
            OR: [
              { assignedDriverId: userId },
              {
                trips: {
                  some: {
                    status: 'IN_PROGRESS',
                    OR: [{ driverId: userId }, { conductorId: userId }],
                  },
                },
              },
            ],
          },
          select: { id: true },
        });
        if (!assigned) {
          logger.warn(`Unauthorized subscribe:vehicle attempt to ${vehicleId} by ${userId}`);
          return;
        }
      }
      const room = `vehicle:${vehicleId}`;
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined room: ${room}`);
    });

    socket.on('unsubscribe:vehicle', (vehicleId: string) => {
      socket.leave(`vehicle:${vehicleId}`);
    });

    socket.on('subscribe:trip', async (tripId: string) => {
      if (!userRole) return;
      if (!isAdminOrOperator(userRole)) {
        const trip = await prisma.trip.findFirst({
          where: {
            id: tripId,
            OR: [
              { driverId: userId },
              { conductorId: userId },
              { vehicle: { assignedDriverId: userId } },
            ],
          },
          select: { id: true },
        });
        if (!trip) {
          logger.warn(`Unauthorized subscribe:trip attempt to ${tripId} by ${userId}`);
          return;
        }
      }
      const room = `trip:${tripId}`;
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined room: ${room}`);
    });

    socket.on('unsubscribe:trip', (tripId: string) => {
      socket.leave(`trip:${tripId}`);
    });

    socket.on('join:room', (room: string) => {
      if (!userRole || !isAdminOrOperator(userRole)) {
        logger.warn(`Unauthorized join:room attempt to ${room} by ${userId}`);
        return;
      }
      if (room === 'monitoring:alerts') {
        socket.join(room);
        logger.debug(`Socket ${socket.id} joined custom room: ${room}`);
      }
    });

    socket.on('leave:room', (room: string) => {
      socket.leave(room);
    });

    socket.on('disconnect', (reason) => {
      logger.info(`🔌 Socket disconnected: ${socket.id} (Reason: ${reason})`);
    });
  });

  ioInstance = io;
  return io;
};

export const getSocketServer = (): Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
> | null => {
  return ioInstance;
};
