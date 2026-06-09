// ============================================================
// routes/gudang.js - Manajemen Stok & Bahan Baku
// ============================================================

const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireLogin, requireRole } = require('../middleware/auth');

// ============================================================
// BAHAN BAKU
// ============================================================

// GET /api/gudang/bahan - List semua bahan baku
router.get('/bahan', requireLogin, (req, res) => {
  const bahan = db.prepare(`
    SELECT *,
      CASE WHEN stok_sekarang <= stok_minimum THEN 1 ELSE 0 END as stok_rendah
    FROM bahan_baku
    ORDER BY nama
  `).all();
  res.json({ success: true, data: bahan });
});

// POST /api/gudang/bahan - Tambah bahan baku baru
router.post('/bahan', requireLogin, requireRole('admin', 'gudang'), (req, res) => {
  const { kode, nama, satuan, stok_sekarang, stok_minimum, harga_beli } = req.body;

  if (!kode || !nama || !satuan) {
    return res.json({ success: false, message: 'Kode, nama, dan satuan wajib diisi' });
  }

  const exist = db.prepare('SELECT id FROM bahan_baku WHERE kode = ?').get(kode);
  if (exist) return res.json({ success: false, message: 'Kode sudah digunakan' });

  const result = db.prepare(`
    INSERT INTO bahan_baku (kode, nama, satuan, stok_sekarang, stok_minimum, harga_beli)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(kode, nama, satuan, stok_sekarang || 0, stok_minimum || 10, harga_beli || 0);

  res.json({ success: true, message: 'Bahan baku berhasil ditambahkan', id: result.lastInsertRowid });
});

// PUT /api/gudang/bahan/:id - Update data bahan baku
router.put('/bahan/:id', requireLogin, requireRole('admin', 'gudang'), (req, res) => {
  const { nama, satuan, stok_minimum, harga_beli } = req.body;

  db.prepare(`
    UPDATE bahan_baku SET nama=?, satuan=?, stok_minimum=?, harga_beli=?
    WHERE id=?
  `).run(nama, satuan, stok_minimum, harga_beli, req.params.id);

  res.json({ success: true, message: 'Bahan baku berhasil diperbarui' });
});

// DELETE /api/gudang/bahan/:id - Hapus bahan baku
router.delete('/bahan/:id', requireLogin, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM bahan_baku WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Bahan baku berhasil dihapus' });
});

// ============================================================
// STOK MASUK
// ============================================================

// GET /api/gudang/masuk - List stok masuk
router.get('/masuk', requireLogin, (req, res) => {
  const data = db.prepare(`
    SELECT sm.*, b.nama as nama_bahan, b.satuan, u.nama as user_nama
    FROM stok_masuk sm
    JOIN bahan_baku b ON sm.bahan_baku_id = b.id
    JOIN users u ON sm.user_id = u.id
    ORDER BY sm.created_at DESC
    LIMIT 100
  `).all();
  res.json({ success: true, data });
});

// POST /api/gudang/masuk - Input stok masuk (tambah stok)
router.post('/masuk', requireLogin, requireRole('admin', 'gudang'), (req, res) => {
  const { bahan_baku_id, jumlah, harga_satuan, supplier, catatan } = req.body;

  if (!bahan_baku_id || !jumlah) {
    return res.json({ success: false, message: 'Bahan baku dan jumlah wajib diisi' });
  }

  const tambahStok = db.transaction(() => {
    // Catat stok masuk
    db.prepare(`
      INSERT INTO stok_masuk (bahan_baku_id, jumlah, harga_satuan, supplier, catatan, user_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(bahan_baku_id, jumlah, harga_satuan || 0, supplier || '', catatan || '', req.session.user.id);

    // Tambahkan ke stok bahan baku
    db.prepare(`
      UPDATE bahan_baku SET stok_sekarang = stok_sekarang + ? WHERE id = ?
    `).run(jumlah, bahan_baku_id);
  });

  tambahStok();
  res.json({ success: true, message: 'Stok masuk berhasil dicatat' });
});

// POST /api/gudang/keluar - Input stok keluar manual (penyesuaian)
router.post('/keluar', requireLogin, requireRole('admin', 'gudang'), (req, res) => {
  const { bahan_baku_id, jumlah, catatan } = req.body;

  if (!bahan_baku_id || !jumlah) {
    return res.json({ success: false, message: 'Bahan baku dan jumlah wajib diisi' });
  }

  const bahan = db.prepare('SELECT * FROM bahan_baku WHERE id = ?').get(bahan_baku_id);
  if (!bahan) return res.json({ success: false, message: 'Bahan baku tidak ditemukan' });

  if (bahan.stok_sekarang < jumlah) {
    return res.json({ success: false, message: `Stok tidak cukup. Stok tersedia: ${bahan.stok_sekarang} ${bahan.satuan}` });
  }

  db.prepare('UPDATE bahan_baku SET stok_sekarang = stok_sekarang - ? WHERE id = ?')
    .run(jumlah, bahan_baku_id);

  res.json({ success: true, message: 'Stok keluar berhasil dicatat' });
});

