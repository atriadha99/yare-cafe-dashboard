# ☕ Yare! Cafe — Sistem Kasir & Gudang

Sistem manajemen kasir, gudang, dan stock opname untuk **Yare! Cafe Bintaro**.

---

## 📁 Struktur Folder

```
yare-cafe/
├── server.js              ← Entry point server Express
├── package.json           ← Dependencies project
├── db/
│   ├── setup.js           ← Setup tabel + seed data awal
│   ├── index.js           ← Koneksi database SQLite
│   └── yare_cafe.db       ← File database SQLite (auto dibuat)
├── routes/
│   ├── auth.js            ← Login & logout
│   ├── menu.js            ← CRUD menu cafe
│   ├── transaksi.js       ← Transaksi kasir
│   └── gudang.js          ← Stok, gudang, opname
├── middleware/
│   └── auth.js            ← Middleware cek login & role
└── public/
    ├── index.html         ← SPA utama (semua halaman)
    └── js/
        └── app.js         ← Logic frontend vanilla JS
```

---

## ⚙️ Cara Install & Jalankan

### Prasyarat
- Node.js v18+ (cek: `node -v`)
- npm (ikut Node.js)

### Langkah 1: Masuk ke folder project
```bash
cd yare-cafe
```

### Langkah 2: Install dependencies
```bash
npm install
```

### Langkah 3: Jalankan server
```bash
node server.js
```

### Langkah 4: Buka di browser
```
http://localhost:3000
```

---

## 👤 Akun Login

| Username | Password   | Role   | Akses                            |
|----------|------------|--------|----------------------------------|
| admin    | admin123   | Admin  | Semua fitur                      |
| gudang   | gudang123  | Gudang | Bahan baku, stok, opname         |
| kasir    | kasir123   | Kasir  | Transaksi & riwayat              |

---

## 📦 Fitur

| Fitur              | Admin | Gudang | Kasir |
|--------------------|-------|--------|-------|
| Dashboard          | ✅    | ✅     | ✅    |
| Manajemen Menu     | ✅    | ❌     | ❌    |
| Transaksi Baru     | ✅    | ❌     | ✅    |
| Riwayat Transaksi  | ✅    | ❌     | ✅    |
| Bahan Baku         | ✅    | ✅     | ❌    |
| Stok Masuk/Keluar  | ✅    | ✅     | ❌    |
| Stock Opname       | ✅    | ✅     | ❌    |

---

## 🗄️ Tabel Database

- `users` — Data user & role
- `menu` — Daftar menu cafe
- `resep` — Bahan baku per menu
- `bahan_baku` — Stok bahan baku gudang
- `transaksi` — Header transaksi
- `detail_transaksi` — Item per transaksi
- `stok_masuk` — Log stok masuk
- `stock_opname` — Log hasil opname

---

## 🛠️ Development Mode (auto-restart)

```bash
npm run dev   # Membutuhkan nodemon
```

---

## 📌 Catatan Tambahan

- Database SQLite tersimpan di `db/yare_cafe.db`
- Stok otomatis berkurang saat transaksi berhasil (berdasarkan resep)
- Stock opname akan **menyesuaikan stok sistem** sesuai stok fisik yang diinput
- Notifikasi stok rendah muncul di topbar jika stok ≤ stok minimum
