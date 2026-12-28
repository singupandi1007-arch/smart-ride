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

      const frontPsiNum = Number(front_psi);
      const rearPsiNum = Number(rear_psi);
      const frontStatus = evaluateTyreStatus(frontPsiNum, Number(bike.recommended_front_psi));
      const rearStatus = evaluateTyreStatus(rearPsiNum, Number(bike.recommended_rear_psi));

      // Check previous reading to prevent duplicate alerts/vibrations for identical readings
      const [prevRows] = await pool.query(
        'SELECT front_psi, rear_psi, front_status, rear_status FROM tyre_pressure_records WHERE bike_id = ? ORDER BY recorded_at DESC LIMIT 1',
        [bike_id]
      );
      const prev = prevRows[0];
      const isDuplicateReading =
        prev &&
        Number(prev.front_psi) === frontPsiNum &&
        Number(prev.rear_psi) === rearPsiNum &&
        prev.front_status === frontStatus &&
        prev.rear_status === rearStatus;

      const [result] = await pool.query(
        `INSERT INTO tyre_pressure_records
         (user_id, bike_id, front_psi, rear_psi, front_status, rear_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, bike_id, frontPsiNum, rearPsiNum, frontStatus, rearStatus, notes || null]
      );

      let notificationTriggered = false;
      if (!isDuplicateReading) {
        if (frontStatus === 'Low Pressure' || rearStatus === 'Low Pressure') {
          await createNotification({
            userId: req.user.id,
            bikeId: bike.id,
            type: 'low_tyre_pressure',
            category: 'tyre',
            severity: 'warning',
            title: `SmartMoto – Low Tyre Pressure: ${bike.bike_name}`,
            message: `Front: ${frontPsiNum} PSI (${frontStatus}), Rear: ${rearPsiNum} PSI (${rearStatus}). Recommended: ${bike.recommended_front_psi}/${bike.recommended_rear_psi} PSI.`,
            vibrate: true,
          });
          notificationTriggered = true;
        }
        if (frontStatus === 'High Pressure' || rearStatus === 'High Pressure') {
          await createNotification({
            userId: req.user.id,
            bikeId: bike.id,
            type: 'high_tyre_pressure',
            category: 'tyre',
            severity: 'warning',
            title: `SmartMoto – High Tyre Pressure: ${bike.bike_name}`,
            message: `Front: ${frontPsiNum} PSI (${frontStatus}), Rear: ${rearPsiNum} PSI (${rearStatus}). Recommended: ${bike.recommended_front_psi}/${bike.recommended_rear_psi} PSI.`,
            vibrate: true,
          });
          notificationTriggered = true;
        }
      }

      const [record] = await pool.query('SELECT * FROM tyre_pressure_records WHERE id = ?', [
        result.insertId,
      ]);
      res.status(201).json({
        message: 'Tyre pressure recorded',
        record: record[0],
        notificationTriggered,
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to record tyre pressure.' });
    }
  }
);

module.exports = router;
