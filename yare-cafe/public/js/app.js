// ============================================================
// public/js/app.js - Logika Frontend Utama (Vanilla JS)
// ============================================================

// --- State global aplikasi ---
let currentUser   = null;  // Data user yang login
let allMenu       = [];    // Cache daftar menu
let allBahan      = [];    // Cache daftar bahan baku
let keranjang     = [];    // Item keranjang kasir
let activeKategori = 'Semua';
let chartInstance = null;  // Instance Chart.js

// ============================================================
// INISIALISASI (cek session saat halaman dimuat)
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    if (data.success) {
      currentUser = data.user;
      showApp();
    } else {
      showLogin();
    }
  } catch {
    showLogin();
  }

  // Set tanggal default stock opname ke hari ini
  const tglEl = document.getElementById('tglOpname');
  if (tglEl) tglEl.value = new Date().toISOString().split('T')[0];

  // Set filter tanggal riwayat ke hari ini
  const today = new Date().toISOString().split('T')[0];
  const filterDari = document.getElementById('filterDari');
  const filterSampai = document.getElementById('filterSampai');
  if (filterDari) filterDari.value = today;
  if (filterSampai) filterSampai.value = today;

  // Inisialisasi Lucide icons
  lucide.createIcons();
});

// ============================================================
// AUTH: LOGIN & LOGOUT
// ============================================================
async function doLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl    = document.getElementById('loginError');
  const btnText  = document.getElementById('loginBtnText');

  if (!username || !password) {
    showLoginError('Username dan password wajib diisi');
    return;
  }

  btnText.textContent = 'Memproses...';

  try {
    const res  = await fetch('/api/auth/login', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password }),
    });
    const data = await res.json();

    if (data.success) {
      currentUser = data.user;
      errEl.classList.add('hidden');
      showApp();
    } else {
      showLoginError(data.message);
    }
  } catch {
    showLoginError('Gagal terhubung ke server');
  } finally {
    btnText.textContent = 'Masuk';
  }
}

async function doLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  keranjang   = [];
  showLogin();
}

function showLoginError(msg) {
  const el = document.getElementById('loginError');
  el.textContent = msg;
  el.classList.remove('hidden');
}

// ============================================================
// TAMPILKAN LOGIN / APP
// ============================================================
function showLogin() {
  document.getElementById('loginPage').classList.remove('hidden');
  document.getElementById('mainApp').classList.add('hidden');
}

function showApp() {
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');

  // Tampilkan info user di sidebar
  document.getElementById('sidebarNama').textContent = currentUser.nama;
  document.getElementById('sidebarRole').textContent = currentUser.role;

  // Atur menu navigasi berdasarkan role
  setupNav();

  // Default ke dashboard
  navigateTo('dashboard');

  // Cek stok rendah di background
  checkStokRendah();

  // Refresh icons
  lucide.createIcons();
}

function setupNav() {
  const role = currentUser.role;

  // Kasir: tampilkan nav kasir
  const navKasir = document.getElementById('navKasir');
  navKasir.style.display = (role === 'kasir' || role === 'admin') ? 'block' : 'none';

  // Gudang & admin: tampilkan nav gudang
  const navGudang = document.getElementById('navGudang');
  navGudang.style.display = (role === 'gudang' || role === 'admin') ? 'block' : 'none';

  // Admin only
  const navAdmin = document.getElementById('navAdmin');
  navAdmin.style.display = role === 'admin' ? 'block' : 'none';
}

// ============================================================
// NAVIGASI HALAMAN (SPA)
// ============================================================
const pageTitles = {
  dashboard: ['Dashboard', 'Ringkasan operasional Yare! Cafe'],
  kasir:     ['Transaksi Baru', 'Buat pesanan dan proses pembayaran'],
  riwayat:   ['Riwayat Transaksi', 'Semua transaksi yang telah diproses'],
  bahan:     ['Bahan Baku', 'Daftar dan manajemen stok bahan baku'],
  stokmasuk: ['Stok Masuk / Keluar', 'Pencatatan pergerakan stok gudang'],
  opname:    ['Stock Opname', 'Penghitungan dan penyesuaian stok fisik'],
  menu:      ['Manajemen Menu', 'Kelola menu dan harga produk'],
};

