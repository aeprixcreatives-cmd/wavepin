import http from 'http';
import { app } from './app';
import { initSocket } from './socket';
import { env } from './config/env';
import { logger } from './utils/logger';
import { connectDatabase, disconnectDatabase } from './config/database';
import { closeRedis } from './config/redis';
import { closeAllQueues } from './utils/queueAdapter';

const server = http.createServer(app);

// Attach Socket.IO
const io = initSocket(server);

// Start Server Function
async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    server.listen(env.PORT, () => {
      logger.info(`🚀 Wavepin Backend Server running in ${env.NODE_ENV} mode`);
      logger.info(`🌐 HTTP API: http://localhost:${env.PORT}${env.API_PREFIX}`);
      logger.info(`⚡ Socket.IO listening on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error('❌ Failed to start Wavepin backend server:', error);
    process.exit(1);
  }
}

// Graceful Shutdown
const handleShutdown = async (signal: string) => {
  logger.info(`⚠️ Received ${signal}. Starting graceful shutdown...`);

  server.close(async () => {
    logger.info('🛑 HTTP server closed');

    try {
      await closeAllQueues();
      await disconnectDatabase();
      await closeRedis();

      await new Promise<void>((resolve) => {
        io.close(() => {
          logger.info('🛑 Socket.IO closed');
          resolve();
        });
      });

      logger.info('👋 Graceful shutdown complete. Exiting process.');
      process.exit(0);
    } catch (err) {
      logger.error('❌ Error during shutdown:', err);
      process.exit(1);
    }
  });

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

startServer();
