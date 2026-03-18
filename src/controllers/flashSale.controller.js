const { addToQueue }        = require('../queue/producer');
const { getStatus }         = require('../services/flashSale.service');
const { ok, accepted, serverError } = require('../utils/response');
const logger                = require('../utils/logger');

// ─── GET /flash-sale/status ───────────────────────────────────────────────────
const getFlashSaleStatus = async (req, res, next) => {
  try {
    const data = await getStatus();
    return ok(res, data, 'Flash sale status');
  } catch (err) {
    next(err);
  }
};
const buyFlashSale = async (req, res, next) => {
  try {
    const { userId, quantity, idempotencyKey } = req.body;

    const job = await addToQueue({ userId, quantity, idempotencyKey });

    logger.info('[Controller] Job queued', { jobId: job.id, userId });

    return accepted(res, { jobId: job.id }, 'Yêu cầu mua đang được xử lý');
  } catch (err) {
    next(err);
  }
};

// ─── GET /flash-sale/order/:jobId ─────────────────────────────────────────────
// Client polling để biết kết quả sau khi nhận 202
const getOrderResult = async (req, res, next) => {
  try {
    const { Queue } = require('bullmq');
    const { getClient } = require('../config/redis');
    const config = require('../config');

    const queue = new Queue(config.queue.name, { connection: getClient() });
    const job   = await queue.getJob(req.params.jobId);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job không tồn tại' });
    }

    const state = await job.getState();

    if (state === 'completed') {
      return ok(res, { state, result: job.returnvalue }, 'Mua thành công');
    }

    if (state === 'failed') {
      return res.status(409).json({
        success: false,
        message: job.failedReason || 'Mua thất bại',
        state,
      });
    }

    // waiting / active / delayed
    return res.status(202).json({ success: true, state, message: 'Đang xử lý' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getFlashSaleStatus, buyFlashSale, getOrderResult };