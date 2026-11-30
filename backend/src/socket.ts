import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { verifyAccessToken } from '@/utils/jwt';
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

  // Socket Authentication Middleware — require valid JWT
  io.use((socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>, next) => {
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
      socket.data.user = user;
      next();
    } catch (error: any) {
      logger.warn(`Socket authentication failed for id ${socket.id}: ${error.message}`);
      next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.user?.id || 'unknown';
    const userRole = socket.data.user?.role;
    logger.info(`🔌 Socket connected: ${socket.id} (User: ${userId})`);

    // Room subscription handlers
    socket.on('subscribe:vehicle', (vehicleId: string) => {
      const room = `vehicle:${vehicleId}`;
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined room: ${room}`);
    });

    socket.on('unsubscribe:vehicle', (vehicleId: string) => {
      const room = `vehicle:${vehicleId}`;
      socket.leave(room);
      logger.debug(`Socket ${socket.id} left room: ${room}`);
    });

    socket.on('subscribe:trip', (tripId: string) => {
      const room = `trip:${tripId}`;
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined room: ${room}`);
    });

    socket.on('unsubscribe:trip', (tripId: string) => {
      const room = `trip:${tripId}`;
      socket.leave(room);
      logger.debug(`Socket ${socket.id} left room: ${room}`);
    });

    socket.on('join:room', (room: string) => {
      if (room === 'monitoring:alerts' && userRole !== 'ADMIN' && userRole !== 'OPERATOR') {
        logger.warn(`Unauthorized join:room attempt to ${room} by ${userId}`);
        return;
      }
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined custom room: ${room}`);
    });

    socket.on('leave:room', (room: string) => {
      socket.leave(room);
      logger.debug(`Socket ${socket.id} left custom room: ${room}`);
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
