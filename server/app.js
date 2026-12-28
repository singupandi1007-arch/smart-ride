const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const bikeRoutes = require('./routes/bikes');
const rideRoutes = require('./routes/rides');
const oilRoutes = require('./routes/oil');
const tyreRoutes = require('./routes/tyre');
const temperatureRoutes = require('./routes/temperature');
const notificationRoutes = require('./routes/notifications');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SmartRide API',
    webPushConfigured: Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/bikes', bikeRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/oil', oilRoutes);
app.use('/api/tyre', tyreRoutes);
app.use('/api/temperature', temperatureRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

module.exports = app;
