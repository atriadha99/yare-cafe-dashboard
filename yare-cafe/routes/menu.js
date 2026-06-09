// ============================================================
// routes/menu.js - CRUD Menu Cafe
// ============================================================

const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireLogin, requireRole } = require('../middleware/auth');

// GET /api/menu - Ambil semua menu
router.get('/', requireLogin, (req, res) => {
  const menus = db.prepare('SELECT * FROM menu ORDER BY kategori, nama').all();
  res.json({ success: true, data: menus });
});

// GET /api/menu/:id - Ambil menu + resepnya
router.get('/:id', requireLogin, (req, res) => {
  const menu = db.prepare('SELECT * FROM menu WHERE id = ?').get(req.params.id);
  if (!menu) return res.json({ success: false, message: 'Menu tidak ditemukan' });

  // Ambil resep (bahan baku yang dipakai)
  const resep = db.prepare(`
    SELECT r.*, b.nama as nama_bahan, b.satuan
    FROM resep r
    JOIN bahan_baku b ON r.bahan_baku_id = b.id
    WHERE r.menu_id = ?
  `).all(req.params.id);

  res.json({ success: true, data: { ...menu, resep } });
});

// POST /api/menu - Tambah menu baru (admin only)
router.post('/', requireLogin, requireRole('admin'), (req, res) => {
  const { kode, nama, kategori, harga, deskripsi, resep } = req.body;

  if (!kode || !nama || !kategori || !harga) {
    return res.json({ success: false, message: 'Kode, nama, kategori, dan harga wajib diisi' });
  }

  // Cek kode duplikat
  const exist = db.prepare('SELECT id FROM menu WHERE kode = ?').get(kode);
  if (exist) return res.json({ success: false, message: 'Kode menu sudah digunakan' });

  // Transaksi: insert menu + resep sekaligus
  const insertMenuResep = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO menu (kode, nama, kategori, harga, deskripsi)
      VALUES (?, ?, ?, ?, ?)
    `).run(kode, nama, kategori, harga, deskripsi || '');

    const menuId = result.lastInsertRowid;

    // Insert resep jika ada
    if (resep && resep.length > 0) {
      const insertResep = db.prepare(`
        INSERT INTO resep (menu_id, bahan_baku_id, jumlah) VALUES (?, ?, ?)
      `);
      for (const r of resep) {
        insertResep.run(menuId, r.bahan_baku_id, r.jumlah);
      }
    }

    return menuId;
  });

  const menuId = insertMenuResep();
  res.json({ success: true, message: 'Menu berhasil ditambahkan', id: menuId });
});

// PUT /api/menu/:id - Edit menu (admin only)
router.put('/:id', requireLogin, requireRole('admin'), (req, res) => {
  const { nama, kategori, harga, deskripsi, tersedia, resep } = req.body;
  const { id } = req.params;

  const menu = db.prepare('SELECT id FROM menu WHERE id = ?').get(id);
  if (!menu) return res.json({ success: false, message: 'Menu tidak ditemukan' });

  const updateMenuResep = db.transaction(() => {
    db.prepare(`
      UPDATE menu SET nama=?, kategori=?, harga=?, deskripsi=?, tersedia=?
      WHERE id=?
    `).run(nama, kategori, harga, deskripsi, tersedia ?? 1, id);

    // Update resep: hapus lama, insert baru
    if (resep !== undefined) {
      db.prepare('DELETE FROM resep WHERE menu_id = ?').run(id);
      if (resep.length > 0) {
        const insertResep = db.prepare(`
          INSERT INTO resep (menu_id, bahan_baku_id, jumlah) VALUES (?, ?, ?)
        `);
        for (const r of resep) {
          insertResep.run(id, r.bahan_baku_id, r.jumlah);
        }
      }
    }
  });

  updateMenuResep();
  res.json({ success: true, message: 'Menu berhasil diperbarui' });
});

// DELETE /api/menu/:id - Hapus menu (admin only)
router.delete('/:id', requireLogin, requireRole('admin'), (req, res) => {
  const menu = db.prepare('SELECT id FROM menu WHERE id = ?').get(req.params.id);
  if (!menu) return res.json({ success: false, message: 'Menu tidak ditemukan' });

  db.prepare('DELETE FROM menu WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Menu berhasil dihapus' });
});

module.exports = router;
