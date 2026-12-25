const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'smartride_db',
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true,
});

const testConnection = async () => {
  try {
    const conn = await pool.getConnection();
    console.log(`✅ MySQL connected to database: ${process.env.DB_NAME || 'smartride_db'}`);
    conn.release();
    return true;
  } catch (err) {
    console.error('MYSQL ERROR DETAILS:', {
      message: err.message,
      code: err.code,
      errno: err.errno,
      sqlState: err.sqlState
    });
    return false;
  }
};

module.exports = { pool, testConnection };
// Railway deployment trigger