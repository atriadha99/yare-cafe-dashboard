// ============================================================
// routes/transaksi.js - Transaksi Kasir + Auto Kurangi Stok
// ============================================================

const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireLogin, requireRole } = require('../middleware/auth');

// Helper: generate kode transaksi unik
function generateKode() {
  const now = new Date();
  const ts = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  return `TRX-${ts}`;
}

// GET /api/transaksi - List transaksi (dengan filter tanggal)
router.get('/', requireLogin, (req, res) => {
  const { dari, sampai, limit = 50 } = req.query;

  let query = `
    SELECT t.*, u.nama as kasir_nama
    FROM transaksi t
    JOIN users u ON t.kasir_id = u.id
  `;
  const params = [];

  if (dari && sampai) {
    query += ' WHERE DATE(t.created_at) BETWEEN ? AND ?';
    params.push(dari, sampai);
  } else if (dari) {
    query += ' WHERE DATE(t.created_at) >= ?';
    params.push(dari);
  }

  query += ' ORDER BY t.created_at DESC LIMIT ?';
  params.push(parseInt(limit));

  const transaksis = db.prepare(query).all(...params);
  res.json({ success: true, data: transaksis });
});

// GET /api/transaksi/:id - Detail transaksi
router.get('/:id', requireLogin, (req, res) => {
  const trx = db.prepare(`
    SELECT t.*, u.nama as kasir_nama
    FROM transaksi t JOIN users u ON t.kasir_id = u.id
    WHERE t.id = ?
  `).get(req.params.id);

  if (!trx) return res.json({ success: false, message: 'Transaksi tidak ditemukan' });

  const detail = db.prepare(`
    SELECT dt.*, m.nama as menu_nama, m.kode as menu_kode
    FROM detail_transaksi dt
    JOIN menu m ON dt.menu_id = m.id
    WHERE dt.transaksi_id = ?
  `).all(req.params.id);

  res.json({ success: true, data: { ...trx, detail } });
});

// POST /api/transaksi - Buat transaksi baru (kasir)
router.post('/', requireLogin, requireRole('admin', 'kasir'), (req, res) => {
  const { items, metode_bayar, catatan } = req.body;
  // items: [{ menu_id, jumlah }, ...]

  if (!items || items.length === 0) {
    return res.json({ success: false, message: 'Pilih minimal 1 menu' });
  }

  // ---- Jalankan dalam 1 transaksi database ----
  const buatTransaksi = db.transaction(() => {
    let total = 0;
    const detailItems = [];

    // Validasi & hitung total
    for (const item of items) {
      const menu = db.prepare('SELECT * FROM menu WHERE id = ? AND tersedia = 1').get(item.menu_id);
      if (!menu) throw new Error(`Menu ID ${item.menu_id} tidak tersedia`);

      const subtotal = menu.harga * item.jumlah;
      total += subtotal;
      detailItems.push({ menu, jumlah: item.jumlah, subtotal });
    }

    // Cek stok bahan baku untuk SEMUA item
    for (const di of detailItems) {
      const resep = db.prepare(`
        SELECT r.*, b.nama as nama_bahan, b.stok_sekarang
        FROM resep r JOIN bahan_baku b ON r.bahan_baku_id = b.id
        WHERE r.menu_id = ?
      `).all(di.menu.id);

      for (const r of resep) {
        const kebutuhan = r.jumlah * di.jumlah;
        if (r.stok_sekarang < kebutuhan) {
          throw new Error(`Stok ${r.nama_bahan} tidak cukup (butuh ${kebutuhan} ${r.satuan || ''}, ada ${r.stok_sekarang})`);
        }
      }
    }

    // Insert header transaksi
    const kode = generateKode();
    const trxResult = db.prepare(`
      INSERT INTO transaksi (kode_transaksi, kasir_id, total_harga, metode_bayar, catatan)
      VALUES (?, ?, ?, ?, ?)
    `).run(kode, req.session.user.id, total, metode_bayar || 'cash', catatan || '');

    const transaksiId = trxResult.lastInsertRowid;

    // Insert detail & kurangi stok bahan baku
    for (const di of detailItems) {
      db.prepare(`
        INSERT INTO detail_transaksi (transaksi_id, menu_id, jumlah, harga_satuan, subtotal)
        VALUES (?, ?, ?, ?, ?)
      `).run(transaksiId, di.menu.id, di.jumlah, di.menu.harga, di.subtotal);

      // Kurangi stok bahan baku sesuai resep
      const resep = db.prepare('SELECT * FROM resep WHERE menu_id = ?').all(di.menu.id);
      for (const r of resep) {
        const pengurangan = r.jumlah * di.jumlah;
        db.prepare(`
          UPDATE bahan_baku SET stok_sekarang = stok_sekarang - ? WHERE id = ?
        `).run(pengurangan, r.bahan_baku_id);
      }
    }

    return { transaksiId, kode, total };
  });

  try {
    const result = buatTransaksi();
    res.json({
      success: true,
      message: 'Transaksi berhasil',
      data: result
    });
  } catch (err) {
    res.json({ success: false, message: err.message });
  }
});

// GET /api/transaksi/summary/hari-ini - Ringkasan hari ini
router.get('/summary/hari-ini', requireLogin, (req, res) => {
  const today = new Date().toISOString().split('T')[0];

  const summary = db.prepare(`
    SELECT
      COUNT(*) as total_transaksi,
      COALESCE(SUM(total_harga), 0) as total_pendapatan,
      COALESCE(AVG(total_harga), 0) as rata_rata
    FROM transaksi
    WHERE DATE(created_at) = ? AND status = 'selesai'
  `).get(today);

  res.json({ success: true, data: summary });
});

module.exports = router;
