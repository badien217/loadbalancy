const rateLimit = require('express-rate-limit');
const config    = require('../config');
const { tooMany } = require('../utils/response');
 
const globalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max:      config.rateLimit.max * 20, 
  standardHeaders: true,
  legacyHeaders:   false,
  handler: (_req, res) => tooMany(res, 'Quá nhiều request, thử lại sau'),
});
 
const buyLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, 
  max:      config.rateLimit.max,      
  standardHeaders: true,
  legacyHeaders:   false,
  handler: (_req, res) => tooMany(res, 'Bạn đang mua quá nhanh, thử lại sau'),
});
 
module.exports = { globalLimiter, buyLimiter };