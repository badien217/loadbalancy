const express       = require('express');
const router        = express.Router();
const flashSaleRoute = require('./flashSale.route');
const { healthCheck: dbHealth }    = require('../config/database');
const { healthCheck: redisHealth } = require('../config/redis');

router.get('/health', async (_req, res) => {
  const [db, redis] = await Promise.all([dbHealth(), redisHealth()]);
  const status = db ? 200 : 503;
  res.status(status).json({
    status: db ? 'ok' : 'degraded',
    db,
    redis,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Flash sale routes
router.use('/flash-sale', flashSaleRoute);

module.exports = router;