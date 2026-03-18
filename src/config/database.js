const sql    = require('mssql');
const config = require('./index');

let pool = null;

const poolConfig = {
  server:   config.db.server,
  port:     config.db.port,
  database: config.db.database,
  user:     config.db.user,
  password: config.db.password,
  pool:     config.db.pool,
  options: {
    trustServerCertificate: true,
    encrypt:                false,
    connectTimeout:         15000,
    requestTimeout:         15000,
  },
};

const connect = async () => {
  try {
    pool = await new sql.ConnectionPool(poolConfig).connect();
    pool.on('error', (err) => {
      console.error('[DB] Pool error:', err.message);
    });
    console.log(`[DB] Connected — ${config.db.server}/${config.db.database}`);
    return pool;
  } catch (err) {
    console.error('[DB] Connection failed:', err.message);
    throw err;
  }
};

const getPool = () => {
  if (!pool) throw new Error('Database pool chưa được khởi tạo. Gọi connect() trước.');
  return pool;
};

const healthCheck = async () => {
  try {
    const result = await getPool().request().query('SELECT 1 AS ok');
    return result.recordset[0].ok === 1;
  } catch {
    return false;
  }
};

const disconnect = async () => {
  if (pool) {
    await pool.close();
    pool = null;
    console.log('[DB] Connection pool closed');
  }
};

module.exports = { connect, getPool, healthCheck, disconnect, sql };