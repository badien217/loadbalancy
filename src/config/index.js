require('dotenv').config();

const config = {
  app: {
    env:    process.env.NODE_ENV || 'development',
    port:   parseInt(process.env.PORT, 10) || 3000,
    isDev:  process.env.NODE_ENV === 'development',
    isTest: process.env.NODE_ENV === 'test',
    isProd: process.env.NODE_ENV === 'production',
  },

  db: {
    server:   process.env.DB_SERVER   || 'localhost',
    port:     parseInt(process.env.DB_PORT, 10) || 1433,
    database: process.env.DB_NAME     || 'FlashSaleDB',
    user:     process.env.DB_USER     || 'sa',
    password: process.env.DB_PASSWORD || '',
    pool: {
      max:               parseInt(process.env.DB_POOL_MAX,  10) || 20,
      min:               parseInt(process.env.DB_POOL_MIN,  10) || 2,
      idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE, 10) || 30000,
    },
  },

  redis: {
    host:     process.env.REDIS_HOST     || '127.0.0.1',
    port:     parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    // prefix thủ công trong key — không dùng keyPrefix của ioredis
    keys: {
      stock:     'fs:stock',
      purchased: (userId) => `fs:bought:${userId}`,
    },
  },

  flashSale: {
    id:              parseInt(process.env.FLASH_SALE_ID,               10) || 1,
    productId:       parseInt(process.env.FLASH_SALE_PRODUCT_ID,       10) || 1,
    stock:           parseInt(process.env.FLASH_SALE_STOCK,            10) || 50,
    price:           parseInt(process.env.FLASH_SALE_PRICE,            10) || 19990000,
    durationMinutes: parseInt(process.env.FLASH_SALE_DURATION_MINUTES, 10) || 30,
  },

  queue: {
    name:        'flash-sale-orders',
    concurrency: parseInt(process.env.QUEUE_CONCURRENCY, 10) || 10,
    attempts:    parseInt(process.env.QUEUE_ATTEMPTS,    10) || 3,
    backoff: {
      type:  'exponential',
      delay: parseInt(process.env.QUEUE_BACKOFF_MS, 10) || 500,
    },
    jobTimeout: 10000,
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 10000,
    max:      parseInt(process.env.RATE_LIMIT_MAX,        10) || 5,
  },
};

module.exports = config;