const path = require('path');
const DATABASE_URL = process.env.DATABASE_URL || path.join(__dirname, 'data.db');

let impl = null;

function isPostgres(url) {
  return typeof url === 'string' && (url.startsWith('postgres:') || url.startsWith('postgresql:'));
}

if (isPostgres(DATABASE_URL)) {
  // Postgres implementation (async)
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: DATABASE_URL });

  async function init() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS links (
        code TEXT PRIMARY KEY,
        url TEXT NOT NULL,
        clicks INTEGER DEFAULT 0,
        last_clicked TIMESTAMP,
        created_at TIMESTAMP NOT NULL
      );
    `);
  }

  impl = {
    ready: init(),
    async list() {
      const r = await pool.query('SELECT code, url, clicks, last_clicked, created_at FROM links ORDER BY created_at DESC');
      return r.rows;
    },
    async get(code) {
      const r = await pool.query('SELECT code, url, clicks, last_clicked, created_at FROM links WHERE code = $1', [code]);
      return r.rows[0];
    },
    async insert({ code, url, created_at }) {
      await pool.query('INSERT INTO links(code, url, clicks, last_clicked, created_at) VALUES ($1,$2,0,NULL,$3)', [code, url, created_at]);
    },
    async remove(code) {
      const r = await pool.query('DELETE FROM links WHERE code = $1', [code]);
      return r.rowCount;
    },
    async incrementClick(code, now) {
      await pool.query('UPDATE links SET clicks = clicks + 1, last_clicked = $1 WHERE code = $2', [now, code]);
    }
  };

 } else {
  // SQLite implementation using better-sqlite3 (synchronous)
  const Database = require("better-sqlite3");
  const dbPath = DATABASE_URL || path.join(__dirname, "data.db");
  const db = new Database(dbPath);

  function init() {
    try {
      db.prepare(`
        CREATE TABLE IF NOT EXISTS links (
          code TEXT PRIMARY KEY,
          url TEXT NOT NULL,
          clicks INTEGER DEFAULT 0,
          last_clicked TEXT,
          created_at TEXT NOT NULL
        );
      `).run();

      return Promise.resolve();
    } catch (err) {
      return Promise.reject(err);
    }
  }

  impl = {
    ready: init(),

    async list() {
      try {
        const rows = db
          .prepare(
            "SELECT code, url, clicks, last_clicked, created_at FROM links ORDER BY created_at DESC"
          )
          .all();
        return rows;
      } catch (err) {
        throw err;
      }
    },

    async get(code) {
      try {
        const row = db
          .prepare(
            "SELECT code, url, clicks, last_clicked, created_at FROM links WHERE code = ?"
          )
          .get(code);
        return row;
      } catch (err) {
        throw err;
      }
    },

    async insert({ code, url, created_at }) {
      try {
        const stmt = db.prepare(
          "INSERT INTO links (code, url, clicks, last_clicked, created_at) VALUES (?, ?, 0, NULL, ?)"
        );
        const info = stmt.run(code, url, created_at);
        return { changes: info.changes };
      } catch (err) {
        throw err;
      }
    },

    async remove(code) {
      try {
        const stmt = db.prepare("DELETE FROM links WHERE code = ?");
        const info = stmt.run(code);
        return info.changes;
      } catch (err) {
        throw err;
      }
    },

    async incrementClick(code, now) {
      try {
        const stmt = db.prepare(
          "UPDATE links SET clicks = clicks + 1, last_clicked = ? WHERE code = ?"
        );
        const info = stmt.run(now, code);
        return { changes: info.changes };
      } catch (err) {
        throw err;
      }
    }
  };
}

module.exports = impl;
