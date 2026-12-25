const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');
const { evaluateGpsPoint } = require('../utils/gps');
const { checkAndNotifyOilChange } = require('../utils/notifications');

const router = express.Router();
router.use(authMiddleware);

// POST /api/rides/start
router.post(
  '/start',
  [body('bike_id').isInt().withMessage('Valid bike_id is required')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { bike_id } = req.body;
    try {
      const [bikes] = await pool.query('SELECT id FROM bikes WHERE id = ? AND user_id = ?', [
        bike_id,
        req.user.id,
      ]);
      if (bikes.length === 0) {
        return res.status(404).json({ error: 'Bike not found.' });
      }

      const [result] = await pool.query(
        `INSERT INTO ride_sessions (user_id, bike_id, status) VALUES (?, ?, 'active')`,
        [req.user.id, bike_id]
      );

      const [rows] = await pool.query('SELECT * FROM ride_sessions WHERE id = ?', [result.insertId]);
      res.status(201).json({ message: 'Ride started', ride: rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Failed to start ride.' });
    }
  }
);

// POST /api/rides/:id/pause
router.post('/:id/pause', async (req, res) => {
  try {
    const [result] = await pool.query(
      `UPDATE ride_sessions SET status = 'paused', paused_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ? AND status = 'active'`,
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(400).json({ error: 'Active ride not found.' });
    }
    res.json({ message: 'Ride paused' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to pause ride.' });
  }
});

// POST /api/rides/:id/resume
router.post('/:id/resume', async (req, res) => {
  try {
    const [result] = await pool.query(
      `UPDATE ride_sessions SET status = 'active', paused_at = NULL
       WHERE id = ? AND user_id = ? AND status = 'paused'`,
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(400).json({ error: 'Paused ride not found.' });
    }
    res.json({ message: 'Ride resumed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to resume ride.' });
  }
});

// POST /api/rides/:id/gps - Record a GPS point with Haversine + drift/accuracy filtering
router.post(
  '/:id/gps',
  [
    body('latitude').isFloat({ min: -90, max: 90 }),
    body('longitude').isFloat({ min: -180, max: 180 }),
    body('accuracy_m').optional({ nullable: true }).isFloat({ min: 0 }),
    body('timestamp_ms').optional().isInt({ min: 0 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { id } = req.params;
    const { latitude, longitude, accuracy_m, timestamp_ms } = req.body;

    try {
      const [rides] = await pool.query(
        'SELECT * FROM ride_sessions WHERE id = ? AND user_id = ?',
        [id, req.user.id]
      );
      if (rides.length === 0) {
        return res.status(404).json({ error: 'Ride session not found.' });
      }
      const ride = rides[0];

      if (ride.status !== 'active') {
        return res.status(400).json({
          error: `Cannot add GPS distance while ride is ${ride.status}.`,
        });
      }

      // Fetch last valid GPS point for this ride
      const [prevPoints] = await pool.query(
        `SELECT latitude, longitude, UNIX_TIMESTAMP(recorded_at) * 1000 AS timestampMs
         FROM gps_distance_records
         WHERE ride_session_id = ? AND is_valid = TRUE
         ORDER BY id DESC LIMIT 1`,
        [id]
      );
      const prevPoint = prevPoints.length > 0 ? prevPoints[0] : null;

      const evaluation = evaluateGpsPoint(prevPoint, {
        latitude: Number(latitude),
        longitude: Number(longitude),
        accuracy_m: accuracy_m !== undefined ? Number(accuracy_m) : null,
        timestampMs: timestamp_ms ? Number(timestamp_ms) : Date.now(),
      });

      await pool.query(
        `INSERT INTO gps_distance_records
         (ride_session_id, latitude, longitude, accuracy_m, speed_kmh, segment_distance_km, is_valid, filter_reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          Number(latitude),
          Number(longitude),
          accuracy_m !== undefined ? Number(accuracy_m) : null,
          evaluation.speedKmh,
          evaluation.segmentDistanceKm,
          evaluation.isValid,
          evaluation.filterReason,
        ]
      );

      if (evaluation.isValid) {
        await pool.query(
          `UPDATE ride_sessions
           SET total_distance_km = total_distance_km + ?, valid_points_count = valid_points_count + 1
           WHERE id = ?`,
          [evaluation.segmentDistanceKm, id]
        );
      } else {
        await pool.query(
          `UPDATE ride_sessions SET filtered_points_count = filtered_points_count + 1 WHERE id = ?`,
          [id]
        );
      }

      const [updatedRide] = await pool.query('SELECT * FROM ride_sessions WHERE id = ?', [id]);
      res.json({
        evaluation,
        ride: updatedRide[0],
      });
    } catch (err) {
      console.error('GPS record error:', err);
      res.status(500).json({ error: 'Failed to process GPS point.' });
    }
  }
);

// POST /api/rides/:id/end - End ride, update bike odometer, check oil change notifications
router.post('/:id/end', async (req, res) => {
  const { id } = req.params;
  try {
    const [rides] = await pool.query(
      'SELECT * FROM ride_sessions WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    if (rides.length === 0) {
      return res.status(404).json({ error: 'Ride session not found.' });
    }
    const ride = rides[0];
    if (ride.status === 'completed') {
      return res.status(400).json({ error: 'Ride is already completed.' });
    }

    await pool.query(
      `UPDATE ride_sessions SET status = 'completed', ended_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );

    const addedKm = Number(ride.total_distance_km);
    if (addedKm > 0) {
      await pool.query(
        'UPDATE bikes SET current_odometer = current_odometer + ? WHERE id = ?',
        [addedKm, ride.bike_id]
      );
    }

    const [bikes] = await pool.query('SELECT * FROM bikes WHERE id = ?', [ride.bike_id]);
    const oilCheck = await checkAndNotifyOilChange(req.user.id, bikes[0]);

    const [endedRide] = await pool.query('SELECT * FROM ride_sessions WHERE id = ?', [id]);
    res.json({
      message: 'Ride completed',
      ride: endedRide[0],
      bike: bikes[0],
      oilCheck,
    });
  } catch (err) {
    console.error('End ride error:', err);
    res.status(500).json({ error: 'Failed to end ride.' });
  }
});

// GET /api/rides/bike/:bikeId - Ride history for a bike
router.get('/bike/:bikeId', async (req, res) => {
  try {
    const [rides] = await pool.query(
      'SELECT * FROM ride_sessions WHERE bike_id = ? AND user_id = ? ORDER BY started_at DESC LIMIT 50',
      [req.params.bikeId, req.user.id]
    );
    res.json({ rides });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch ride history.' });
  }
});

module.exports = router;
