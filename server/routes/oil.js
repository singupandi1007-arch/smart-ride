const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/oil/bike/:bikeId - Oil change history + current status
router.get('/bike/:bikeId', async (req, res) => {
  try {
    const [bikes] = await pool.query('SELECT * FROM bikes WHERE id = ? AND user_id = ?', [
      req.params.bikeId,
      req.user.id,
    ]);
    if (bikes.length === 0) {
      return res.status(404).json({ error: 'Bike not found.' });
    }
    const bike = bikes[0];

    const [records] = await pool.query(
      'SELECT * FROM oil_change_records WHERE bike_id = ? ORDER BY changed_at DESC',
      [bike.id]
    );

    const travelled = Number(bike.current_odometer) - Number(bike.last_oil_change_odometer);
    const remaining = Math.max(0, Number(bike.oil_change_interval_km) - travelled);

    res.json({
      bike,
      summary: {
        lastOilChangeOdometer: Number(bike.last_oil_change_odometer),
        currentOdometer: Number(bike.current_odometer),
        intervalKm: Number(bike.oil_change_interval_km),
        travelledSinceOil: Number(travelled.toFixed(2)),
        remainingKm: Number(remaining.toFixed(2)),
      },
      records,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch oil change records.' });
  }
});

// POST /api/oil - Log a new oil change and reset bike's last_oil_change_odometer
router.post(
  '/',
  [
    body('bike_id').isInt().withMessage('Valid bike_id is required'),
    body('odometer_reading').isFloat({ min: 0 }).withMessage('Valid odometer reading is required'),
    body('oil_grade').optional().trim(),
    body('notes').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { bike_id, odometer_reading, oil_grade, notes } = req.body;
    try {
      const [bikes] = await pool.query('SELECT * FROM bikes WHERE id = ? AND user_id = ?', [
        bike_id,
        req.user.id,
      ]);
      if (bikes.length === 0) {
        return res.status(404).json({ error: 'Bike not found.' });
      }

      const odo = Number(odometer_reading);
      const [result] = await pool.query(
        `INSERT INTO oil_change_records (user_id, bike_id, odometer_reading, oil_grade, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, bike_id, odo, oil_grade || null, notes || null]
      );

      // Update bike's last_oil_change_odometer and current_odometer if higher
      const newCurrent = Math.max(Number(bikes[0].current_odometer), odo);
      await pool.query(
        `UPDATE bikes SET last_oil_change_odometer = ?, current_odometer = ? WHERE id = ?`,
        [odo, newCurrent, bike_id]
      );

      const [record] = await pool.query('SELECT * FROM oil_change_records WHERE id = ?', [
        result.insertId,
      ]);
      res.status(201).json({ message: 'Oil change recorded', record: record[0] });
    } catch (err) {
      res.status(500).json({ error: 'Failed to record oil change.' });
    }
  }
);

module.exports = router;
