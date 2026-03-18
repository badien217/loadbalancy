const { v4: uuidv4 } = require('uuid');
const { getPool, sql } = require('../config/database');
const { getClient, isReady } = require('../config/redis');
const config = require('../config');
const logger = require('../utils/logger');

// ─── Custom errors ────────────────────────────────────────────────────────────
class AppError extends Error {
  constructor(message, code, statusCode = 400) {
    super(message);
    this.code       = code;
    this.statusCode = statusCode;
  }
}

const Err = {
  NOT_FOUND:        () => new AppError('Flash sale không tồn tại', 'NOT_FOUND', 404),
  INACTIVE:         () => new AppError('Flash sale chưa bắt đầu hoặc đã kết thúc', 'SALE_INACTIVE', 400),
  OUT_OF_STOCK:     () => new AppError('Sản phẩm đã hết hàng', 'OUT_OF_STOCK', 409),
  ALREADY_BOUGHT:   () => new AppError('Bạn đã mua sản phẩm này rồi', 'ALREADY_PURCHASED', 409),
  DUPLICATE_ORDER:  () => new AppError('Đơn hàng đã được xử lý', 'DUPLICATE_ORDER', 409),
};

const LUA_DECR_STOCK = `
local val = redis.call('GET', KEYS[1])
if val == false then return -2 end
if tonumber(val) <= 0 then return -1 end
return redis.call('DECR', KEYS[1])
`;

const getStatus = async (flashSaleId = config.flashSale.id) => {
  const pool   = getPool();
  const result = await pool.request()
    .input('id', sql.BigInt, flashSaleId)
    .query(`
      SELECT
        fs.id,
        fs.product_id,
        p.name          AS product_name,
        p.sku,
        fs.sale_price,
        p.original_price,
        fs.total_stock,
        fs.remaining_stock,
        fs.max_per_user,
        fs.starts_at,
        fs.ends_at,
        fs.status,
        DATEDIFF(SECOND, GETUTCDATE(), fs.ends_at) AS seconds_remaining
      FROM flash_sales fs
      JOIN products p ON p.id = fs.product_id
      WHERE fs.id = @id
    `);

  if (!result.recordset.length) throw Err.NOT_FOUND();

  const sale = result.recordset[0];

  let remainingStock = sale.remaining_stock;
  if (isReady()) {
    const redisVal = await getClient().get(config.redis.keys.stock);
    if (redisVal !== null) remainingStock = parseInt(redisVal, 10);
  }

  return {
    ...sale,
    remaining_stock: Math.max(0, remainingStock),
    sold_out:        remainingStock <= 0,
    is_active:       sale.status === 'active' && sale.seconds_remaining > 0,
  };
};

const _buyWithRedis = async (redis, userId, flashSale) => {
  const purchasedKey = config.redis.keys.purchased(userId);

  const isNew = await redis.set(purchasedKey, '1', 'EX', 86400, 'NX');
  if (isNew === null) throw Err.ALREADY_BOUGHT();

  const remaining = await redis.eval(LUA_DECR_STOCK, 1, config.redis.keys.stock);

  if (remaining === -1 || remaining === -2) {
    await redis.del(purchasedKey); // rollback flag
    throw Err.OUT_OF_STOCK();
  }

  try {
    const order = await _createOrder(userId, flashSale);
    logger.info('[Buy] Redis path success', { userId, orderId: order.id, remaining });
    return order;
  } catch (dbErr) {
    await redis.incr(config.redis.keys.stock);
    await redis.del(purchasedKey);
    throw dbErr;
  }
};

const _buyWithDB = async (userId, flashSale) => {
  const pool        = getPool();
  const transaction = new sql.Transaction(pool);

  await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

  try {
    const request = new sql.Request(transaction);

    const lockResult = await request
      .input('id', sql.BigInt, flashSale.id)
      .query(`
        SELECT remaining_stock, status, ends_at
        FROM flash_sales WITH (UPDLOCK, ROWLOCK)
        WHERE id = @id
      `);

    const locked = lockResult.recordset[0];

    if (locked.status !== 'active' || new Date(locked.ends_at) <= new Date()) {
      throw Err.INACTIVE();
    }
    if (locked.remaining_stock <= 0) throw Err.OUT_OF_STOCK();

    const dupCheck = await new sql.Request(transaction)
      .input('userId',      sql.BigInt, userId)
      .input('flashSaleId', sql.BigInt, flashSale.id)
      .query(`SELECT id FROM orders WHERE user_id = @userId AND flash_sale_id = @flashSaleId`);

    if (dupCheck.recordset.length) throw Err.ALREADY_BOUGHT();

    // Trừ stock
    await new sql.Request(transaction)
      .input('id', sql.BigInt, flashSale.id)
      .query(`UPDATE flash_sales SET remaining_stock = remaining_stock - 1 WHERE id = @id`);

    // Tạo đơn
    const order = await _insertOrder(new sql.Request(transaction), userId, flashSale);

    await transaction.commit();
    logger.info('[Buy] DB path success', { userId, orderId: order.id });
    return order;
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
};
const _createOrder = async (userId, flashSale) => {
  return _insertOrder(new sql.Request(getPool()), userId, flashSale);
};

const _insertOrder = async (request, userId, flashSale) => {
  const orderId      = uuidv4();
  const orderCode    = `FS-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${orderId.slice(0,6).toUpperCase()}`;
  const totalAmount  = flashSale.sale_price * 1;

  await request
    .input('id',             sql.NVarChar(36),  orderId)
    .input('orderCode',      sql.NVarChar(30),  orderCode)
    .input('userId',         sql.BigInt,        userId)
    .input('flashSaleId',    sql.BigInt,        flashSale.id)
    .input('productId',      sql.BigInt,        flashSale.product_id)
    .input('quantity',       sql.TinyInt,       1)
    .input('unitPrice',      sql.Decimal(15,0), flashSale.sale_price)
    .input('totalAmount',    sql.Decimal(15,0), totalAmount)
    .input('idempotencyKey', sql.NVarChar(64),  uuidv4())
    .query(`
      INSERT INTO orders
        (id, order_code, user_id, flash_sale_id, product_id, quantity, unit_price, total_amount, status, idempotency_key)
      VALUES
        (@id, @orderCode, @userId, @flashSaleId, @productId, @quantity, @unitPrice, @totalAmount, 'confirmed', @idempotencyKey)
    `);

  return { id: orderId, order_code: orderCode, user_id: userId, total_amount: totalAmount };
};

const purchase = async ({ userId, idempotencyKey }) => {
  const pool = getPool();

  const result = await pool.request()
    .input('id', sql.BigInt, config.flashSale.id)
    .query(`SELECT * FROM flash_sales WHERE id = @id`);

  if (!result.recordset.length) throw Err.NOT_FOUND();
  const flashSale = result.recordset[0];

  if (flashSale.status !== 'active') throw Err.INACTIVE();
  if (new Date(flashSale.ends_at) <= new Date()) throw Err.INACTIVE();

  const dupKey = await pool.request()
    .input('key', sql.NVarChar(64), idempotencyKey)
    .query(`SELECT id, order_code FROM orders WHERE idempotency_key = @key`);

  if (dupKey.recordset.length) {
    return { ...dupKey.recordset[0], idempotent: true };
  }

  const redis = isReady() ? getClient() : null;
  return redis
    ? _buyWithRedis(redis, userId, flashSale)
    : _buyWithDB(userId, flashSale);
};

module.exports = { getStatus, purchase, AppError };