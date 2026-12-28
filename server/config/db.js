const mysql = require('mysql2/promise');
require('dotenv').config();

const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || 'smartride_db';

const pool = mysql.createPool({
  host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306,
  user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
  password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? '',
  database: dbName,
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true,
});

const testConnection = async () => {
  try {
    const conn = await pool.getConnection();
    console.log(`✅ MySQL connected to database: ${dbName}`);
    conn.release();
    return true;
  } catch (err) {
    console.error('MYSQL ERROR DETAILS:', {
      message: err.message,
      code: err.code,
      errno: err.errno,
      sqlState: err.sqlState,
    });
    return false;
  }
};

module.exports = { pool, testConnection };
