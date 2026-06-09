// ============================================================
// db/index.js - Koneksi Database (dipakai oleh semua route)
// ============================================================

const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'yare_cafe.db'));
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

module.exports = db;
