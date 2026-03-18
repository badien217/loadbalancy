const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/flashSale.controller');
const validate   = require('../middlewares/validate');
const { buyLimiter } = require('../middlewares/rateLimiter');
const { buySchema, statusSchema } = require('../validations/flashSale.validation');

// GET  /flash-sale/status
router.get('/status',
  validate(statusSchema, 'query'),
  controller.getFlashSaleStatus
);

// POST /flash-sale/buy
router.post('/buy',
  buyLimiter,                       // rate limit chặt
  validate(buySchema, 'body'),      // validate input
  controller.buyFlashSale           // đẩy vào queue → 202
);

// GET  /flash-sale/order/:jobId   (client polling kết quả)
router.get('/order/:jobId',
  controller.getOrderResult
);

module.exports = router;