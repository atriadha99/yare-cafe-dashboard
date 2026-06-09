// ============================================================
// routes/auth.js - Route Login & Logout
// ============================================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.json({ success: false, message: 'Username dan password wajib diisi' });
  }

  // Cari user di database
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

  if (!user) {
    return res.json({ success: false, message: 'Username tidak ditemukan' });
  }

  // Bandingkan password dengan hash
  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) {
    return res.json({ success: false, message: 'Password salah' });
  }

  // Simpan session (hapus password sebelum disimpan)
  req.session.user = {
    id: user.id,
    username: user.username,
    role: user.role,
    nama: user.nama,
  };

  res.json({ success: true, user: req.session.user });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true, message: 'Logout berhasil' });
  });
});

// GET /api/auth/me - Cek sesi aktif
router.get('/me', (req, res) => {
  if (req.session.user) {
    res.json({ success: true, user: req.session.user });
  } else {
    res.json({ success: false, message: 'Belum login' });
  }
});

module.exports = router;
