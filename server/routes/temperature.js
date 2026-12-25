const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();
router.use(authMiddleware);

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
      const thresholdC = Number(bike.max_engine_temp_c);
      const status = tempC > thresholdC ? 'High Temperature Warning' : 'Normal';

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

      if (status === 'High Temperature Warning') {
        await createNotification({
          userId: req.user.id,
          bikeId: bike.id,
          type: 'high_engine_temperature',
          severity: 'critical',
          title: `High Engine Temperature: ${bike.bike_name}`,
          message: `Recorded ${tempC}°C (threshold: ${thresholdC}°C)${is_sample_data ? ' [Demo Sample]' : ''}. Allow engine to cool down.`,
        });
      }

      const [record] = await pool.query('SELECT * FROM engine_temperature_records WHERE id = ?', [
        result.insertId,
      ]);
      res.status(201).json({ message: 'Engine temperature recorded', record: record[0] });
    } catch (err) {
      res.status(500).json({ error: 'Failed to record engine temperature.' });
    }
  }
);

module.exports = router;
