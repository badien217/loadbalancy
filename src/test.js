const sql = require('mssql');

const config = {
  server:   'HOANGNAM',
  port:     1433,
  database: 'TestProduct',
  user:     'flashsale',
  password: 'Flash@123!',   // ← đổi thành password thật của bạn
  options: {
    trustServerCertificate: true,
    encrypt:                false,
  },
};

async function test() {
  try {
    console.log('Đang kết nối...');
    const pool = await new sql.ConnectionPool(config).connect();
    const result = await pool.request().query('SELECT @@SERVERNAME AS server, DB_NAME() AS db');
    console.log('Kết nối thành công:', result.recordset[0]);
    await pool.close();
  } catch (err) {
    console.error('Lỗi:', err.message);
  }
}

test();