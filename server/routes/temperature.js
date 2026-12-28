const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();
router.use(authMiddleware);

const classifyTemperature = (tempC, minTempC, maxTempC, criticalTempC) => {
  if (tempC < minTempC) return 'Very Low Temperature';
  if (tempC <= maxTempC) return 'Normal';
  if (tempC <= criticalTempC) return 'High Temperature Warning';
  return 'Critical Temperature';
};

// GET /api/temperature/bike/:bikeId
router.get('/bike/:bikeId', async (req, res) => {
  try {
    const [bikes] = await pool.query('SELECT * FROM bikes WHERE id = ? AND user_id = ?', [
      req.params.bikeId,
      req.user.id,
    ]);
    if (bikes.length === 0) {
      return res.status(404).json({ error: 'Bike not found.' });
    }

    const [records] = await pool.query(
      'SELECT * FROM engine_temperature_records WHERE bike_id = ? ORDER BY recorded_at DESC LIMIT 30',
      [req.params.bikeId]
    );
    res.json({ bike: bikes[0], records });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch engine temperature history.' });
  }
});

// POST /api/temperature
router.post(
  '/',
  [
    body('bike_id').isInt().withMessage('Valid bike_id is required'),
    body('temperature_c')
      .isFloat({ min: -20, max: 250 })
      .withMessage('Temperature must be between -20°C and 250°C'),
    body('is_sample_data').optional().isBoolean(),
    body('measurement_source').optional().trim(),
    body('notes').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const {
      bike_id,
      temperature_c,
      is_sample_data = false,
      measurement_source = 'External Thermometer',
      notes,
    } = req.body;

    try {
      const [bikes] = await pool.query('SELECT * FROM bikes WHERE id = ? AND user_id = ?', [
        bike_id,
        req.user.id,
      ]);
      if (bikes.length === 0) {
        return res.status(404).json({ error: 'Bike not found.' });
      }
      const bike = bikes[0];

      const tempC = Number(temperature_c);
      const minTempC = bike.min_engine_temp_c !== undefined ? Number(bike.min_engine_temp_c) : 80;
      const maxTempC = Number(bike.max_engine_temp_c) || 105;
      const criticalTempC =
        bike.critical_engine_temp_c !== undefined ? Number(bike.critical_engine_temp_c) : Math.max(maxTempC + 15, 120);

      const status = classifyTemperature(tempC, minTempC, maxTempC, criticalTempC);
      const thresholdC = status === 'Very Low Temperature' ? minTempC : status === 'Critical Temperature' ? criticalTempC : maxTempC;

      const [prevRows] = await pool.query(
        'SELECT temperature_c, status FROM engine_temperature_records WHERE bike_id = ? ORDER BY recorded_at DESC LIMIT 1',
        [bike_id]
      );
      const prev = prevRows[0];
      const isDuplicateAbnormal =
        prev && prev.status === status && Number(prev.temperature_c) === tempC;

      const [result] = await pool.query(
        `INSERT INTO engine_temperature_records
         (user_id, bike_id, temperature_c, threshold_c, status, is_sample_data, measurement_source, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          bike_id,
          tempC,
          thresholdC,
          status,
          Boolean(is_sample_data),
          is_sample_data ? 'Demo Sample Mode' : measurement_source,
          notes || null,
        ]
      );

      let notificationTriggered = false;
      if (!isDuplicateAbnormal && status !== 'Normal') {
        const sampleSuffix = is_sample_data ? ' [Demo Sample]' : '';
        if (status === 'Very Low Temperature') {
          await createNotification({
            userId: req.user.id,
            bikeId: bike.id,
            type: 'very_low_engine_temperature',
            category: 'temperature',
            severity: 'warning',
            title: 'SmartMoto – Very Low Engine Temperature',
            message: `Engine temperature is below ${minTempC}°C. Current reading: ${tempC}°C.${sampleSuffix}`,
            vibrate: true,
          });
          notificationTriggered = true;
        } else if (status === 'High Temperature Warning') {
          await createNotification({
            userId: req.user.id,
            bikeId: bike.id,
            type: 'high_engine_temperature',
            category: 'temperature',
            severity: 'warning',
            title: `SmartMoto – High Engine Temperature: ${bike.bike_name}`,
            message: `Recorded ${tempC}°C (threshold: ${maxTempC}°C)${sampleSuffix}. Allow engine to cool down.`,
            vibrate: true,
          });
          notificationTriggered = true;
        } else if (status === 'Critical Temperature') {
          await createNotification({
            userId: req.user.id,
            bikeId: bike.id,
            type: 'critical_engine_temperature',
            category: 'temperature',
            severity: 'critical',
            title: `SmartMoto – Critical Engine Temperature: ${bike.bike_name}`,
            message: `Critical reading ${tempC}°C exceeds ${criticalTempC}°C${sampleSuffix}. Stop riding and cool the engine immediately.`,
            vibrate: true,
          });
          notificationTriggered = true;
        }
      }

      const [record] = await pool.query('SELECT * FROM engine_temperature_records WHERE id = ?', [
        result.insertId,
      ]);
      res.status(201).json({
        message: 'Engine temperature recorded',
        record: record[0],
        notificationTriggered,
      });
    } catch (err) {
      console.error('Temperature record error:', err);
      res.status(500).json({ error: 'Failed to record engine temperature.' });
    }
  }
);

module.exports = router;
