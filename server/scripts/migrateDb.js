require('dotenv').config();
const { pool } = require('../config/db');

async function migrate({ closePool = false } = {}) {
  const queries = [
    `ALTER TABLE bikes ADD COLUMN min_engine_temp_c DECIMAL(5,2) NOT NULL DEFAULT 80.00 AFTER recommended_rear_psi`,
    `ALTER TABLE bikes ADD COLUMN critical_engine_temp_c DECIMAL(5,2) NOT NULL DEFAULT 120.00 AFTER max_engine_temp_c`,
    `ALTER TABLE engine_temperature_records MODIFY COLUMN status ENUM('Very Low Temperature', 'Normal', 'High Temperature Warning', 'Critical Temperature') NOT NULL`,
    `ALTER TABLE notifications MODIFY COLUMN type ENUM('upcoming_oil_change','oil_change_warning','oil_change_due','low_tyre_pressure','high_tyre_pressure','very_low_engine_temperature','high_engine_temperature','critical_engine_temperature') NOT NULL`,
    `ALTER TABLE notifications ADD COLUMN category VARCHAR(50) NOT NULL DEFAULT 'general' AFTER type`,
    `CREATE TABLE IF NOT EXISTS push_subscriptions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      endpoint VARCHAR(512) NOT NULL,
      p256dh VARCHAR(255) NOT NULL,
      auth VARCHAR(255) NOT NULL,
      user_agent VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_endpoint (user_id, endpoint),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_push_user (user_id)
    )`,
  ];

  for (const q of queries) {
    try {
      await pool.query(q);
    } catch (err) {
      // Ignore duplicate column error (ER_DUP_FIELDNAME 1060)
      if (err.errno !== 1060) {
        console.error('Migration error:', err.message);
      }
    }
  }

  if (closePool) {
    await pool.end();
  }
}

if (require.main === module) {
  migrate({ closePool: true })
    .then(() => console.log('✅ Database migration check complete.'))
    .catch((err) => {
      console.error('❌ Migration failed:', err.message);
      process.exit(1);
    });
}

module.exports = { migrate };
