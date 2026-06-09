// ============================================================
// db/setup.js - Setup & Inisialisasi Database SQLite
// Jalankan sekali untuk membuat tabel dan data awal
// ============================================================

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

// Buat/buka file database SQLite
const db = new Database(path.join(__dirname, 'yare_cafe.db'));

// Aktifkan foreign keys untuk integritas data
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL'); // Lebih cepat untuk concurrent reads

// ============================================================
// BUAT SEMUA TABEL
// ============================================================
db.exec(`
  -- Tabel users: untuk login sistem
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'gudang', 'kasir')),
    nama TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Tabel bahan_baku: daftar semua bahan baku
  CREATE TABLE IF NOT EXISTS bahan_baku (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kode TEXT UNIQUE NOT NULL,
    nama TEXT NOT NULL,
    satuan TEXT NOT NULL,           -- pcs, gram, ml, liter, dll
    stok_sekarang REAL DEFAULT 0,
    stok_minimum REAL DEFAULT 10,   -- batas alert stok rendah
    harga_beli REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Tabel menu: daftar menu cafe
  CREATE TABLE IF NOT EXISTS menu (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kode TEXT UNIQUE NOT NULL,
    nama TEXT NOT NULL,
    kategori TEXT NOT NULL,         -- Minuman, Makanan, Snack
    harga REAL NOT NULL,
    deskripsi TEXT,
    tersedia INTEGER DEFAULT 1,     -- 1=tersedia, 0=habis
    gambar TEXT,                    -- path gambar (opsional)
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Tabel resep: bahan baku yang dibutuhkan per menu
  CREATE TABLE IF NOT EXISTS resep (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    menu_id INTEGER NOT NULL,
    bahan_baku_id INTEGER NOT NULL,
    jumlah REAL NOT NULL,           -- jumlah bahan yang dipakai
    FOREIGN KEY (menu_id) REFERENCES menu(id) ON DELETE CASCADE,
    FOREIGN KEY (bahan_baku_id) REFERENCES bahan_baku(id)
  );

  -- Tabel transaksi: header transaksi kasir
  CREATE TABLE IF NOT EXISTS transaksi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kode_transaksi TEXT UNIQUE NOT NULL,
    kasir_id INTEGER NOT NULL,
    total_harga REAL NOT NULL,
    metode_bayar TEXT DEFAULT 'cash',
    status TEXT DEFAULT 'selesai',
    catatan TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (kasir_id) REFERENCES users(id)
  );

  -- Tabel detail_transaksi: item per transaksi
  CREATE TABLE IF NOT EXISTS detail_transaksi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaksi_id INTEGER NOT NULL,
    menu_id INTEGER NOT NULL,
    jumlah INTEGER NOT NULL,
    harga_satuan REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (transaksi_id) REFERENCES transaksi(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_id) REFERENCES menu(id)
  );

  -- Tabel stok_masuk: pencatatan stok masuk dari supplier
  CREATE TABLE IF NOT EXISTS stok_masuk (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bahan_baku_id INTEGER NOT NULL,
    jumlah REAL NOT NULL,
    harga_satuan REAL DEFAULT 0,
    supplier TEXT,
    catatan TEXT,
    user_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bahan_baku_id) REFERENCES bahan_baku(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- Tabel stock_opname: record hasil stock opname
  CREATE TABLE IF NOT EXISTS stock_opname (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bahan_baku_id INTEGER NOT NULL,
    stok_sistem REAL NOT NULL,      -- stok menurut database
    stok_fisik REAL NOT NULL,       -- stok hasil hitung fisik
    selisih REAL NOT NULL,          -- stok_fisik - stok_sistem
    keterangan TEXT,
    user_id INTEGER NOT NULL,
    tanggal DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bahan_baku_id) REFERENCES bahan_baku(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// ============================================================
// INSERT DATA AWAL (SEED DATA)
// ============================================================

// --- USERS ---
const insertUser = db.prepare(`
  INSERT OR IGNORE INTO users (username, password, role, nama)
  VALUES (?, ?, ?, ?)
`);

const users = [
  { username: 'admin', password: 'admin123', role: 'admin', nama: 'Administrator' },
  { username: 'gudang', password: 'gudang123', role: 'gudang', nama: 'Staff Gudang' },
  { username: 'kasir', password: 'kasir123', role: 'kasir', nama: 'Staff Kasir' },
];

for (const u of users) {
  const hash = bcrypt.hashSync(u.password, 10);
  insertUser.run(u.username, hash, u.role, u.nama);
}

// --- BAHAN BAKU ---
const insertBahan = db.prepare(`
  INSERT OR IGNORE INTO bahan_baku (kode, nama, satuan, stok_sekarang, stok_minimum, harga_beli)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const bahanBaku = [
  ['BB001', 'Kopi Arabika', 'gram', 2000, 500, 150],
  ['BB002', 'Susu Full Cream', 'ml', 5000, 1000, 15],
  ['BB003', 'Gula Pasir', 'gram', 3000, 500, 12],
  ['BB004', 'Es Batu', 'pcs', 100, 20, 500],
  ['BB005', 'Sirup Vanilla', 'ml', 1000, 200, 50],
  ['BB006', 'Coklat Bubuk', 'gram', 1500, 300, 100],
  ['BB007', 'Teh Hijau', 'gram', 800, 200, 80],
  ['BB008', 'Santan', 'ml', 2000, 500, 20],
  ['BB009', 'Tepung Terigu', 'gram', 5000, 1000, 10],
  ['BB010', 'Telur Ayam', 'pcs', 50, 10, 2500],
  ['BB011', 'Air Mineral', 'ml', 10000, 2000, 3],
  ['BB012', 'Creamer', 'gram', 1000, 200, 120],
];

for (const b of bahanBaku) {
  insertBahan.run(...b);
}

// --- MENU ---
const insertMenu = db.prepare(`
  INSERT OR IGNORE INTO menu (kode, nama, kategori, harga, deskripsi)
  VALUES (?, ?, ?, ?, ?)
`);

const menus = [
  ['MN001', 'Americano', 'Minuman', 22000, 'Espresso + air panas, bold & clean'],
  ['MN002', 'Cappuccino', 'Minuman', 28000, 'Espresso + susu + foam lembut'],
  ['MN003', 'Latte', 'Minuman', 30000, 'Espresso + susu panas creamy'],
  ['MN004', 'Es Kopi Susu', 'Minuman', 25000, 'Kopi susu segar dengan es'],
  ['MN005', 'Matcha Latte', 'Minuman', 32000, 'Matcha premium + susu panas'],
  ['MN006', 'Chocolate Frappe', 'Minuman', 35000, 'Coklat blend dengan es & whipped cream'],
  ['MN007', 'Teh Tarik', 'Minuman', 18000, 'Teh manis creamy ala mamak'],
  ['MN008', 'Croissant', 'Makanan', 25000, 'Roti croissant mentega lembut'],
  ['MN009', 'Sandwich Keju', 'Makanan', 30000, 'Sandwich dengan keju leleh'],
  ['MN010', 'Banana Bread', 'Snack', 22000, 'Roti pisang homemade'],
];

for (const m of menus) {
  insertMenu.run(...m);
}

// --- RESEP (bahan yang dipakai per menu) ---
const insertResep = db.prepare(`
  INSERT OR IGNORE INTO resep (menu_id, bahan_baku_id, jumlah)
  VALUES (?, ?, ?)
`);

// Ambil ID menu & bahan untuk mapping resep
const getMenu = db.prepare('SELECT id FROM menu WHERE kode = ?');
const getBahan = db.prepare('SELECT id FROM bahan_baku WHERE kode = ?');

const resepData = [
  // Americano: 18gr kopi + 150ml air
  ['MN001', 'BB001', 18], ['MN001', 'BB011', 150],
  // Cappuccino: 18gr kopi + 120ml susu
  ['MN002', 'BB001', 18], ['MN002', 'BB002', 120],
  // Latte: 18gr kopi + 150ml susu + 5gr gula
  ['MN003', 'BB001', 18], ['MN003', 'BB002', 150], ['MN003', 'BB003', 5],
  // Es Kopi Susu: 18gr kopi + 100ml susu + 3pcs es + 5gr gula
  ['MN004', 'BB001', 18], ['MN004', 'BB002', 100], ['MN004', 'BB004', 3], ['MN004', 'BB003', 5],
  // Matcha Latte: 15gr teh hijau + 150ml susu + 10gr gula
  ['MN005', 'BB007', 15], ['MN005', 'BB002', 150], ['MN005', 'BB003', 10],
  // Chocolate Frappe: 20gr coklat + 100ml susu + 3pcs es
  ['MN006', 'BB006', 20], ['MN006', 'BB002', 100], ['MN006', 'BB004', 3],
  // Teh Tarik: 10gr teh + 100ml susu + 10gr gula
  ['MN007', 'BB007', 10], ['MN007', 'BB002', 100], ['MN007', 'BB003', 10],
];

for (const [menuKode, bahanKode, jumlah] of resepData) {
  const menu = getMenu.get(menuKode);
  const bahan = getBahan.get(bahanKode);
  if (menu && bahan) {
    insertResep.run(menu.id, bahan.id, jumlah);
  }
}

console.log('✅ Database berhasil disetup!');
console.log('👤 Akun tersedia:');
console.log('   admin / admin123');
console.log('   gudang / gudang123');
console.log('   kasir / kasir123');

module.exports = db;
