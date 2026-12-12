/* LaundryKu — Vanilla JavaScript + localStorage. No server/database required. */
(() => {
  'use strict';

  const KEY = 'laundryku_js_v1';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const money = (n) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(n) || 0);

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));

  const uid = (prefix) =>
    `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const today = () => new Date().toISOString().slice(0, 10);

  const seed = () => ({
    settings: {
      shopName: 'LaundryKu',
      address: 'Jl. Kebersihan No. 10',
      phone: '081234567890',
      adminUser: 'admin',
      adminPass: 'admin12345',
    },
    services: [
      {
        id: 1,
        name: 'Cuci Reguler',
        description: 'Cuci dan setrika, selesai 2–3 hari.',
        price: 7000,
        active: true,
      },
      {
        id: 2,
        name: 'Cuci Express',
        description: 'Prioritas pengerjaan, selesai 1 hari.',
        price: 12000,
        active: true,
      },
      {
        id: 3,
        name: 'Setrika',
        description: 'Pakaian rapi dan siap digunakan.',
        price: 5000,
        active: true,
      },
    ],
    orders: [],
    payments: [],
    vouchers: [],
    plays: [],
    session: null,
    users: [],
    userSession: null,
  });

  let db;
  try {
    db = JSON.parse(localStorage.getItem(KEY)) || seed();
  } catch {
    db = seed();
  }

  const defaults = seed();
  db = {
    ...defaults,
    ...db,
    settings: { ...defaults.settings, ...(db.settings || {}) },
    users: Array.isArray(db.users) ? db.users : [],
    userSession: db.userSession || null,
  };

  function save() {
    localStorage.setItem(KEY, JSON.stringify(db));
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function active() {
    return !!db.session;
  }

  function userActive() {
    return !!db.userSession;
  }

  function currentUser() {
    return db.users.find((u) => u.id === db.userSession) || null;
  }

  function icon(name, cls = '') {
    return `<i data-lucide="${name}" class="${cls}"></i>`;
  }

  function status(s) {
    return `<span class="status ${String(s).toLowerCase()}">${esc(s)}</span>`;
  }

  function setPage() {
    let p = location.hash.slice(1) || 'home';
    const allowed = [
      'home', 'order', 'track', 'puzzle',
      'dashboard', 'orders', 'services', 'customers',
      'payments', 'vouchers', 'reports', 'settings',
      'login', 'user-login', 'user-register', 'account',
    ];

    if (!allowed.includes(p)) p = 'home';
    if (['dashboard', 'orders', 'services', 'customers', 'payments', 'vouchers', 'reports', 'settings'].includes(p) && !active()) {
      p = 'login';
    }
    if (p === 'account' && !userActive()) p = 'user-login';
    if (p === 'login' && active()) p = 'dashboard';
    if (p === 'user-login' && userActive()) p = 'account';

    render(p);
  }

  function nav(p) {
    location.hash = p;
    $('#sidebar').classList.remove('open');
  }

  function refreshIcons() {
    if (window.lucide) lucide.createIcons();
  }

  function heading(p) {
    const names = {
      home: 'Beranda',
      order: 'Buat Pesanan',
      track: 'Lacak Pesanan',
      puzzle: 'Puzzle Diskon',
      dashboard: 'Dashboard',
      orders: 'Semua Pesanan',
      services: 'Layanan & Harga',
      customers: 'Data Pelanggan',
      payments: 'Pembayaran',
      vouchers: 'Voucher Diskon',
      reports: 'Laporan',
      settings: 'Pengaturan',
      login: 'Login Administrator',
      'user-login': 'Login Pelanggan',
      'user-register': 'Daftar Pelanggan',
      account: 'Profil Saya',
    };

    $('#pageHeading').textContent = names[p] || 'LaundryKu';
    $$('[data-page]').forEach((a) => a.classList.toggle('active', a.dataset.page === p));
    $('#adminNavigation').classList.toggle('hidden', !active());
    $$('.user-only').forEach((a) => a.classList.toggle('hidden', !userActive()));
    $$('.user-guest').forEach((a) => a.classList.toggle('hidden', userActive()));
    $$('.admin-guest').forEach((a) => a.classList.toggle('hidden', active()));

    const u = currentUser();
    $('#sideName').textContent = active() ? 'Administrator' : u ? u.name : 'Pengunjung';
    $('#sideRole').textContent = active() ? 'Admin' : u ? 'Pelanggan' : 'Mode tamu';
    $('#sideAvatar').textContent = active() ? 'A' : u ? u.name.slice(0, 1).toUpperCase() : 'G';
    $('#accountAction').innerHTML = active() || userActive() ? icon('log-out') : icon('log-in');
    $('#userAvatar').textContent = active() ? 'A' : u ? u.name.slice(0, 1).toUpperCase() : 'G';

    refreshIcons();
  }

  function intro(kicker, title, desc, action = '') {
    return `
      <div class="page-intro">
        <div>
          <div class="eyebrow">${kicker}</div>
          <h2>${title}</h2>
          <p class="small" style="margin:0">${desc}</p>
        </div>
        ${action}
      </div>
    `;
  }

  function stat(label, value, ic, foot = 'Ringkasan data') {
    return `
      <div class="stat-card">
        <div class="stat-top"><span>${label}</span><span class="stat-icon">${icon(ic)}</span></div>
        <div class="stat-value">${value}</div>
        <div class="stat-foot">${foot}</div>
      </div>
    `;
  }

  function orderRows(rows) {
    if (!rows.length) {
      return `<tr><td colspan="8"><div class="empty">${icon('inbox')}<br>Belum ada pesanan.</div></td></tr>`;
    }

    return rows.map((o) => `
      <tr>
        <td><b>${esc(o.code)}</b></td>
        <td>${esc(o.name)}<small class="muted" style="display:block">${esc(o.phone)}</small></td>
        <td>${esc(o.service)}</td>
        <td>${o.weight} kg</td>
        <td>${money(o.total)}</td>
        <td>${status(o.status)}</td>
        <td>${status(o.paymentStatus)}</td>
        <td><button class="btn btn-outline btn-sm" data-action="detail" data-id="${o.id}">Detail</button></td>
      </tr>
    `).join('');
  }

  function render(p) {
    heading(p);
    const app = $('#app');

    switch (p) {
      case 'home': app.innerHTML = home(); break;
      case 'order': app.innerHTML = orderForm(); break;
      case 'track': app.innerHTML = trackPage(); break;
      case 'puzzle': app.innerHTML = puzzlePage(); break;
      case 'login': app.innerHTML = loginPage(); break;
      case 'user-login': app.innerHTML = userLoginPage(); break;
      case 'user-register': app.innerHTML = userRegisterPage(); break;
      case 'account': app.innerHTML = accountPage(); break;
      case 'dashboard': app.innerHTML = dashboard(); break;
      case 'orders': app.innerHTML = ordersPage(); break;
      case 'services': app.innerHTML = servicesPage(); break;
      case 'customers': app.innerHTML = customersPage(); break;
      case 'payments': app.innerHTML = paymentsPage(); break;
      case 'vouchers': app.innerHTML = vouchersPage(); break;
      case 'reports': app.innerHTML = reportsPage(); break;
      case 'settings': app.innerHTML = settingsPage(); break;
      default: app.innerHTML = home();
    }

    bindPage(p);
    refreshIcons();
  }

  function home() {
    const done = db.orders.filter((o) => o.status === 'Selesai').length;
    const activeServices = db.services.filter((s) => s.active);
    const activeVouchers = db.vouchers.filter((v) => v.status === 'Aktif' && v.expires >= today()).length;

    return `
      <section class="hero">
        <div class="eyebrow">LAUNDRY CARE, MADE SIMPLE</div>
        <h1>Pakaian bersih,<br>hari lebih ringan.</h1>
        <p>Kelola layanan laundry dengan mudah. Buat pesanan, pantau proses, dan dapatkan informasi tagihan secara transparan.</p>
        <div class="hero-actions">
          <button class="btn btn-white" data-go="order">${icon('plus-circle')} Pesan sekarang</button>
          <button class="btn" style="background:#ffffff20;color:#fff;border:1px solid #ffffff55" data-go="track">${icon('package-search')} Lacak pesanan</button>
        </div>
        <div class="hero-art">${icon('washing-machine')}</div>
      </section>

      <div class="stats-grid">
        ${stat('Total Pesanan', db.orders.length, 'package', 'Semua pesanan tercatat')}
        ${stat('Pesanan Selesai', done, 'check-circle', 'Siap diambil pelanggan')}
        ${stat('Layanan Aktif', activeServices.length, 'shirt', 'Pilihan layanan tersedia')}
        ${stat('Voucher Aktif', activeVouchers, 'ticket-percent', 'Hadiah puzzle diskon')}
      </div>

      <div class="feature-grid">
        <div class="feature-card">
          <span class="stat-icon">${icon('washing-machine')}</span>
          <h3>Layanan fleksibel</h3>
          <p>Pilih jenis layanan sesuai kebutuhan pakaian.</p>
        </div>
        <div class="feature-card">
          <span class="stat-icon">${icon('map-pin')}</span>
          <h3>Tracking mudah</h3>
          <p>Pantau status pesanan dengan kode pesanan.</p>
        </div>
        <div class="feature-card">
          <span class="stat-icon">${icon('credit-card')}</span>
          <h3>Tagihan transparan</h3>
          <p>Total biaya dihitung dari berat dan tarif layanan.</p>
        </div>
      </div>

      <div class="panel" style="margin-top:18px">
        <div class="panel-head">
          <h3>Layanan kami</h3>
          <button class="btn btn-outline btn-sm" data-go="order">Buat pesanan ${icon('arrow-right')}</button>
        </div>
        <div class="service-grid">
          ${activeServices.map((s) => `
            <div class="service-card">
              <span class="stat-icon">${icon('sparkles')}</span>
              <h3>${esc(s.name)}</h3>
              <p>${esc(s.description)}</p>
              <div class="price">${money(s.price)} <span class="muted small">/ kg</span></div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function orderForm() {
    const serviceOptions = db.services
      .filter((s) => s.active)
      .map((s) => `<option value="${s.id}">${esc(s.name)} — ${money(s.price)}/kg</option>`)
      .join('');

    return `
      ${intro('NEW ORDER', 'Buat pesanan laundry', 'Isi data pelanggan dan pilih layanan yang dibutuhkan.')}
      <div class="panel">
        <form id="orderForm">
          <div class="form-grid">
            <div class="field"><label>Nama pelanggan *</label><input name="name" required placeholder="Nama lengkap"></div>
            <div class="field"><label>Nomor WhatsApp *</label><input name="phone" required placeholder="08xxxxxxxxxx"></div>
            <div class="field full-span"><label>Alamat</label><textarea name="address" placeholder="Alamat penjemputan / pelanggan"></textarea></div>
            <div class="field"><label>Layanan *</label><select name="service" required>${serviceOptions}</select></div>
            <div class="field"><label>Estimasi berat (kg) *</label><input type="number" name="weight" min="0.1" step="0.1" value="2" required></div>
            <div class="field"><label>Kode voucher (opsional)</label><input name="voucher" placeholder="KODEVOUCHER"></div>
            <div class="field"><label>Catatan</label><input name="notes" placeholder="Catatan tambahan"></div>
          </div>
          <div class="notice" style="margin-top:17px">
            ${icon('info')} Pembayaran pada versi localStorage adalah simulasi pencatatan. Tidak ada transaksi uang sungguhan yang diproses.
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit">${icon('check')} Simpan Pesanan</button>
            <button class="btn btn-outline" type="reset">Reset</button>
          </div>
        </form>
      </div>
    `;
  }

  function trackPage() {
    return `
      ${intro('ORDER TRACKING', 'Lacak pesanan', 'Masukkan kode pesanan untuk melihat status pengerjaan.')}
      <div class="panel">
        <form id="trackForm" class="toolbar">
          <input class="search-input" name="code" placeholder="Contoh: LK-XXXXXXXX" required>
          <button class="btn btn-primary">${icon('search')} Cari Pesanan</button>
        </form>
        <div id="trackResult"></div>
      </div>
    `;
  }

  function puzzlePage() {
    return `
      ${intro('LAUNDRYKU REWARDS', 'Puzzle Diskon', 'Geser kotak sampai tersusun sempurna untuk mendapatkan voucher.')}
      <div class="panel" style="text-align:center">
        <span class="stat-icon" style="margin:auto">${icon('puzzle')}</span>
        <h3 style="margin-top:13px">Susun puzzle 3 × 3</h3>
        <p class="small">Geser kotak yang bersebelahan dengan ruang kosong. Selesaikan puzzle untuk mendapatkan kode voucher.</p>
        <div class="puzzle-stats">
          <div class="puzzle-stat"><small>Langkah</small><b id="moves">0</b></div>
          <div class="puzzle-stat"><small>Waktu</small><b id="timer">00:00</b></div>
        </div>
        <div class="puzzle-board" id="puzzleBoard"></div>
        <div class="form-grid" style="max-width:500px;margin:15px auto;text-align:left">
          <div class="field full-span"><label>Nomor HP untuk voucher</label><input id="puzzlePhone" placeholder="08xxxxxxxxxx"></div>
        </div>
        <button class="btn btn-primary" id="puzzleClaim" disabled>${icon('gift')} Klaim Voucher</button>
        <button class="btn btn-outline" id="puzzleReset">Acak ulang</button>
        <div id="puzzleResult"></div>
        <p class="small muted" style="margin:15px 0 0">Voucher tersimpan di browser ini dan berlaku 30 hari.</p>
      </div>
    `;
  }

  function loginPage() {
    return `
      <div class="login-wrap">
        <div class="login-brand">
          <span class="brand-icon">${icon('washing-machine')}</span>
          <h2>Selamat datang kembali</h2>
          <p class="small">Masuk ke panel administrator LaundryKu.</p>
        </div>
        <div class="panel">
          <form id="loginForm">
            <div class="field"><label>Username</label><input name="username" required value="admin"></div>
            <div class="field" style="margin-top:14px"><label>Password</label><input name="password" type="password" required placeholder="Masukkan password"></div>
            <button class="btn btn-primary full" style="margin-top:20px">${icon('log-in')} Masuk Admin</button>
          </form>
          <div class="notice warn" style="margin:16px 0 0">
            Akun awal: <b>admin</b> / <b>admin12345</b>. Ubah melalui Pengaturan. Login ini hanya pengunci tampilan lokal, bukan autentikasi aman.
          </div>
        </div>
      </div>
    `;
  }

  function userLoginPage() {
    return `
      <div class="login-wrap">
        <div class="login-brand">
          <span class="brand-icon">${icon('user-round')}</span>
          <h2>Login pelanggan</h2>
          <p class="small">Masuk untuk melihat pesanan yang terhubung dengan nomor HP akunmu.</p>
        </div>
        <div class="panel">
          <form id="userLoginForm">
            <div class="field"><label>Nomor WhatsApp</label><input name="phone" required placeholder="08xxxxxxxxxx"></div>
            <div class="field" style="margin-top:14px"><label>Password</label><input name="password" type="password" required placeholder="Password akun"></div>
            <button class="btn btn-primary full" style="margin-top:20px">${icon('log-in')} Login Pelanggan</button>
          </form>
          <p class="small" style="text-align:center;margin:17px 0 0">
            Belum punya akun? <a href="#user-register" style="color:var(--primary);font-weight:800">Daftar sekarang</a>
          </p>
          <div class="notice" style="margin-top:15px">
            Akun pelanggan hanya untuk menyimpan profil dan melihat pesanan berdasarkan nomor HP. Kamu tetap bisa membuat pesanan tanpa login.
          </div>
        </div>
      </div>
    `;
  }

  function userRegisterPage() {
    return `
      <div class="login-wrap">
        <div class="login-brand">
          <span class="brand-icon">${icon('user-plus')}</span>
          <h2>Buat akun pelanggan</h2>
          <p class="small">Daftar agar lebih mudah melihat riwayat pesananmu.</p>
        </div>
        <div class="panel">
          <form id="userRegisterForm">
            <div class="field"><label>Nama lengkap</label><input name="name" required></div>
            <div class="field" style="margin-top:13px"><label>Nomor WhatsApp</label><input name="phone" required placeholder="08xxxxxxxxxx"></div>
            <div class="field" style="margin-top:13px"><label>Password (minimal 6 karakter)</label><input name="password" type="password" minlength="6" required></div>
            <button class="btn btn-primary full" style="margin-top:20px">${icon('user-plus')} Daftar Akun</button>
          </form>
          <p class="small" style="text-align:center;margin:17px 0 0">
            Sudah punya akun? <a href="#user-login" style="color:var(--primary);font-weight:800">Login</a>
          </p>
        </div>
      </div>
    `;
  }

  function accountPage() {
    const u = currentUser();
    if (!u) return userLoginPage();

    const mine = db.orders.filter((o) => o.phone === u.phone);
    const rowsHtml = mine.length
      ? mine.map((o) => `
          <tr>
            <td><b>${esc(o.code)}</b></td>
            <td>${esc(o.date)}</td>
            <td>${esc(o.service)}</td>
            <td>${money(o.total)}</td>
            <td>${status(o.status)}</td>
            <td>${status(o.paymentStatus)}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="6" class="empty">Belum ada pesanan dengan nomor ini.</td></tr>';

    return `
      ${intro('CUSTOMER ACCOUNT', 'Profil Saya', 'Kelola informasi akun dan lihat pesanan yang menggunakan nomor HP terdaftar.', `<button class="btn btn-outline" id="userLogout">${icon('log-out')} Logout</button>`)}
      <div class="panel">
        <div class="profile-card">
          <span class="profile-avatar">${esc(u.name.slice(0, 1).toUpperCase())}</span>
          <div>
            <h3>${esc(u.name)}</h3>
            <p class="small" style="margin:0">${esc(u.phone)}</p>
          </div>
        </div>
        <form id="profileForm" style="margin-top:22px">
          <div class="form-grid">
            <div class="field"><label>Nama</label><input name="name" value="${esc(u.name)}" required></div>
            <div class="field">
              <label>Nomor WhatsApp</label>
              <input value="${esc(u.phone)}" disabled>
              <small class="muted">Nomor HP akun tidak dapat diubah.</small>
            </div>
            <div class="field full-span">
              <label>Ganti password (opsional)</label>
              <input name="password" type="password" minlength="6" placeholder="Kosongkan jika tidak ingin mengganti">
            </div>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary">${icon('save')} Simpan Profil</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <div class="panel-head">
          <h3>Riwayat pesanan saya</h3>
          <span class="status">${mine.length} pesanan</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode</th><th>Tanggal</th><th>Layanan</th><th>Total</th><th>Status</th><th>Pembayaran</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function dashboard() {
    const paid = db.payments.filter((p) => p.status === 'Lunas').reduce((a, p) => a + p.amount, 0);
    const unpaid = db.orders.filter((o) => o.paymentStatus !== 'Lunas').length;
    const uniqueCustomers = new Set(db.orders.map((o) => o.phone)).size;

    return `
      ${intro('OVERVIEW', 'Dashboard', 'Pantau aktivitas operasional LaundryKu hari ini.')}
      <div class="stats-grid">
        ${stat('Total Pesanan', db.orders.length, 'package')}
        ${stat('Belum Dibayar', unpaid, 'clock')}
        ${stat('Pendapatan', money(paid), 'wallet')}
        ${stat('Pelanggan', uniqueCustomers, 'users')}
      </div>
      <div class="panel">
        <div class="panel-head">
          <h3>Pesanan terbaru</h3>
          <button class="btn btn-outline btn-sm" data-go="orders">Lihat semua</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode</th><th>Pelanggan</th><th>Layanan</th><th>Berat</th><th>Total</th><th>Status</th><th>Pembayaran</th><th>Aksi</th></tr></thead>
            <tbody>${orderRows([...db.orders].reverse().slice(0, 7))}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function ordersPage() {
    const statuses = ['Menunggu', 'Diproses', 'Siap Diambil', 'Selesai', 'Dibatalkan'];

    return `
      ${intro('ORDER MANAGEMENT', 'Semua Pesanan', 'Kelola status pengerjaan dan pembayaran pesanan.', `<button class="btn btn-primary" data-go="order">${icon('plus')} Pesanan Baru</button>`)}
      <div class="panel">
        <div class="toolbar">
          <input class="search-input" id="orderSearch" placeholder="Cari kode / nama / nomor HP...">
          <select class="search-input" id="orderFilter" style="max-width:170px">
            <option value="">Semua status</option>
            ${statuses.map((s) => `<option>${s}</option>`).join('')}
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode</th><th>Pelanggan</th><th>Layanan</th><th>Berat</th><th>Total</th><th>Status</th><th>Bayar</th><th>Aksi</th></tr></thead>
            <tbody id="ordersBody">${orderRows([...db.orders].reverse())}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function servicesPage() {
    return `
      ${intro('SERVICE MANAGEMENT', 'Layanan Laundry', 'Atur daftar layanan dan harga per kilogram.')}
      <div class="panel">
        <form id="serviceForm">
          <input type="hidden" name="id">
          <div class="form-grid">
            <div class="field"><label>Nama layanan</label><input name="name" required></div>
            <div class="field"><label>Harga per kg (Rp)</label><input name="price" type="number" min="0" required></div>
            <div class="field full-span"><label>Deskripsi</label><input name="description"></div>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary">${icon('save')} Simpan Layanan</button>
            <button type="reset" class="btn btn-outline" id="serviceReset">Kosongkan</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Nama</th><th>Deskripsi</th><th>Harga/kg</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${db.services.map((s) => `
                <tr>
                  <td><b>${esc(s.name)}</b></td>
                  <td>${esc(s.description)}</td>
                  <td>${money(s.price)}</td>
                  <td>${status(s.active ? 'Aktif' : 'Nonaktif')}</td>
                  <td>
                    <button class="btn btn-outline btn-sm" data-action="edit-service" data-id="${s.id}">Edit</button>
                    <button class="btn btn-outline btn-sm" data-action="toggle-service" data-id="${s.id}">${s.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function customersPage() {
    const map = new Map();
    db.orders.forEach((o) => {
      const c = map.get(o.phone) || {
        name: o.name,
        phone: o.phone,
        address: o.address,
        count: 0,
        total: 0,
      };
      c.count++;
      c.total += o.total;
      map.set(o.phone, c);
    });

    const rowsHtml = map.size
      ? [...map.values()].map((c) => `
          <tr>
            <td><b>${esc(c.name)}</b></td>
            <td>${esc(c.phone)}</td>
            <td>${esc(c.address || '—')}</td>
            <td>${c.count}</td>
            <td>${money(c.total)}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="5" class="empty">Belum ada data pelanggan.</td></tr>';

    return `
      ${intro('CUSTOMER DATA', 'Pelanggan', 'Daftar pelanggan berdasarkan pesanan yang tersimpan di browser.')}
      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Nama</th><th>Nomor HP</th><th>Alamat</th><th>Jumlah Pesanan</th><th>Total Belanja</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function paymentsPage() {
    const rowsHtml = db.payments.length
      ? db.payments.map((p) => {
          const o = db.orders.find((item) => item.id === p.orderId);
          return `
            <tr>
              <td>${esc(p.date)}</td>
              <td>${esc(o?.code || '—')}</td>
              <td>${esc(o?.name || '—')}</td>
              <td>${esc(p.method)}</td>
              <td>${money(p.amount)}</td>
              <td>${status(p.status)}</td>
              <td>${p.status !== 'Lunas' ? `<button class="btn btn-primary btn-sm" data-action="mark-paid" data-id="${p.id}">Tandai Lunas</button>` : '—'}</td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="7" class="empty">Belum ada pembayaran.</td></tr>';

    return `
      ${intro('PAYMENT RECORDS', 'Pembayaran', 'Riwayat pembayaran simulasi yang dicatat pada aplikasi.')}
      <div class="notice warn">
        Mode tanpa backend: tombol bayar hanya mengubah status pembayaran lokal. Tidak terhubung ke Midtrans atau rekening bank.
      </div>
      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tanggal</th><th>Kode Pesanan</th><th>Pelanggan</th><th>Metode</th><th>Jumlah</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function vouchersPage() {
    const rowsHtml = db.vouchers.length
      ? db.vouchers.map((v) => {
          const isExpired = v.status === 'Aktif' && v.expires < today();
          return `
            <tr>
              <td><b>${esc(v.code)}</b></td>
              <td>${esc(v.phone)}</td>
              <td>${v.discount}%</td>
              <td>${esc(v.created)}</td>
              <td>${esc(v.expires)}</td>
              <td>${status(isExpired ? 'Kedaluwarsa' : v.status)}</td>
              <td>${v.status === 'Aktif' ? `<button class="btn btn-outline btn-sm" data-action="redeem-voucher" data-id="${v.id}">Tandai digunakan</button>` : '—'}</td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="7" class="empty">Belum ada voucher.</td></tr>';

    return `
      ${intro('REWARD MANAGEMENT', 'Voucher Diskon', 'Voucher yang dibuat melalui permainan puzzle.')}
      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode</th><th>Nomor HP</th><th>Diskon</th><th>Dibuat</th><th>Kedaluwarsa</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function reportsPage() {
    const total = db.orders.reduce((a, o) => a + o.total, 0);
    const paid = db.payments.filter((p) => p.status === 'Lunas').reduce((a, p) => a + p.amount, 0);
    const done = db.orders.filter((o) => o.status === 'Selesai').length;

    const rowsHtml = db.orders.length
      ? db.orders.map((o) => `
          <tr>
            <td>${esc(o.date)}</td>
            <td>${esc(o.code)}</td>
            <td>${esc(o.name)}</td>
            <td>${esc(o.service)}</td>
            <td>${money(o.total)}</td>
            <td>${esc(o.status)}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="6" class="empty">Belum ada data.</td></tr>';

    return `
      ${intro('BUSINESS REPORT', 'Laporan', 'Ringkasan data pesanan dan pembayaran tersimpan.')}
      <div class="stats-grid">
        ${stat('Total Nilai Pesanan', money(total), 'receipt')}
        ${stat('Pembayaran Diterima', money(paid), 'wallet')}
        ${stat('Sisa Tagihan', money(total - paid), 'clock')}
        ${stat('Pesanan Selesai', done, 'check-circle')}
      </div>
      <div class="panel">
        <div class="panel-head">
          <h3>Rekap pesanan</h3>
          <button class="btn btn-primary btn-sm" id="exportCsv">${icon('download')} Export CSV</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tanggal</th><th>Kode</th><th>Pelanggan</th><th>Layanan</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function settingsPage() {
    return `
      ${intro('STORE SETTINGS', 'Pengaturan', 'Atur identitas toko dan akun admin lokal.')}
      <div class="panel">
        <h3>Informasi toko</h3>
        <form id="settingsForm">
          <div class="form-grid">
            <div class="field"><label>Nama toko</label><input name="shopName" value="${esc(db.settings.shopName)}" required></div>
            <div class="field"><label>Nomor telepon</label><input name="phone" value="${esc(db.settings.phone)}"></div>
            <div class="field full-span"><label>Alamat</label><textarea name="address">${esc(db.settings.address)}</textarea></div>
          </div>
          <h3 style="margin-top:25px">Akun administrator</h3>
          <div class="form-grid">
            <div class="field"><label>Username baru</label><input name="adminUser" value="${esc(db.settings.adminUser)}" required></div>
            <div class="field"><label>Password baru</label><input name="adminPass" type="password" value="${esc(db.settings.adminPass)}" required minlength="6"></div>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary">${icon('save')} Simpan Pengaturan</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <h3>Backup & pemulihan data</h3>
        <p class="small">Unduh seluruh data sebagai file JSON. Gunakan file tersebut untuk memulihkan data pada browser/perangkat lain.</p>
        <div class="form-actions">
          <button class="btn btn-outline" id="backupData">${icon('download')} Backup JSON</button>
          <label class="btn btn-outline" for="restoreFile">${icon('upload')} Restore JSON</label>
          <input type="file" id="restoreFile" accept="application/json" class="hidden">
          <button class="btn btn-outline" id="resetData">${icon('trash-2')} Reset seluruh data</button>
        </div>
      </div>
    `;
  }

  function bindPage(p) {
    const app = $('#app');

    $$('[data-go]', app).forEach((b) => b.addEventListener('click', () => nav(b.dataset.go)));
    $('#orderForm')?.addEventListener('submit', createOrder);
    $('#trackForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      showTrack(e.target.code.value);
    });
    $('#userLoginForm')?.addEventListener('submit', userLogin);
    $('#userRegisterForm')?.addEventListener('submit', userRegister);
    $('#profileForm')?.addEventListener('submit', saveProfile);
    $('#userLogout')?.addEventListener('click', logoutUser);

    $('#loginForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      if (f.get('username') === db.settings.adminUser && f.get('password') === db.settings.adminPass) {
        db.session = true;
        db.userSession = null;
        save();
        toast('Login admin berhasil.');
        nav('dashboard');
      } else {
        toast('Username atau password salah.');
      }
    });

    $('#serviceForm')?.addEventListener('submit', saveService);
    $('#settingsForm')?.addEventListener('submit', saveSettings);
    $('#orderSearch')?.addEventListener('input', filterOrders);
    $('#orderFilter')?.addEventListener('change', filterOrders);
    $('#exportCsv')?.addEventListener('click', exportCsv);
    $('#backupData')?.addEventListener('click', backup);
    $('#restoreFile')?.addEventListener('change', restore);
    $('#resetData')?.addEventListener('click', resetData);
    $('#puzzleReset')?.addEventListener('click', startPuzzle);
    $('#puzzleClaim')?.addEventListener('click', claimPuzzle);

    if (p === 'puzzle' && typeof startPuzzle === 'function') startPuzzle();
  }

  function createOrder(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const service = db.services.find((s) => s.id == Number(f.get('service')));
    if (!service) return toast('Pilih layanan yang tersedia.');

    let discount = 0;
    let voucher = null;
    const code = String(f.get('voucher') || '').trim().toUpperCase();

    if (code) {
      voucher = db.vouchers.find(
        (v) =>
          v.code === code &&
          v.phone === String(f.get('phone')).trim() &&
          v.status === 'Aktif' &&
          v.expires >= today()
      );
      if (!voucher) return toast('Voucher tidak valid, sudah digunakan, atau nomor HP tidak cocok.');
      discount = voucher.discount;
      voucher.status = 'Digunakan';
    }

    const weight = Number(f.get('weight'));
    const subtotal = weight * service.price;
    const total = Math.max(0, Math.round((subtotal * (100 - discount)) / 100));

    const order = {
      id: uid('ORD'),
      code: `LK-${Date.now().toString().slice(-8)}`,
      date: today(),
      name: String(f.get('name')).trim(),
      phone: String(f.get('phone')).trim(),
      address: String(f.get('address')).trim(),
      service: service.name,
      serviceId: service.id,
      price: service.price,
      weight,
      total,
      discount,
      voucher: code,
      notes: f.get('notes'),
      customerId: currentUser()?.id || null,
      status: 'Menunggu',
      paymentStatus: 'Belum Lunas',
    };

    db.orders.push(order);
    db.payments.push({
      id: uid('PAY'),
      orderId: order.id,
      amount: total,
      method: 'Belum dipilih',
      status: 'Belum Lunas',
      date: today(),
    });

    save();
    e.target.reset();

    showModal(
      'Pesanan berhasil dibuat',
      `
        <div class="notice success">Pesanan berhasil disimpan di browser ini.</div>
        <div class="receipt-line"><span>Kode Pesanan</span><b>${esc(order.code)}</b></div>
        <div class="receipt-line"><span>Nama</span><b>${esc(order.name)}</b></div>
        <div class="receipt-line"><span>Layanan</span><b>${esc(order.service)}</b></div>
        <div class="receipt-line"><span>Berat</span><b>${order.weight} kg</b></div>
        <div class="receipt-line"><span>Diskon</span><b>${discount}%</b></div>
        <div class="receipt-line"><span>Total</span><b class="receipt-total">${money(total)}</b></div>
        <div class="form-actions">
          <button class="btn btn-primary" onclick="window.LaundryKu.printOrder('${order.id}')">${icon('printer')} Cetak invoice</button>
          <button class="btn btn-outline" onclick="window.LaundryKu.go('track')">Lacak pesanan</button>
        </div>
      `
    );
  }

  function userLogin(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const phone = String(f.get('phone')).trim();
    const u = db.users.find((x) => x.phone === phone && x.password === f.get('password'));
    if (!u) return toast('Nomor HP atau password salah.');

    db.userSession = u.id;
    db.session = null;
    save();
    toast('Login pelanggan berhasil.');
    nav('account');
  }

  function userRegister(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const phone = String(f.get('phone')).trim();
    if (db.users.some((u) => u.phone === phone)) return toast('Nomor HP sudah terdaftar.');

    const u = {
      id: uid('USR'),
      name: String(f.get('name')).trim(),
      phone,
      password: f.get('password'),
      created: today(),
    };

    db.users.push(u);
    db.userSession = u.id;
    save();
    toast('Akun berhasil dibuat.');
    nav('account');
  }

  function logoutUser() {
    if (!userActive()) return;
    if (!confirm('Keluar dari akun pelanggan?')) return;

    db.userSession = null;
    save();
    toast('Kamu berhasil logout.');
    nav('home');
  }

  function saveProfile(e) {
    e.preventDefault();
    const u = currentUser();
    if (!u) return;

    const f = new FormData(e.target);
    const name = String(f.get('name')).trim();
    const password = String(f.get('password') || '');

    if (password && password.length < 6) return toast('Password minimal 6 karakter.');

    u.name = name;
    if (password) u.password = password;

    save();
    toast('Profil berhasil diperbarui.');
    render('account');
  }

  function showTrack(code) {
    const o = db.orders.find((x) => x.code.toUpperCase() === String(code).trim().toUpperCase());
    const box = $('#trackResult');

    if (!o) {
      box.innerHTML = '<div class="empty">Kode pesanan tidak ditemukan.</div>';
      return;
    }

    box.innerHTML = `
      <div class="notice success">Pesanan ditemukan.</div>
      <div class="receipt-line"><span>Kode pesanan</span><b>${esc(o.code)}</b></div>
      <div class="receipt-line"><span>Pelanggan</span><b>${esc(o.name)}</b></div>
      <div class="receipt-line"><span>Layanan</span><b>${esc(o.service)}</b></div>
      <div class="receipt-line"><span>Berat aktual</span><b>${o.weight} kg</b></div>
      <div class="receipt-line"><span>Status</span>${status(o.status)}</div>
      <div class="receipt-line"><span>Pembayaran</span>${status(o.paymentStatus)}</div>
      <div class="receipt-line"><span>Total tagihan</span><b class="receipt-total">${money(o.total)}</b></div>
      <div class="form-actions">
        <button class="btn btn-primary" data-action="pay-order" data-id="${o.id}">${icon('credit-card')} Simulasi Pembayaran</button>
        <button class="btn btn-outline" data-action="invoice" data-id="${o.id}">${icon('printer')} Cetak Invoice</button>
      </div>
    `;
  }

  function showModal(title, html) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    $('#modal').showModal();
    refreshIcons();
  }

  function detailOrder(id) {
    const o = db.orders.find((x) => x.id === id);
    if (!o) return;

    const statuses = ['Menunggu', 'Diproses', 'Siap Diambil', 'Selesai', 'Dibatalkan'];
    const optionsHtml = statuses
      .map((s) => `<option ${o.status === s ? 'selected' : ''}>${s}</option>`)
      .join('');

    showModal(
      'Detail Pesanan',
      `
        <div class="receipt-line"><span>Kode</span><b>${esc(o.code)}</b></div>
        <div class="receipt-line"><span>Pelanggan</span><b>${esc(o.name)}</b></div>
        <div class="receipt-line"><span>Nomor HP</span><b>${esc(o.phone)}</b></div>
        <div class="receipt-line"><span>Alamat</span><b>${esc(o.address || '—')}</b></div>
        <div class="receipt-line"><span>Layanan</span><b>${esc(o.service)}</b></div>
        <div class="receipt-line"><span>Berat</span><b>${o.weight} kg</b></div>
        <div class="receipt-line"><span>Total</span><b>${money(o.total)}</b></div>
        <div class="receipt-line"><span>Status</span>${status(o.status)}</div>
        <div class="receipt-line"><span>Pembayaran</span>${status(o.paymentStatus)}</div>
        ${o.notes ? `<p class="small">Catatan: ${esc(o.notes)}</p>` : ''}
        <div class="field" style="margin-top:15px">
          <label>Ubah status pesanan</label>
          <select id="changeStatus">${optionsHtml}</select>
        </div>
        <div class="form-actions">
          <button class="btn btn-primary" data-action="save-status" data-id="${o.id}">Simpan Status</button>
          <button class="btn btn-outline" data-action="invoice" data-id="${o.id}">Cetak Invoice</button>
        </div>
      `
    );
  }

  function filterOrders() {
    const q = ($('#orderSearch')?.value || '').toLowerCase();
    const s = $('#orderFilter')?.value || '';
    const rows = db.orders.filter(
      (o) => (!s || o.status === s) && [o.code, o.name, o.phone].some((x) => String(x).toLowerCase().includes(q))
    );
    $('#ordersBody').innerHTML = orderRows([...rows].reverse());
  }

  function saveService(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const id = f.get('id');
    const data = {
      name: String(f.get('name')).trim(),
      description: String(f.get('description')).trim(),
      price: Number(f.get('price')),
    };

    if (id) {
      const target = db.services.find((s) => s.id == id);
      if (target) Object.assign(target, data);
    } else {
      db.services.push({ id: Date.now(), ...data, active: true });
    }

    save();
    toast('Layanan disimpan.');
    render('services');
  }

  function saveSettings(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    db.settings = {
      ...db.settings,
      shopName: String(f.get('shopName')).trim(),
      phone: String(f.get('phone')).trim(),
      address: String(f.get('address')).trim(),
      adminUser: String(f.get('adminUser')).trim(),
      adminPass: String(f.get('adminPass')),
    };

    save();
    toast('Pengaturan disimpan.');
    render('settings');
  }

  window.LaundryKu = {
    go: nav,
    detailOrder,
  };

  window.addEventListener('hashchange', setPage);
  window.addEventListener('DOMContentLoaded', setPage);
})();