function navigateTo(page) {
  // Sembunyikan semua halaman
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Tampilkan halaman yang dipilih
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add('active');

  // Update title topbar
  const [title, sub] = pageTitles[page] || ['—', ''];
  document.getElementById('pageTitle').textContent = title;
  document.getElementById('pageSub').textContent   = sub;

  // Update active state di sidebar
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-page') === page;
    btn.classList.toggle('bg-white/20', isActive);
    btn.classList.toggle('text-white', isActive);
    btn.classList.toggle('font-medium', isActive);
  });

  // Load data sesuai halaman
  const loaders = {
    dashboard: loadDashboard,
    kasir:     loadKasir,
    riwayat:   loadRiwayat,
    bahan:     loadBahan,
    stokmasuk: loadStokMasuk,
    opname:    loadOpname,
    menu:      loadMenuAdmin,
  };

  if (loaders[page]) loaders[page]();
  lucide.createIcons();
}

// ============================================================
// DARK MODE
// ============================================================
let isDark = localStorage.getItem('darkMode') === 'true';

function toggleDark() {
  isDark = !isDark;
  localStorage.setItem('darkMode', isDark);
  applyDark();
}

function applyDark() {
  document.documentElement.classList.toggle('dark', isDark);
  document.getElementById('darkLabel').textContent = isDark ? 'Mode Terang' : 'Mode Gelap';
}

applyDark(); // Terapkan saat load

