const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/flashSale.controller');
const validate   = require('../middlewares/validate');
const { buyLimiter } = require('../middlewares/rateLimiter');
const { buySchema, statusSchema } = require('../validations/flashSale.validation');

router.get('/status',
  validate(statusSchema, 'query'),
  controller.getFlashSaleStatus
);

router.post('/buy',
  buyLimiter,                       
  validate(buySchema, 'body'),      
  controller.buyFlashSale           
);

router.get('/order/:jobId',
  controller.getOrderResult
);

module.exports = router;