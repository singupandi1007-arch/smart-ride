const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();
router.use(authMiddleware);

const evaluateTyreStatus = (actualPsi, recommendedPsi) => {
  const diff = actualPsi - recommendedPsi;
  if (diff < -2) return 'Low Pressure';
  if (diff > 3) return 'High Pressure';
  return 'Normal';
};

// GET /api/tyre/bike/:bikeId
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
      'SELECT * FROM tyre_pressure_records WHERE bike_id = ? ORDER BY recorded_at DESC LIMIT 30',
      [req.params.bikeId]
    );
    res.json({ bike: bikes[0], records });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tyre pressure history.' });
  }
});

// POST /api/tyre
router.post(
  '/',
  [
    body('bike_id').isInt().withMessage('Valid bike_id is required'),
    body('front_psi').isFloat({ min: 5, max: 80 }).withMessage('Front PSI must be between 5 and 80'),
    body('rear_psi').isFloat({ min: 5, max: 80 }).withMessage('Rear PSI must be between 5 and 80'),
    body('notes').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { bike_id, front_psi, rear_psi, notes } = req.body;
    try {
      const [bikes] = await pool.query('SELECT * FROM bikes WHERE id = ? AND user_id = ?', [
        bike_id,
        req.user.id,
      ]);
      if (bikes.length === 0) {
        return res.status(404).json({ error: 'Bike not found.' });
      }
      const bike = bikes[0];

      const frontStatus = evaluateTyreStatus(Number(front_psi), Number(bike.recommended_front_psi));
      const rearStatus = evaluateTyreStatus(Number(rear_psi), Number(bike.recommended_rear_psi));

      const [result] = await pool.query(
        `INSERT INTO tyre_pressure_records
         (user_id, bike_id, front_psi, rear_psi, front_status, rear_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, bike_id, Number(front_psi), Number(rear_psi), frontStatus, rearStatus, notes || null]
      );

      // Trigger notifications if abnormal
      if (frontStatus === 'Low Pressure' || rearStatus === 'Low Pressure') {
        await createNotification({
          userId: req.user.id,
          bikeId: bike.id,
          type: 'low_tyre_pressure',
          severity: 'warning',
          title: `Low Tyre Pressure: ${bike.bike_name}`,
          message: `Front: ${front_psi} PSI (${frontStatus}), Rear: ${rear_psi} PSI (${rearStatus}). Recommended: ${bike.recommended_front_psi}/${bike.recommended_rear_psi} PSI.`,
        });
      }
      if (frontStatus === 'High Pressure' || rearStatus === 'High Pressure') {
        await createNotification({
          userId: req.user.id,
          bikeId: bike.id,
          type: 'high_tyre_pressure',
          severity: 'warning',
          title: `High Tyre Pressure: ${bike.bike_name}`,
          message: `Front: ${front_psi} PSI (${frontStatus}), Rear: ${rear_psi} PSI (${rearStatus}). Recommended: ${bike.recommended_front_psi}/${bike.recommended_rear_psi} PSI.`,
        });
      }

      const [record] = await pool.query('SELECT * FROM tyre_pressure_records WHERE id = ?', [
        result.insertId,
      ]);
      res.status(201).json({ message: 'Tyre pressure recorded', record: record[0] });
    } catch (err) {
      res.status(500).json({ error: 'Failed to record tyre pressure.' });
    }
  }
);

module.exports = router;