// ============================================================
// MODAL HELPER
// ============================================================
function openModal(id)  { document.getElementById(id).classList.remove('hidden'); lucide.createIcons(); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

// Klik di luar modal → tutup
document.addEventListener('click', (e) => {
  ['modalBahan', 'modalMenu', 'modalTrx'].forEach(id => {
    const modal = document.getElementById(id);
    if (e.target === modal) closeModal(id);
  });
});

// ============================================================
// TOAST NOTIFIKASI
// ============================================================
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  const inner = document.getElementById('toastInner');
  const msgEl = document.getElementById('toastMsg');
  const icon  = document.getElementById('toastIcon');

  msgEl.textContent = msg;

  // Warna berdasarkan tipe
  const colors = {
    success: 'bg-green-600',
    error:   'bg-red-600',
    warning: 'bg-amber-500',
    info:    'bg-blue-600',
  };
  inner.className = `px-5 py-3 rounded-xl shadow-lg text-white text-sm flex items-center gap-3 max-w-sm ${colors[type] || colors.info}`;

  const icons = { success: 'check-circle', error: 'x-circle', warning: 'alert-triangle', info: 'info' };
  icon.setAttribute('data-lucide', icons[type] || 'info');

  toast.classList.remove('hidden');
  lucide.createIcons();

  // Auto hide setelah 3 detik
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ============================================================
// HELPER: Format Rupiah
// ============================================================
function formatRp(angka) {
  return 'Rp ' + Number(angka).toLocaleString('id-ID');
}

function formatTanggal(str) {
  return new Date(str).toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

// ============================================================
// DASHBOARD
// ============================================================
async function loadDashboard() {
  try {
    const res  = await fetch('/api/gudang/dashboard');
    const data = await res.json();
    if (!data.success) return;

    const d = data.data;

    // Update stat cards
    document.getElementById('d-trx').textContent        = d.transaksi_hari_ini;
    document.getElementById('d-pendapatan').textContent  = formatRp(d.pendapatan_hari_ini);
    document.getElementById('d-menu').textContent        = d.total_menu;
    document.getElementById('d-stok').textContent        = d.stok_rendah;

    // Warna merah jika ada stok rendah
    if (d.stok_rendah > 0) {
      document.getElementById('d-stok').classList.add('text-red-500');
    }

    // Chart pendapatan 7 hari
    renderChart(d.chart_7_hari);

    // Menu terlaris
    const tlEl = document.getElementById('menuTerlaris');
    if (d.menu_terlaris.length === 0) {
      tlEl.innerHTML = '<p class="text-gray-400 text-sm">Belum ada transaksi hari ini</p>';
    } else {
      tlEl.innerHTML = d.menu_terlaris.map((m, i) => `
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded-full bg-cafe-100 text-cafe-700 text-xs flex items-center justify-center font-semibold">${i+1}</span>
            <span class="text-sm text-gray-700">${m.nama}</span>
          </div>
          <span class="text-xs text-gray-400">${m.total_terjual}x</span>
        </div>
      `).join('');
    }

    lucide.createIcons();
  } catch (err) {
    console.error('Error load dashboard:', err);
  }
}

function renderChart(data) {
  const ctx = document.getElementById('chartPendapatan');
  if (!ctx) return;

  // Hancurkan chart lama kalau ada
  if (chartInstance) chartInstance.destroy();

  const labels     = data.map(d => d.tanggal);
  const pendapatan = data.map(d => d.pendapatan || 0);

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Pendapatan (Rp)',
        data: pendapatan,
        borderColor: '#bc6915',
        backgroundColor: 'rgba(188,105,21,0.1)',
        borderWidth: 2,
        pointBackgroundColor: '#bc6915',
        pointRadius: 4,
        fill: true,
        tension: 0.4,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => 'Rp ' + ctx.parsed.y.toLocaleString('id-ID')
          }
        }
      },
      scales: {
        y: {
          ticks: {
            callback: v => 'Rp ' + v.toLocaleString('id-ID'),
            font: { size: 10 }
          },
          grid: { color: '#f0f0f0' }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

// ============================================================
// CEK STOK RENDAH (untuk badge di topbar)
// ============================================================
async function checkStokRendah() {
  try {
    const res  = await fetch('/api/gudang/alert');
    const data = await res.json();
    const badge = document.getElementById('alertBadge');
    const text  = document.getElementById('alertText');

    if (data.success && data.data.length > 0) {
      badge.classList.remove('hidden');
      text.textContent = `${data.data.length} bahan stok rendah!`;
    } else {
      badge.classList.add('hidden');
    }
  } catch {}
}

// ============================================================
// KASIR: LOAD MENU & KERANJANG
// ============================================================
async function loadKasir() {
  try {
    const res  = await fetch('/api/menu');
    const data = await res.json();
    allMenu = data.data || [];
    renderMenuGrid();
  } catch (err) {
    console.error(err);
  }
}

function renderMenuGrid() {
  const grid = document.getElementById('menuGrid');
  const filtered = activeKategori === 'Semua'
    ? allMenu
    : allMenu.filter(m => m.kategori === activeKategori);

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="col-span-3 text-gray-400 text-sm text-center py-8">Menu tidak ditemukan</p>';
    return;
  }

  // Emoji per kategori
  const emojis = { Minuman: '☕', Makanan: '🍽️', Snack: '🍪' };

  grid.innerHTML = filtered.map(m => `
    <div onclick="addToKeranjang(${m.id})"
      class="bg-white rounded-xl border border-gray-200 p-4 cursor-pointer card-hover ${!m.tersedia ? 'opacity-50 cursor-not-allowed' : ''}">
      <div class="w-full h-16 bg-cafe-50 rounded-lg flex items-center justify-center text-3xl mb-3">
        ${emojis[m.kategori] || '🍵'}
      </div>
      <p class="text-sm font-medium text-gray-800 leading-tight">${m.nama}</p>
      <p class="text-xs text-gray-400">${m.kategori}</p>
      <p class="text-cafe-600 font-semibold text-sm mt-1">${formatRp(m.harga)}</p>
      ${!m.tersedia ? '<p class="text-xs text-red-400 mt-1">Tidak tersedia</p>' : ''}
    </div>
  `).join('');
}

function filterKategori(kat) {
  activeKategori = kat;

  // Update tombol filter aktif
  document.querySelectorAll('.filter-btn').forEach(btn => {
    const isActive = btn.textContent.trim() === kat;
    btn.className = isActive
      ? 'filter-btn px-4 py-1.5 rounded-full text-sm font-medium bg-cafe-600 text-white'
      : 'filter-btn px-4 py-1.5 rounded-full text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:bg-cafe-50';
  });

  renderMenuGrid();
}

function addToKeranjang(menuId) {
  const menu = allMenu.find(m => m.id === menuId);
  if (!menu || !menu.tersedia) return;

  const exist = keranjang.find(k => k.menu_id === menuId);
  if (exist) {
    exist.jumlah++;
  } else {
    keranjang.push({ menu_id: menuId, nama: menu.nama, harga: menu.harga, jumlah: 1 });
  }

  renderKeranjang();
}

function updateJumlah(menuId, delta) {
  const item = keranjang.find(k => k.menu_id === menuId);
  if (!item) return;

  item.jumlah += delta;
  if (item.jumlah <= 0) {
    keranjang = keranjang.filter(k => k.menu_id !== menuId);
  }

  renderKeranjang();
}

function clearKeranjang() {
  keranjang = [];
  renderKeranjang();
}

function renderKeranjang() {
  const el    = document.getElementById('keranjang');
  const total = keranjang.reduce((s, k) => s + k.harga * k.jumlah, 0);

  if (keranjang.length === 0) {
    el.innerHTML = '<p class="text-gray-400 text-sm text-center py-4">Pilih menu di sebelah kiri</p>';
  } else {
    el.innerHTML = keranjang.map(k => `
      <div class="flex items-center justify-between py-2 border-b border-gray-50">
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium text-gray-800 truncate">${k.nama}</p>
          <p class="text-xs text-cafe-600">${formatRp(k.harga)}</p>
        </div>
        <div class="flex items-center gap-2 ml-2">
          <button onclick="updateJumlah(${k.menu_id}, -1)"
            class="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center text-sm font-bold transition">−</button>
          <span class="w-6 text-center text-sm font-medium">${k.jumlah}</span>
          <button onclick="updateJumlah(${k.menu_id}, 1)"
            class="w-7 h-7 rounded-full bg-cafe-100 hover:bg-cafe-200 text-cafe-700 flex items-center justify-center text-sm font-bold transition">+</button>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('totalHarga').textContent = formatRp(total);
}

async function submitTransaksi() {
  if (keranjang.length === 0) {
    showToast('Keranjang kosong!', 'warning');
    return;
  }

  const payload = {
    items: keranjang.map(k => ({ menu_id: k.menu_id, jumlah: k.jumlah })),
    metode_bayar: document.getElementById('metodeBayar').value,
    catatan: document.getElementById('catatanTrx').value,
  };

  try {
    const res  = await fetch('/api/transaksi', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });
    const data = await res.json();

    if (data.success) {
      showToast(`✅ Transaksi ${data.data.kode} berhasil!`, 'success');
      clearKeranjang();
      document.getElementById('catatanTrx').value = '';
      checkStokRendah(); // Re-cek stok setelah transaksi
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Gagal memproses transaksi', 'error');
  }
}

// ============================================================
// RIWAYAT TRANSAKSI
// ============================================================
async function loadRiwayat() {
  const dari    = document.getElementById('filterDari').value;
  const sampai  = document.getElementById('filterSampai').value;
  const tbody   = document.getElementById('riwayatTable');

  tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-gray-400">Memuat...</td></tr>';

  try {
    let url = '/api/transaksi?limit=100';
    if (dari && sampai) url += `&dari=${dari}&sampai=${sampai}`;

    const res  = await fetch(url);
    const data = await res.json();

    if (!data.success || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-gray-400">Tidak ada transaksi</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(t => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition">
        <td class="px-4 py-3 font-mono text-xs text-gray-500">${t.kode_transaksi}</td>
        <td class="px-4 py-3 text-sm">${t.kasir_nama}</td>
        <td class="px-4 py-3">
          <span class="px-2 py-0.5 rounded-full text-xs capitalize bg-blue-50 text-blue-600">${t.metode_bayar}</span>
        </td>
        <td class="px-4 py-3 text-right text-sm font-medium text-espresso">${formatRp(t.total_harga)}</td>
        <td class="px-4 py-3 text-xs text-gray-400">${formatTanggal(t.created_at)}</td>
        <td class="px-4 py-3 text-center">
          <button onclick="lihatDetailTrx(${t.id})" class="text-cafe-600 hover:underline text-xs">Detail</button>
        </td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-red-400">Gagal memuat data</td></tr>';
  }
}

async function lihatDetailTrx(id) {
  const el = document.getElementById('trxDetail');
  el.innerHTML = '<p class="text-gray-400 text-sm">Memuat...</p>';
  openModal('modalTrx');

  try {
    const res  = await fetch(`/api/transaksi/${id}`);
    const data = await res.json();
    if (!data.success) return;

    const t = data.data;
    el.innerHTML = `
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3 text-sm">
          <div><p class="text-gray-400 text-xs">Kode</p><p class="font-mono font-medium">${t.kode_transaksi}</p></div>
          <div><p class="text-gray-400 text-xs">Kasir</p><p>${t.kasir_nama}</p></div>
          <div><p class="text-gray-400 text-xs">Metode</p><p class="capitalize">${t.metode_bayar}</p></div>
          <div><p class="text-gray-400 text-xs">Waktu</p><p>${formatTanggal(t.created_at)}</p></div>
        </div>
        ${t.catatan ? `<p class="text-xs text-gray-500 italic">📝 ${t.catatan}</p>` : ''}
        <div class="border-t border-gray-100 pt-3">
          <p class="text-xs font-medium text-gray-500 mb-2">ITEM PESANAN</p>
          <div class="space-y-2">
            ${t.detail.map(d => `
              <div class="flex justify-between text-sm">
                <span>${d.menu_nama} <span class="text-gray-400">x${d.jumlah}</span></span>
                <span class="font-medium">${formatRp(d.subtotal)}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="border-t border-gray-100 pt-3 flex justify-between font-semibold">
          <span>TOTAL</span>
          <span class="text-cafe-600 text-lg">${formatRp(t.total_harga)}</span>
        </div>
      </div>
    `;
  } catch {
    el.innerHTML = '<p class="text-red-400 text-sm">Gagal memuat detail</p>';
  }
}

// ============================================================
// BAHAN BAKU
// ============================================================
async function loadBahan() {
  const tbody = document.getElementById('bahanTable');
  try {
    const res  = await fetch('/api/gudang/bahan');
    const data = await res.json();
    allBahan = data.data || [];

    if (allBahan.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-8 text-gray-400">Belum ada bahan baku</td></tr>';
      return;
    }

    tbody.innerHTML = allBahan.map(b => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition">
        <td class="px-4 py-3 font-mono text-xs text-gray-500">${b.kode}</td>
        <td class="px-4 py-3 text-sm font-medium">${b.nama}</td>
        <td class="px-4 py-3 text-sm text-gray-500">${b.satuan}</td>
        <td class="px-4 py-3 text-right text-sm font-semibold ${b.stok_rendah ? 'text-red-500' : 'text-espresso'}">
          ${b.stok_sekarang}
        </td>
        <td class="px-4 py-3 text-right text-sm text-gray-400">${b.stok_minimum}</td>
        <td class="px-4 py-3">
          ${b.stok_rendah
            ? '<span class="px-2 py-0.5 rounded-full text-xs bg-red-50 text-red-600 flex items-center gap-1 w-fit"><span class="badge-low w-1.5 h-1.5 bg-red-500 rounded-full"></span>Rendah</span>'
            : '<span class="px-2 py-0.5 rounded-full text-xs bg-green-50 text-green-600">Normal</span>'
          }
        </td>
        <td class="px-4 py-3 text-center">
          <button onclick="editBahan(${b.id})" class="text-cafe-600 hover:underline text-xs mr-2">Edit</button>
          <button onclick="hapusBahan(${b.id},'${b.nama}')" class="text-red-400 hover:underline text-xs">Hapus</button>
        </td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-8 text-red-400">Gagal memuat data</td></tr>';
  }
}

function openModalBahan() {
  // Reset form
  ['bahan-id','bahan-kode','bahan-nama','bahan-stok','bahan-min','bahan-harga'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('bahan-satuan').value = 'gram';
  document.getElementById('modalBahanTitle').textContent = 'Tambah Bahan Baku';
  openModal('modalBahan');
}

function editBahan(id) {
  const b = allBahan.find(x => x.id === id);
  if (!b) return;

  document.getElementById('bahan-id').value    = b.id;
  document.getElementById('bahan-kode').value  = b.kode;
  document.getElementById('bahan-nama').value  = b.nama;
  document.getElementById('bahan-satuan').value = b.satuan;
  document.getElementById('bahan-stok').value  = b.stok_sekarang;
  document.getElementById('bahan-min').value   = b.stok_minimum;
  document.getElementById('bahan-harga').value = b.harga_beli;
  document.getElementById('modalBahanTitle').textContent = 'Edit Bahan Baku';
  openModal('modalBahan');
}

async function saveBahan() {
  const id    = document.getElementById('bahan-id').value;
  const kode  = document.getElementById('bahan-kode').value.trim();
  const nama  = document.getElementById('bahan-nama').value.trim();
  const satuan = document.getElementById('bahan-satuan').value;
  const stok  = parseFloat(document.getElementById('bahan-stok').value) || 0;
  const min   = parseFloat(document.getElementById('bahan-min').value) || 10;
  const harga = parseFloat(document.getElementById('bahan-harga').value) || 0;

  if (!kode || !nama) { showToast('Kode dan nama wajib diisi', 'warning'); return; }

  const payload = { kode, nama, satuan, stok_sekarang: stok, stok_minimum: min, harga_beli: harga };
  const isEdit  = Boolean(id);
  const url     = isEdit ? `/api/gudang/bahan/${id}` : '/api/gudang/bahan';
  const method  = isEdit ? 'PUT' : 'POST';

  try {
    const res  = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      closeModal('modalBahan');
      loadBahan();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Gagal menyimpan', 'error');
  }
}

async function hapusBahan(id, nama) {
  if (!confirm(`Hapus bahan baku "${nama}"?`)) return;
  const res  = await fetch(`/api/gudang/bahan/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (data.success) { showToast(data.message, 'success'); loadBahan(); }
  else showToast(data.message, 'error');
}

// ============================================================
// STOK MASUK & KELUAR
// ============================================================
async function loadStokMasuk() {
  // Isi dropdown bahan baku
  await loadBahanDropdown('sm-bahan');
  await loadBahanDropdown('sk-bahan');

  // Load riwayat stok masuk
  const tbody = document.getElementById('stokMasukTable');
  try {
    const res  = await fetch('/api/gudang/masuk');
    const data = await res.json();

    if (!data.success || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center py-6 text-gray-400">Belum ada data stok masuk</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(s => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition">
        <td class="px-4 py-3 text-sm">${s.nama_bahan}</td>
        <td class="px-4 py-3 text-right text-sm font-medium text-green-600">+${s.jumlah} ${s.satuan}</td>
        <td class="px-4 py-3 text-sm text-gray-500">${s.supplier || '-'}</td>
        <td class="px-4 py-3 text-sm">${s.user_nama}</td>
        <td class="px-4 py-3 text-xs text-gray-400">${formatTanggal(s.created_at)}</td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-6 text-red-400">Gagal memuat data</td></tr>';
  }
}

async function loadBahanDropdown(selectId) {
  const select = document.getElementById(selectId);
  if (!select) return;

  if (allBahan.length === 0) {
    const res  = await fetch('/api/gudang/bahan');
    const data = await res.json();
    allBahan = data.data || [];
  }

  select.innerHTML = allBahan.map(b =>
    `<option value="${b.id}">${b.nama} (${b.stok_sekarang} ${b.satuan})</option>`
  ).join('');
}

async function submitStokMasuk() {
  const payload = {
    bahan_baku_id: document.getElementById('sm-bahan').value,
    jumlah:        parseFloat(document.getElementById('sm-jumlah').value),
    harga_satuan:  parseFloat(document.getElementById('sm-harga').value) || 0,
    supplier:      document.getElementById('sm-supplier').value,
    catatan:       document.getElementById('sm-catatan').value,
  };

  if (!payload.jumlah || payload.jumlah <= 0) { showToast('Jumlah harus lebih dari 0', 'warning'); return; }

  try {
    const res  = await fetch('/api/gudang/masuk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      document.getElementById('sm-jumlah').value = '';
      document.getElementById('sm-harga').value  = '';
      document.getElementById('sm-supplier').value = '';
      document.getElementById('sm-catatan').value = '';
      allBahan = []; // Reset cache
      loadStokMasuk();
    } else {
      showToast(data.message, 'error');
    }
  } catch { showToast('Gagal menyimpan', 'error'); }
}

async function submitStokKeluar() {
  const payload = {
    bahan_baku_id: document.getElementById('sk-bahan').value,
    jumlah:        parseFloat(document.getElementById('sk-jumlah').value),
    catatan:       document.getElementById('sk-catatan').value,
  };

  if (!payload.jumlah || payload.jumlah <= 0) { showToast('Jumlah harus lebih dari 0', 'warning'); return; }

  try {
    const res  = await fetch('/api/gudang/keluar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      document.getElementById('sk-jumlah').value  = '';
      document.getElementById('sk-catatan').value = '';
      allBahan = [];
      loadStokMasuk();
    } else {
      showToast(data.message, 'error');
    }
  } catch { showToast('Gagal menyimpan', 'error'); }
}

// ============================================================
// STOCK OPNAME
// ============================================================
async function loadOpname() {
  // Load bahan untuk tabel form opname
  if (allBahan.length === 0) {
    const res  = await fetch('/api/gudang/bahan');
    const data = await res.json();
    allBahan = data.data || [];
  }

  // Render tabel form input opname
  const tbody = document.getElementById('opnameTable');
  tbody.innerHTML = allBahan.map(b => `
    <tr class="border-b border-gray-50 hover:bg-gray-50 transition" id="row-${b.id}">
      <td class="px-4 py-3 text-sm font-medium">${b.nama}</td>
      <td class="px-4 py-3 text-sm text-gray-400">${b.satuan}</td>
      <td class="px-4 py-3 text-right text-sm font-mono">${b.stok_sekarang}</td>
      <td class="px-4 py-3 text-right">
        <input type="number" min="0" step="0.01" value="${b.stok_sekarang}"
          id="fisik-${b.id}"
          class="w-24 border border-gray-200 rounded-lg px-2 py-1 text-sm text-right focus:outline-none focus:ring-2 focus:ring-cafe-400"
          onchange="hitungSelisih(${b.id}, ${b.stok_sekarang})" />
      </td>
      <td class="px-4 py-3 text-right">
        <span id="selisih-${b.id}" class="text-sm font-mono font-semibold text-gray-400">0</span>
      </td>
      <td class="px-4 py-3">
        <input type="text" id="ket-${b.id}" placeholder="opsional"
          class="w-full border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-cafe-400" />
      </td>
    </tr>
  `).join('');

  // Load riwayat opname
  loadRiwayatOpname();
}

function hitungSelisih(bahanId, stokSistem) {
  const fisikEl   = document.getElementById(`fisik-${bahanId}`);
  const selisihEl = document.getElementById(`selisih-${bahanId}`);
  const fisik     = parseFloat(fisikEl.value) || 0;
  const selisih   = fisik - stokSistem;

  selisihEl.textContent = selisih >= 0 ? `+${selisih}` : selisih;
  selisihEl.className = `text-sm font-mono font-semibold ${
    selisih > 0 ? 'text-green-500' : selisih < 0 ? 'text-red-500' : 'text-gray-400'
  }`;
}

async function submitOpname() {
  if (allBahan.length === 0) { showToast('Data bahan baku kosong', 'warning'); return; }

  const items = allBahan.map(b => ({
    bahan_baku_id: b.id,
    stok_fisik:    parseFloat(document.getElementById(`fisik-${b.id}`)?.value) || 0,
    keterangan:    document.getElementById(`ket-${b.id}`)?.value || '',
  }));

  const tanggal = document.getElementById('tglOpname').value;

  try {
    const res  = await fetch('/api/gudang/opname', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ items, tanggal }),
    });
    const data = await res.json();

    if (data.success) {
      showToast('Stock opname berhasil disimpan!', 'success');
      allBahan = []; // Reset cache agar stok ter-update
      loadOpname();
      checkStokRendah();
    } else {
      showToast(data.message, 'error');
    }
  } catch { showToast('Gagal menyimpan opname', 'error'); }
}

async function loadRiwayatOpname() {
  const tbody = document.getElementById('riwayatOpnameTable');
  try {
    const res  = await fetch('/api/gudang/opname');
    const data = await res.json();

    if (!data.success || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-gray-400">Belum ada data opname</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(o => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition">
        <td class="px-4 py-3 text-sm text-gray-500">${o.tanggal}</td>
        <td class="px-4 py-3 text-sm font-medium">${o.nama_bahan}</td>
        <td class="px-4 py-3 text-right text-sm font-mono">${o.stok_sistem} ${o.satuan}</td>
        <td class="px-4 py-3 text-right text-sm font-mono">${o.stok_fisik} ${o.satuan}</td>
        <td class="px-4 py-3 text-right">
          <span class="text-sm font-mono font-semibold ${o.selisih > 0 ? 'text-green-500' : o.selisih < 0 ? 'text-red-500' : 'text-gray-400'}">
            ${o.selisih >= 0 ? '+' : ''}${o.selisih}
          </span>
        </td>
        <td class="px-4 py-3 text-sm text-gray-500">${o.user_nama}</td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-red-400">Gagal memuat data</td></tr>';
  }
}

// ============================================================
// MANAJEMEN MENU (Admin)
// ============================================================
async function loadMenuAdmin() {
  const tbody = document.getElementById('menuAdminTable');
  try {
    const res  = await fetch('/api/menu');
    const data = await res.json();
    allMenu    = data.data || [];

    if (allMenu.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-gray-400">Belum ada menu</td></tr>';
      return;
    }

    const badges = { Minuman: 'bg-blue-50 text-blue-600', Makanan: 'bg-orange-50 text-orange-600', Snack: 'bg-purple-50 text-purple-600' };

    tbody.innerHTML = allMenu.map(m => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition">
        <td class="px-4 py-3 font-mono text-xs text-gray-500">${m.kode}</td>
        <td class="px-4 py-3 text-sm font-medium">${m.nama}</td>
        <td class="px-4 py-3">
          <span class="px-2 py-0.5 rounded-full text-xs ${badges[m.kategori] || 'bg-gray-50 text-gray-600'}">${m.kategori}</span>
        </td>
        <td class="px-4 py-3 text-right text-sm font-semibold text-espresso">${formatRp(m.harga)}</td>
        <td class="px-4 py-3">
          ${m.tersedia
            ? '<span class="px-2 py-0.5 rounded-full text-xs bg-green-50 text-green-600">Tersedia</span>'
            : '<span class="px-2 py-0.5 rounded-full text-xs bg-red-50 text-red-500">Tidak tersedia</span>'
          }
        </td>
        <td class="px-4 py-3 text-center">
          <button onclick="editMenuAdmin(${m.id})" class="text-cafe-600 hover:underline text-xs mr-2">Edit</button>
          <button onclick="hapusMenu(${m.id},'${m.nama}')" class="text-red-400 hover:underline text-xs">Hapus</button>
        </td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-red-400">Gagal memuat data</td></tr>';
  }
}

function openModalMenu() {
  // Reset semua field
  ['menu-id','menu-kode','menu-nama','menu-harga','menu-deskripsi'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('menu-kategori').value = 'Minuman';
  document.getElementById('resepRows').innerHTML  = '';
  document.getElementById('modalMenuTitle').textContent = 'Tambah Menu';
  openModal('modalMenu');

  // Pastikan allBahan tersedia untuk dropdown resep
  if (allBahan.length === 0) {
    fetch('/api/gudang/bahan').then(r => r.json()).then(d => { allBahan = d.data || []; });
  }
}

async function editMenuAdmin(id) {
  const res  = await fetch(`/api/menu/${id}`);
  const data = await res.json();
  if (!data.success) return;

  const m = data.data;
  document.getElementById('menu-id').value        = m.id;
  document.getElementById('menu-kode').value       = m.kode;
  document.getElementById('menu-nama').value       = m.nama;
  document.getElementById('menu-kategori').value   = m.kategori;
  document.getElementById('menu-harga').value      = m.harga;
  document.getElementById('menu-deskripsi').value  = m.deskripsi;
  document.getElementById('modalMenuTitle').textContent = 'Edit Menu';

  // Load resep
  document.getElementById('resepRows').innerHTML = '';
  if (allBahan.length === 0) {
    const rb = await fetch('/api/gudang/bahan');
    const rd = await rb.json();
    allBahan = rd.data || [];
  }

  (m.resep || []).forEach(r => {
    tambahResepRow(r.bahan_baku_id, r.jumlah);
  });

  openModal('modalMenu');
}

// Tambah baris resep di modal menu
function tambahResepRow(bahanId = '', jumlah = '') {
  const div = document.createElement('div');
  div.className = 'flex gap-2 items-center resep-row';
  div.innerHTML = `
    <select class="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-cafe-400 resep-bahan">
      ${allBahan.map(b => `<option value="${b.id}" ${b.id == bahanId ? 'selected' : ''}>${b.nama} (${b.satuan})</option>`).join('')}
    </select>
    <input type="number" min="0" step="0.01" value="${jumlah}" placeholder="Jml"
      class="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-cafe-400 resep-jumlah" />
    <button onclick="this.closest('.resep-row').remove()" class="text-red-400 hover:text-red-600 px-1 text-lg">×</button>
  `;
  document.getElementById('resepRows').appendChild(div);
}

async function saveMenu() {
  const id       = document.getElementById('menu-id').value;
  const kode     = document.getElementById('menu-kode').value.trim();
  const nama     = document.getElementById('menu-nama').value.trim();
  const kategori = document.getElementById('menu-kategori').value;
  const harga    = parseFloat(document.getElementById('menu-harga').value);
  const deskripsi = document.getElementById('menu-deskripsi').value.trim();

  if (!kode || !nama || !harga) { showToast('Kode, nama, dan harga wajib diisi', 'warning'); return; }

  // Kumpulkan baris resep
  const resep = [];
  document.querySelectorAll('.resep-row').forEach(row => {
    const bahanId = row.querySelector('.resep-bahan')?.value;
    const jml     = parseFloat(row.querySelector('.resep-jumlah')?.value);
    if (bahanId && jml > 0) resep.push({ bahan_baku_id: parseInt(bahanId), jumlah: jml });
  });

  const payload = { kode, nama, kategori, harga, deskripsi, tersedia: 1, resep };
  const isEdit  = Boolean(id);
  const url     = isEdit ? `/api/menu/${id}` : '/api/menu';
  const method  = isEdit ? 'PUT' : 'POST';

  try {
    const res  = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      closeModal('modalMenu');
      loadMenuAdmin();
    } else {
      showToast(data.message, 'error');
    }
  } catch { showToast('Gagal menyimpan menu', 'error'); }
}

async function hapusMenu(id, nama) {
  if (!confirm(`Hapus menu "${nama}"?`)) return;
  const res  = await fetch(`/api/menu/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (data.success) { showToast(data.message, 'success'); loadMenuAdmin(); }
  else showToast(data.message, 'error');
}
