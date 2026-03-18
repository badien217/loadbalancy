const { Queue }     = require('bullmq');
const { getClient } = require('../config/redis');
const config        = require('../config');
const logger        = require('../utils/logger');

let queue = null;

const getQueue = () => {
  if (!queue) {
    queue = new Queue(config.queue.name, {
      connection: getClient(),
      defaultJobOptions: {
        attempts:    config.queue.attempts,
        backoff:     config.queue.backoff,
        timeout:     config.queue.jobTimeout,
        removeOnComplete: 100,  // giữ 100 completed jobs gần nhất
        removeOnFail:     200,  // giữ 200 failed jobs để debug
      },
    });
    logger.info(`[Queue] Producer ready — queue: ${config.queue.name}`);
  }
  return queue;
};

const addToQueue = async (jobData) => {
  const job = await getQueue().add('purchase', jobData, {
    // jobId unique theo idempotencyKey — tránh duplicate job
    jobId: jobData.idempotencyKey,
  });
  logger.debug('[Queue] Job added', { jobId: job.id, userId: jobData.userId });
  return job;
};

module.exports = { addToQueue, getQueue };