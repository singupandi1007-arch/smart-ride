const webpush = require('web-push');
const { pool } = require('../config/db');

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@smartmoto.app';

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

const CATEGORY_MAP = {
  upcoming_oil_change: 'oil',
  oil_change_warning: 'oil',
  oil_change_due: 'oil',
  low_tyre_pressure: 'tyre',
  high_tyre_pressure: 'tyre',
  very_low_engine_temperature: 'temperature',
  high_engine_temperature: 'temperature',
  critical_engine_temperature: 'temperature',
};

const VIBRATION_TYPES = new Set([
  'low_tyre_pressure',
  'high_tyre_pressure',
  'very_low_engine_temperature',
  'high_engine_temperature',
  'critical_engine_temperature',
]);

const URL_MAP = {
  oil: '/oil',
  tyre: '/tyre',
  temperature: '/temperature',
  general: '/notifications',
};

const sendPushToUser = async (userId, payload) => {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return;

  try {
    const [subs] = await pool.query(
      'SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?',
      [userId]
    );
    if (subs.length === 0) return;

    const jsonPayload = JSON.stringify(payload);
    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            jsonPayload
          );
        } catch (err) {
          // Remove expired or unsubscribed endpoints
          if (err.statusCode === 404 || err.statusCode === 410) {
            await pool.query('DELETE FROM push_subscriptions WHERE id = ?', [sub.id]);
          } else {
            console.warn('Web Push delivery warning:', err.statusCode || err.message);
          }
        }
      })
    );
  } catch (err) {
    console.warn('sendPushToUser error:', err.message);
  }
};

const createNotification = async ({
  userId,
  bikeId = null,
  type,
  category,
  severity = 'info',
  title,
  message,
  vibrate,
}) => {
  const resolvedCategory = category || CATEGORY_MAP[type] || 'general';

  const [result] = await pool.query(
    `INSERT INTO notifications (user_id, bike_id, type, category, severity, title, message)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, bikeId, type, resolvedCategory, severity, title, message]
  );

  const shouldVibrate = vibrate !== undefined ? vibrate : VIBRATION_TYPES.has(type);
  const vibratePattern = shouldVibrate ? [200, 100, 200, 100, 300] : undefined;

  await sendPushToUser(userId, {
    appName: 'SmartMoto',
    title,
    body: message,
    category: resolvedCategory,
    type,
    severity,
    vibrate: vibratePattern,
    timestamp: new Date().toISOString(),
    icon: '/icon.svg',
    url: URL_MAP[resolvedCategory] || '/notifications',
    tag: `${type}-${bikeId || 'all'}`,
  });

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
    title = `SmartMoto – Oil Change Due: ${bike.bike_name}`;
    message = `Your ${bike.bike_name} has exceeded its ${bike.oil_change_interval_km} km oil change interval. Please change engine oil immediately.`;
  } else if (remainingKm <= 100) {
    type = 'oil_change_warning';
    severity = 'warning';
    title = `SmartMoto – Oil Change Warning: ${bike.bike_name}`;
    message = `Only ${remainingKm.toFixed(1)} km remaining before your next oil change on ${bike.bike_name}.`;
  } else if (remainingKm <= 200) {
    type = 'upcoming_oil_change';
    severity = 'info';
    title = `SmartMoto – Upcoming Oil Change: ${bike.bike_name}`;
    message = `${remainingKm.toFixed(1)} km remaining until your scheduled oil change on ${bike.bike_name}.`;
  }

  if (type) {
    const [existing] = await pool.query(
      `SELECT id FROM notifications
       WHERE user_id = ? AND bike_id = ? AND type = ? AND is_read = FALSE
       LIMIT 1`,
      [userId, bike.id, type]
    );
    if (existing.length === 0) {
      await createNotification({
        userId,
        bikeId: bike.id,
        type,
        category: 'oil',
        severity,
        title,
        message,
      });
    }
  }

  return { travelledSinceOil, remainingKm };
};

module.exports = { createNotification, checkAndNotifyOilChange, sendPushToUser };
