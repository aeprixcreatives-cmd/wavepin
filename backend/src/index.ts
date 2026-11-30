import http from 'http';
import { app } from './app';
import { initSocket } from './socket';
import { env } from './config/env';
import { logger } from './utils/logger';
import { connectDatabase, disconnectDatabase } from './config/database';
import { redis } from './config/redis';

const server = http.createServer(app);

// Attach Socket.IO
const io = initSocket(server);

// Start Server Function
async function startServer(): Promise<void> {
  try {
    // Connect to PostgreSQL database
    await connectDatabase();

    // Start listening on HTTP & WebSocket port
    server.listen(env.PORT, () => {
      logger.info(`🚀 PasaHero Backend Server running in ${env.NODE_ENV} mode`);
      logger.info(`🌐 HTTP API: http://localhost:${env.PORT}${env.API_PREFIX}`);
      logger.info(`⚡ Socket.IO listening on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error('❌ Failed to start PasaHero backend server:', error);
    process.exit(1);
  }
}

// Graceful Shutdown
const handleShutdown = async (signal: string) => {
  logger.info(`⚠️ Received ${signal}. Starting graceful shutdown...`);

  server.close(async () => {
    logger.info('🛑 HTTP and WebSocket server closed');

    try {
      // Disconnect Prisma
      await disconnectDatabase();

      // Disconnect Redis
      await redis.quit();
      logger.info('🔌 Redis connection closed');

      // Close Socket.IO
      io.close(() => {
        logger.info('🛑 Socket.IO closed');
      });

      logger.info('👋 Graceful shutdown complete. Exiting process.');
      process.exit(0);
    } catch (err) {
      logger.error('❌ Error during shutdown:', err);
      process.exit(1);
    }
  });

  // Force shutdown after timeout
  setTimeout(() => {
    logger.error('⏰ Shutdown timed out. Forcing process exit.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

process.on('unhandledRejection', (reason: Error) => {
  logger.error('💥 Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error: Error) => {
  logger.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

// Launch server
startServer();
