const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./db');
const expressLayouts = require('express-ejs-layouts');
const apiRoutes = require('./routes/api');
const pageRoutes = require('./routes/pages');

const app = express();
const PORT = process.env.PORT || 3001;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Wait for DB connection
app.use(async (req, res, next) => {
  try {
    if (db && db.ready) await db.ready;
  } catch (err) {
    console.error('DB init failed', err);
    return res.status(500).json({ error: 'db init failed' });
  }
  next();
});

// API Routes
app.use('/api', apiRoutes);

// Frontend routes
app.use(pageRoutes);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`TinyLink listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
