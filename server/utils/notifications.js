const { pool } = require('../config/db');

const createNotification = async ({ userId, bikeId = null, type, severity = 'info', title, message }) => {
  const [result] = await pool.query(
    `INSERT INTO notifications (user_id, bike_id, type, severity, title, message)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, bikeId, type, severity, title, message]
  );
  return result.insertId;
};

/**
 * Evaluate oil change thresholds for a bike and trigger notifications if needed.
 * Thresholds:
 *   <= 0 km remaining   -> oil_change_due (critical)
 *   <= 100 km remaining -> oil_change_warning (warning)
 *   <= 200 km remaining -> upcoming_oil_change (info)
 */
const checkAndNotifyOilChange = async (userId, bike) => {
  const travelledSinceOil = Number(bike.current_odometer) - Number(bike.last_oil_change_odometer);
  const remainingKm = Number(bike.oil_change_interval_km) - travelledSinceOil;

  let type = null;
  let severity = 'info';
  let title = '';
  let message = '';

  if (remainingKm <= 0) {
    type = 'oil_change_due';
    severity = 'critical';
    title = `Oil Change Due: ${bike.bike_name}`;
    message = `Your ${bike.bike_name} has exceeded its ${bike.oil_change_interval_km} km oil change interval. Please change engine oil immediately.`;
  } else if (remainingKm <= 100) {
    type = 'oil_change_warning';
    severity = 'warning';
    title = `Oil Change Warning: ${bike.bike_name}`;
    message = `Only ${remainingKm.toFixed(1)} km remaining before your next oil change on ${bike.bike_name}.`;
  } else if (remainingKm <= 200) {
    type = 'upcoming_oil_change';
    severity = 'info';
    title = `Upcoming Oil Change: ${bike.bike_name}`;
    message = `${remainingKm.toFixed(1)} km remaining until your scheduled oil change on ${bike.bike_name}.`;
  }

  if (type) {
    // Avoid duplicate unread notifications of the same type for this bike
    const [existing] = await pool.query(
      `SELECT id FROM notifications
       WHERE user_id = ? AND bike_id = ? AND type = ? AND is_read = FALSE
       LIMIT 1`,
      [userId, bike.id, type]
    );
    if (existing.length === 0) {
      await createNotification({ userId, bikeId: bike.id, type, severity, title, message });
    }
  }

  return { travelledSinceOil, remainingKm };
};

module.exports = { createNotification, checkAndNotifyOilChange };
