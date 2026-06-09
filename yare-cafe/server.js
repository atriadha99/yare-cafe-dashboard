// ============================================================
// server.js - Entry Point Server Express
// Jalankan: node server.js
// ============================================================

const express = require('express');
const session = require('express-session');
const path = require('path');

// Setup database (buat tabel + seed data kalau belum ada)
require('./db/setup');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// MIDDLEWARE GLOBAL
// ============================================================
app.use(express.json());                         // Parse JSON body
app.use(express.urlencoded({ extended: true })); // Parse form body

// Konfigurasi session (simpan di memory, cukup untuk dev)
app.use(session({
  secret: 'yare-cafe-secret-key-2024',          // Ganti di production!
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 8 * 60 * 60 * 1000,                 // Session 8 jam
    httpOnly: true,
  }
}));

// Serve file statis (HTML, CSS, JS frontend)
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================
// API ROUTES
// ============================================================
app.use('/api/auth', require('./routes/auth'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/transaksi', require('./routes/transaksi'));
app.use('/api/gudang', require('./routes/gudang'));

// ============================================================
// FALLBACK: Semua route non-API → kirim index.html (SPA)
// ============================================================
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================================
// ERROR HANDLER GLOBAL
// ============================================================
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
});

// Jalankan server
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║   🍵 Yare! Cafe System               ║
  ║   Server berjalan di port ${PORT}       ║
  ║   Buka: http://localhost:${PORT}        ║
  ╚══════════════════════════════════════╝

  👤 Login:
     admin  / admin123  (akses penuh)
     gudang / gudang123 (stok & gudang)
     kasir  / kasir123  (transaksi)
  `);
});