// ============================================================
// STOCK OPNAME
// ============================================================

// GET /api/gudang/opname - List hasil stock opname
router.get('/opname', requireLogin, (req, res) => {
  const data = db.prepare(`
    SELECT so.*, b.nama as nama_bahan, b.satuan, u.nama as user_nama
    FROM stock_opname so
    JOIN bahan_baku b ON so.bahan_baku_id = b.id
    JOIN users u ON so.user_id = u.id
    ORDER BY so.created_at DESC
    LIMIT 200
  `).all();
  res.json({ success: true, data });
});

// POST /api/gudang/opname - Submit hasil stock opname
router.post('/opname', requireLogin, requireRole('admin', 'gudang'), (req, res) => {
  const { items, tanggal } = req.body;
  // items: [{ bahan_baku_id, stok_fisik, keterangan }, ...]

  if (!items || items.length === 0) {
    return res.json({ success: false, message: 'Data opname kosong' });
  }

  const tgl = tanggal || new Date().toISOString().split('T')[0];

  const simpanOpname = db.transaction(() => {
    const results = [];

    for (const item of items) {
      const bahan = db.prepare('SELECT * FROM bahan_baku WHERE id = ?').get(item.bahan_baku_id);
      if (!bahan) continue;

      const selisih = parseFloat(item.stok_fisik) - bahan.stok_sekarang;

      // Simpan record opname
      db.prepare(`
        INSERT INTO stock_opname (bahan_baku_id, stok_sistem, stok_fisik, selisih, keterangan, user_id, tanggal)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        item.bahan_baku_id,
        bahan.stok_sekarang,
        item.stok_fisik,
        selisih,
        item.keterangan || '',
        req.session.user.id,
        tgl
      );

      // Update stok sesuai fisik (penyesuaian)
      db.prepare('UPDATE bahan_baku SET stok_sekarang = ? WHERE id = ?')
        .run(item.stok_fisik, item.bahan_baku_id);

      results.push({
        nama: bahan.nama,
        stok_sistem: bahan.stok_sekarang,
        stok_fisik: item.stok_fisik,
        selisih,
      });
    }

    return results;
  });

  const results = simpanOpname();
  res.json({ success: true, message: 'Stock opname berhasil disimpan', data: results });
});

// GET /api/gudang/alert - Bahan baku dengan stok rendah
router.get('/alert', requireLogin, (req, res) => {
  const data = db.prepare(`
    SELECT * FROM bahan_baku
    WHERE stok_sekarang <= stok_minimum
    ORDER BY (stok_sekarang / stok_minimum) ASC
  `).all();
  res.json({ success: true, data });
});

// GET /api/gudang/dashboard - Data ringkasan untuk dashboard
router.get('/dashboard', requireLogin, (req, res) => {
  const today = new Date().toISOString().split('T')[0];

  const totalMenu = db.prepare('SELECT COUNT(*) as count FROM menu WHERE tersedia = 1').get();
  const totalBahan = db.prepare('SELECT COUNT(*) as count FROM bahan_baku').get();
  const stokRendah = db.prepare('SELECT COUNT(*) as count FROM bahan_baku WHERE stok_sekarang <= stok_minimum').get();
  const transaksiHariIni = db.prepare(`
    SELECT COUNT(*) as count, COALESCE(SUM(total_harga), 0) as total
    FROM transaksi WHERE DATE(created_at) = ?
  `).get(today);

  // Chart: transaksi 7 hari terakhir
  const chart7Hari = db.prepare(`
    SELECT DATE(created_at) as tanggal, COUNT(*) as jumlah, SUM(total_harga) as pendapatan
    FROM transaksi
    WHERE created_at >= DATE('now', '-7 days')
    GROUP BY DATE(created_at)
    ORDER BY tanggal ASC
  `).all();

  // Menu terlaris hari ini
  const menuTerlaris = db.prepare(`
    SELECT m.nama, SUM(dt.jumlah) as total_terjual, SUM(dt.subtotal) as total_pendapatan
    FROM detail_transaksi dt
    JOIN menu m ON dt.menu_id = m.id
    JOIN transaksi t ON dt.transaksi_id = t.id
    WHERE DATE(t.created_at) = ?
    GROUP BY dt.menu_id
    ORDER BY total_terjual DESC
    LIMIT 5
  `).all(today);

  res.json({
    success: true,
    data: {
      total_menu: totalMenu.count,
      total_bahan: totalBahan.count,
      stok_rendah: stokRendah.count,
      transaksi_hari_ini: transaksiHariIni.count,
      pendapatan_hari_ini: transaksiHariIni.total,
      chart_7_hari: chart7Hari,
      menu_terlaris: menuTerlaris,
    }
  });
});

module.exports = router;
