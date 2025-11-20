const express = require('express');
const db = require('../db');
const router = express.Router();

// Helper to get base URL
function getBaseUrl(req) {
  if (process.env.BASE_URL) return process.env.BASE_URL;
  const protocol = req.protocol;
  const host = req.get('host');
  return `${protocol}://${host}`;
}

// Healthcheck
router.get('/healthz', (req, res) => {
  const uptime = process.uptime();
  const mem = process.memoryUsage();
  res.json({
    ok: true,
    version: '1.0',
    node: process.version,
    platform: process.platform,
    uptime_seconds: Math.floor(uptime),
    memory: {
      rss: mem.rss,
      heapTotal: mem.heapTotal,
      heapUsed: mem.heapUsed
    }
  });
});

// Dashboard page
router.get('/', async (req, res) => {
  const rows = await db.list();
  const baseUrl = getBaseUrl(req);
  res.render('index', { links: rows, baseUrl });
});

// Stats page
router.get('/code/:code', async (req, res) => {
  const { code } = req.params;
  const row = await db.get(code);
  if (!row) return res.status(404).render('404', { message: 'Code not found' });
  const baseUrl = getBaseUrl(req);
  res.render('stats', { link: { ...row, short: `${baseUrl}/${row.code}` } });
});

// Redirect route (must be after /code)
router.get('/:code', async (req, res) => {
  const { code } = req.params;
  const row = await db.get(code);
  if (!row) return res.status(404).render('404', { message: 'Code not found' });

  const now = new Date().toISOString();
  // Note: db.incrementClick ensures total-click count and last clicked time update
  await db.incrementClick(code, now);
  res.redirect(302, row.url);
});

// 404 handler (must be placed last in the router)
router.use((req, res) => {
  res.status(404).render('404', { message: 'Page not found' });
});

module.exports = router;