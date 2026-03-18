const app                = require('./app');
const config             = require('./config');
const logger             = require('./utils/logger');
const { connect: connectDB, disconnect: disconnectDB } = require('./config/database');
const { connect: connectRedis, disconnect: disconnectRedis } = require('./config/redis');
const { startWorker, stopWorker } = require('./queue/worker');

let server;

const start = async () => {
  try {
    // 1. Kết nối SQL Server
    await connectDB();

    // 2. Kết nối Redis
    await connectRedis();

    // 3. Khởi động BullMQ worker
    startWorker();

    // 4. Start HTTP server
    server = app.listen(config.app.port, () => {
      logger.info(`[Server] Running on port ${config.app.port} — ${config.app.env}`);
    });

  } catch (err) {
    logger.error('[Server] Failed to start:', err.message);
    console.error(err);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  logger.info(`[Server] ${signal} received — shutting down gracefully...`);

  server.close(async () => {
    try {
      await stopWorker();

      await disconnectDB();
      await disconnectRedis();

      logger.info('[Server] Shutdown complete');
      process.exit(0);
    } catch (err) {
      logger.error('[Server] Shutdown error:', err.message);
      process.exit(1);
    }
  });

  // Force exit nếu quá 10s
  setTimeout(() => {
    logger.error('[Server] Force exit after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

// Catch unhandled errors — log rồi exit thay vì để app chạy trạng thái lạ
process.on('unhandledRejection', (reason) => {
  logger.error('[Server] Unhandled Rejection:', reason);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error('[Server] Uncaught Exception:', err.message);
  process.exit(1);
});

start();