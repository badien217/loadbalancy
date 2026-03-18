const { Worker } = require('bullmq');
const { getClient }         = require('../config/redis');
const { purchase, AppError } = require('../services/flashSale.service');
const config = require('../config');
const logger = require('../utils/logger');

let worker = null;

const startWorker = () => {
  worker = new Worker(
    config.queue.name,
    async (job) => {
      const { userId, idempotencyKey } = job.data;
      logger.info('[Worker] Processing job', { jobId: job.id, userId });

      const order = await purchase({ userId, idempotencyKey });

      logger.info('[Worker] Job done', { jobId: job.id, orderId: order.id });
      return order;
    },
    {
      connection:  getClient(),
      concurrency: config.queue.concurrency, 
    }
  );

  worker.on('completed', (job, result) => {
    logger.info('[Worker] Completed', { jobId: job.id, orderId: result?.id });
  });

  worker.on('failed', (job, err) => {
    const shouldRetry = !(err instanceof AppError);
    logger.warn('[Worker] Failed', {
      jobId:  job?.id,
      reason: err.message,
      retry:  shouldRetry,
    });
  });

  worker.on('error', (err) => {
    logger.error('[Worker] Error', { message: err.message });
  });

  logger.info(`[Worker] Started — concurrency: ${config.queue.concurrency}`);
  return worker;
};

const stopWorker = async () => {
  if (worker) {
    await worker.close();
    logger.info('[Worker] Stopped');
  }
};

module.exports = { startWorker, stopWorker };