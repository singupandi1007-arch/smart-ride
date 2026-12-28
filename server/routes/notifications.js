const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/notifications/vapid-public-key
router.get('/vapid-public-key', (req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) {
    return res.status(503).json({ error: 'Web Push is not configured on the server.' });
  }
  res.json({ publicKey });
});

// POST /api/notifications/subscribe
router.post(
  '/subscribe',
  [
    body('endpoint').isString().notEmpty().withMessage('Push endpoint is required'),
    body('keys.p256dh').isString().notEmpty().withMessage('p256dh key is required'),
    body('keys.auth').isString().notEmpty().withMessage('auth key is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { endpoint, keys } = req.body;
    const userAgent = req.headers['user-agent'] ? String(req.headers['user-agent']).slice(0, 255) : null;

    try {
      await pool.query(
        `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE p256dh = VALUES(p256dh), auth = VALUES(auth), user_agent = VALUES(user_agent)`,
        [req.user.id, endpoint, keys.p256dh, keys.auth, userAgent]
      );
      res.status(201).json({ message: 'Push subscription saved' });
    } catch (err) {
      console.error('Push subscribe error:', err);
      res.status(500).json({ error: 'Failed to save push subscription.' });
    }
  }
);

// DELETE /api/notifications/unsubscribe
router.delete('/unsubscribe', async (req, res) => {
  const { endpoint } = req.body || {};
  try {
    if (endpoint) {
      await pool.query('DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?', [
        req.user.id,
        endpoint,
      ]);
    } else {
      await pool.query('DELETE FROM push_subscriptions WHERE user_id = ?', [req.user.id]);
    }
    res.json({ message: 'Push subscription removed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove push subscription.' });
  }
});

// GET /api/notifications
router.get('/', async (req, res) => {
  try {
    const [notifications] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
      [req.user.id]
    );
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

// PATCH /api/notifications/read-all (must be before /:id/read)
router.patch('/read-all', async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [req.user.id]);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark all notifications as read.' });
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

// DELETE /api/notifications - Clear all notifications for user
router.delete('/', async (req, res) => {
  try {
    await pool.query('DELETE FROM notifications WHERE user_id = ?', [req.user.id]);
    res.json({ message: 'All notifications cleared' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear notifications.' });
  }
});

// DELETE /api/notifications/:id - Delete a single notification
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM notifications WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ message: 'Notification deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete notification.' });
  }
});

module.exports = router;
