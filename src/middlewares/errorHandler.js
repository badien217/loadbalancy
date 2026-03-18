const logger = require('../utils/logger');
const errorHandler = (err, req, res, next) => {
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error:   err.code || 'BUSINESS_ERROR',
    });
  }

  // Lỗi SQL Server
  if (err.code === 'EREQUEST' || err.code === 'ECONNRESET') {
    logger.error('[DB Error]', { message: err.message, url: req.url });
    return res.status(503).json({
      success: false,
      message: 'Database tạm thời không khả dụng',
      error:   'DB_ERROR',
    });
  }

  // Lỗi không xác định
  logger.error('[Unhandled Error]', {
    message: err.message,
    stack:   err.stack,
    url:     req.url,
    method:  req.method,
  });

  return res.status(500).json({
    success: false,
    message: 'Lỗi hệ thống',
    error:   'INTERNAL_ERROR',
  });
};

module.exports = errorHandler;