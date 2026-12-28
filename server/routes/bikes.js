const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/bikes - List all bikes for logged-in user
router.get('/', async (req, res) => {
  try {
    const [bikes] = await pool.query(
      'SELECT * FROM bikes WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ bikes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bikes.' });
  }
});

// POST /api/bikes - Add a new bike
router.post(
  '/',
  [
    body('bike_name').trim().notEmpty().withMessage('Bike name is required'),
    body('brand').trim().notEmpty().withMessage('Brand is required'),
    body('model').trim().notEmpty().withMessage('Model is required'),
    body('registration_number').optional().trim(),
    body('last_oil_change_odometer')
      .isFloat({ min: 0 })
      .withMessage('Last oil change odometer must be >= 0'),
    body('oil_change_interval_km')
      .isFloat({ min: 100 })
      .withMessage('Oil change interval must be at least 100 km'),
    body('recommended_front_psi').optional().isFloat({ min: 10, max: 60 }),
    body('recommended_rear_psi').optional().isFloat({ min: 10, max: 60 }),
    body('min_engine_temp_c').optional().isFloat({ min: 0, max: 120 }),
    body('max_engine_temp_c').optional().isFloat({ min: 50, max: 200 }),
    body('critical_engine_temp_c').optional().isFloat({ min: 60, max: 250 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const {
      bike_name,
      brand,
      model,
      registration_number,
      last_oil_change_odometer,
      oil_change_interval_km,
      recommended_front_psi = 29,
      recommended_rear_psi = 33,
      min_engine_temp_c = 80,
      max_engine_temp_c = 105,
      critical_engine_temp_c = 120,
    } = req.body;

    try {
      const [result] = await pool.query(
        `INSERT INTO bikes (
          user_id, bike_name, brand, model, registration_number,
          last_oil_change_odometer, current_odometer, oil_change_interval_km,
          recommended_front_psi, recommended_rear_psi, min_engine_temp_c, max_engine_temp_c, critical_engine_temp_c
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          bike_name,
          brand,
          model,
          registration_number || null,
          Number(last_oil_change_odometer),
          Number(last_oil_change_odometer),
          Number(oil_change_interval_km),
          Number(recommended_front_psi),
          Number(recommended_rear_psi),
          Number(min_engine_temp_c),
          Number(max_engine_temp_c),
          Number(critical_engine_temp_c),
        ]
      );

      const [rows] = await pool.query('SELECT * FROM bikes WHERE id = ?', [result.insertId]);
      res.status(201).json({ message: 'Bike added successfully', bike: rows[0] });
    } catch (err) {
      console.error('Add bike error:', err);
      res.status(500).json({ error: 'Failed to add bike.' });
    }
  }
);

// PUT /api/bikes/:id - Update bike settings (thresholds, intervals, etc.)
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const {
    bike_name,
    brand,
    model,
    registration_number,
    oil_change_interval_km,
    recommended_front_psi,
    recommended_rear_psi,
    min_engine_temp_c,
    max_engine_temp_c,
    critical_engine_temp_c,
  } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM bikes WHERE id = ? AND user_id = ?', [
      id,
      req.user.id,
    ]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Bike not found.' });
    }

    const b = existing[0];
    await pool.query(
      `UPDATE bikes SET
        bike_name = ?, brand = ?, model = ?, registration_number = ?,
        oil_change_interval_km = ?, recommended_front_psi = ?,
        recommended_rear_psi = ?, min_engine_temp_c = ?, max_engine_temp_c = ?, critical_engine_temp_c = ?
       WHERE id = ? AND user_id = ?`,
      [
        bike_name ?? b.bike_name,
        brand ?? b.brand,
        model ?? b.model,
        registration_number !== undefined ? registration_number : b.registration_number,
        oil_change_interval_km ?? b.oil_change_interval_km,
        recommended_front_psi ?? b.recommended_front_psi,
        recommended_rear_psi ?? b.recommended_rear_psi,
        min_engine_temp_c ?? b.min_engine_temp_c,
        max_engine_temp_c ?? b.max_engine_temp_c,
        critical_engine_temp_c ?? b.critical_engine_temp_c,
        id,
        req.user.id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM bikes WHERE id = ?', [id]);
    res.json({ message: 'Bike updated', bike: updated[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update bike.' });
  }
});

// GET /api/bikes/:id/dashboard - Aggregated dashboard data for a bike
router.get('/:id/dashboard', async (req, res) => {
  const { id } = req.params;
  try {
    const [bikes] = await pool.query('SELECT * FROM bikes WHERE id = ? AND user_id = ?', [
      id,
      req.user.id,
    ]);
    if (bikes.length === 0) {
      return res.status(404).json({ error: 'Bike not found.' });
    }
    const bike = bikes[0];

    const travelledSinceOil = Number(bike.current_odometer) - Number(bike.last_oil_change_odometer);
    const remainingOilKm = Math.max(0, Number(bike.oil_change_interval_km) - travelledSinceOil);
    const oilProgressPct = Math.min(
      100,
      Math.max(0, (travelledSinceOil / Number(bike.oil_change_interval_km)) * 100)
    );

    let oilStatus = 'Normal';
    if (remainingOilKm <= 0) oilStatus = 'Oil Change Due';
    else if (remainingOilKm <= 100) oilStatus = 'Warning';
    else if (remainingOilKm <= 200) oilStatus = 'Upcoming';

    const [latestTyre] = await pool.query(
      'SELECT * FROM tyre_pressure_records WHERE bike_id = ? ORDER BY recorded_at DESC LIMIT 1',
      [id]
    );

    const [latestTemp] = await pool.query(
      'SELECT * FROM engine_temperature_records WHERE bike_id = ? ORDER BY recorded_at DESC LIMIT 1',
      [id]
    );

    const [recentRides] = await pool.query(
      'SELECT * FROM ride_sessions WHERE bike_id = ? ORDER BY started_at DESC LIMIT 7',
      [id]
    );

    const [recentAlerts] = await pool.query(
      `SELECT * FROM notifications WHERE user_id = ? AND (bike_id = ? OR bike_id IS NULL)
       ORDER BY created_at DESC LIMIT 5`,
      [req.user.id, id]
    );

    const [rideTotals] = await pool.query(
      'SELECT COALESCE(SUM(total_distance_km), 0) AS total_tracked_km, COUNT(*) AS total_rides FROM ride_sessions WHERE bike_id = ?',
      [id]
    );

    res.json({
      bike,
      oilSummary: {
        travelledSinceOil: Number(travelledSinceOil.toFixed(2)),
        remainingOilKm: Number(remainingOilKm.toFixed(2)),
        oilProgressPct: Number(oilProgressPct.toFixed(1)),
        oilStatus,
      },
      latestTyre: latestTyre[0] || null,
      latestTemp: latestTemp[0] || null,
      recentRides,
      recentAlerts,
      rideTotals: rideTotals[0],
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard.' });
  }
});

module.exports = router;
