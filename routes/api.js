const express = require('express');
const db = require('../db');
const { validateCode, genCode } = require('./utils');
const router = express.Router();

// Get current base URL
function getBaseUrl(req) {
  if (process.env.BASE_URL) return process.env.BASE_URL;
  const protocol = req.protocol;
  const host = req.get('host');
  return `${protocol}://${host}`;
}

// Create new link
router.post('/links', async (req, res) => {
  const { url, code } = req.body;
  if (!url) return res.status(400).json({ error: 'url is required' });

  // Validate URL
  try {
    new URL(url);
  } catch (err) {
    return res.status(400).json({ error: 'invalid url' });
  }

  let usedCode = code && code.trim();
  if (usedCode) {
    if (!validateCode(usedCode)) return res.status(400).json({ error: 'code must match [A-Za-z0-9]{6,8}' });
    // check exists
    const exists = await db.get(usedCode);
    if (exists) return res.status(409).json({ error: 'code already exists' });
  } else {
    // Retry collision (max 10)
    for (let i = 0; i < 10; i++) {
      const c = genCode(6);
      const exists = await db.get(c);
      if (!exists) { usedCode = c; break; }
    }
    if (!usedCode) return res.status(500).json({ error: 'could not generate code' });
  }

  const now = new Date().toISOString();
  try {
    await db.insert({ code: usedCode, url, created_at: now });
  } catch (err) {
    console.error('insert error', err);
    return res.status(500).json({ error: 'db error' });
  }

  const baseUrl = getBaseUrl(req);
  return res.status(201).json({ code: usedCode, url, clicks: 0, last_clicked: null, created_at: now, short: `${baseUrl}/${usedCode}` });
});

// API: list
router.get('/links', async (req, res) => {
  const rows = await db.list();
  const baseUrl = getBaseUrl(req);
  res.json(rows.map(r => ({ ...r, short: `${baseUrl}/${r.code}` })));
});

// API: get one (Stats)
router.get('/links/:code', async (req, res) => {
  const { code } = req.params;
  const row = await db.get(code);
  if (!row) return res.status(404).json({ error: 'not found' });
  const baseUrl = getBaseUrl(req);
  res.json({ ...row, short: `${baseUrl}/${row.code}` });
});

// API: delete
router.delete('/links/:code', async (req, res) => {
  const { code } = req.params;
  const changes = await db.remove(code);
  if (!changes) return res.status(404).json({ error: 'not found' });
  res.json({ ok: true });
});

module.exports = router;