/* =====================================================================
   app.js — Store, login (username + PIN / Google), kerangka aplikasi, router,
            pencarian, notifikasi, status sinkron, kunci layar otomatis
   ===================================================================== */
'use strict';
const Pages = {};
const Store = {
  me: null, perm: [], aturan: {}, keuangan: false, app: null, opsi: {}, menu: [], hariIni: null, notif: [], dashboard: null, demo: false, modul: [], aturanPin: {}, versi: '',
  set(d) {
    ['me', 'perm', 'aturan', 'keuangan', 'app', 'opsi', 'menu', 'hariIni', 'notif', 'dashboard', 'demo', 'modul', 'serverHariIni', 'aturanPin', 'versi'].forEach((k) => { if (d[k] !== undefined) this[k] = d[k]; });
    try { localStorage.setItem('rp:boot', JSON.stringify({ me: this.me, perm: this.perm, aturan: this.aturan, keuangan: this.keuangan, app: this.app, opsi: this.opsi, menu: this.menu, hariIni: this.hariIni, notif: this.notif, dashboard: this.dashboard, demo: this.demo, modul: this.modul, aturanPin: this.aturanPin, versi: this.versi, t: Date.now() })); } catch (e) { }
    if (d.app) terapkanTema(d.app);
  },
  punya(p) { return this.perm.indexOf(p) > -1; },
  sup() { return !!(this.me && this.me.peran === 'SUPERADMIN'); },
  owner() { return this.sup(); },
  staff() { return !!(this.me && this.me.peran === 'STAFF'); },
  bolehKoreksi() { return this.sup(); },                              // v2.1: tanggal terkunci hanya bisa dibuka Superadmin (PIN)
  bolehDataLain() { return this.sup() || !!(this.aturan && this.aturan.ubahDataLain); }
};

/* Parameter kanonik (halaman & prefetch memakai kunci cache yang sama) */
const Param = {
  analitik: (preset = '30') => { const s = hariIni(); if (preset === 'bulan') return { dari: awalBulan(s), sampai: s }; const n = +preset || 30; return { dari: addDays(s, -(n - 1)), sampai: s }; },
  rekap: () => ({ dari: awalBulan(), sampai: hariIni() }),
  bulan30: () => ({ dari: addDays(hariIni(), -29), sampai: hariIni() }),
  minggu: () => ({ dari: addDays(hariIni(), -6), sampai: hariIni() })
};

const NAV = [
  { grp: 'Ringkasan', items: [{ k: 'beranda', l: 'Beranda', i: 'home' }, { k: 'dashboard', l: 'Dashboard keuangan', i: 'grid' }, { k: 'analitik', l: 'Analitik penjualan', i: 'chart' }] },
  { grp: 'Pencatatan harian', items: [{ k: 'penjualan', l: 'Catat penjualan', i: 'cup' }, { k: 'biaya', l: 'Biaya operasional', i: 'receipt' }, { k: 'closing', l: 'Preview & closing', i: 'lock' }, { k: 'kalender', l: 'Kalender jualan', i: 'calendar' }] },
  { grp: 'Belanja & acara', items: [{ k: 'belanja', l: 'Belanja bahan & alat', i: 'bag' }, { k: 'acara', l: 'Pesanan acara', i: 'gift' }, { k: 'aset', l: 'Aset inventaris', i: 'stall' }] },
  { grp: 'Keuangan', items: [{ k: 'rekap', l: 'Rekap kas & laba-rugi', i: 'book' }, { k: 'tutupbuku', l: 'Tutup buku bulanan', i: 'lock' }, { k: 'dana', l: 'Dana Aset', i: 'shield' }, { k: 'laporan', l: 'Laporan & unduh', i: 'file' }] },
  { grp: 'Administrasi', items: [{ k: 'menu', l: 'Master menu', i: 'list' }, { k: 'pengguna', l: 'Pengguna & PIN', i: 'users' }, { k: 'pengaturan', l: 'Pengaturan', i: 'settings' }] }
];
const LABEL_BAWAH = { penjualan: 'Penjualan', biaya: 'Biaya', closing: 'Closing', dashboard: 'Dashboard', beranda: 'Beranda', belanja: 'Belanja', acara: 'Acara', kalender: 'Kalender', rekap: 'Rekap' };
const bolehNav = (k) => !!Pages[k] && (Pages[k].izin ? Pages[k].izin() : Store.punya(k));
const navItem = (k) => { for (const g of NAV) for (const i of g.items) if (i.k === k) return i; return null; };

const App = {
  cur: null, cleanup: null,
  async init() {
    const boot = $('#boot-screen'); if (boot) setTimeout(() => { boot.classList.add('hide'); setTimeout(() => boot.remove(), 300); }, 120);
    if (!API.siap()) return this.layarKonfigurasi();
    window.addEventListener('hashchange', () => this.route());
    document.addEventListener('net', () => this.updateNet());
    document.addEventListener('antrean', () => this.updateBanner());
    document.addEventListener('server', () => this.updateNet());
    document.addEventListener('versi', () => this.updateBanner());
    addEventListener('keydown', (e) => {
      if (e.key === 'F2' && API.token && Store.punya('penjualan')) { e.preventDefault(); location.hash = '#/penjualan'; }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && API.token) { const s = $('#gsearch input'); if (s && s.offsetParent) { e.preventDefault(); s.focus(); s.select(); } }
    });
    Kunci.pasang();
    const cached = (() => { try { return JSON.parse(localStorage.getItem('rp:boot') || 'null'); } catch (e) { return null; } })();
    if (API.token && cached && cached.me && cached.me.username !== undefined) {
      Store.set(cached); this.shell(); this.route();
      this.segarkanBoot();
    } else if (API.token) {
      Loader.show('Membuka aplikasi…');
      const ok = await this.segarkanBoot(); Loader.hide();
      if (ok) { this.shell(); this.route(); } else this.login();
    } else this.login();
  },
  async segarkanBoot() {
    try {
      const r = await API.call('boot', {});
      if (r.success) {
        const lamaPerm = JSON.stringify(Store.perm), lamaApp = JSON.stringify(Store.app), lamaOpsi = JSON.stringify(Store.opsi);
        Store.set(r.data);
        if ($('.app')) { if (lamaPerm !== JSON.stringify(Store.perm) || lamaApp !== JSON.stringify(Store.app)) { this.shell(); this.route(); } else { this.updateNotif(); document.dispatchEvent(new CustomEvent('boot', { detail: { opsiBerubah: lamaOpsi !== JSON.stringify(Store.opsi) } })); } }
        if (r.data.me && r.data.me.wajibGanti) setTimeout(() => this.gantiPin(true), 300);
        this.prefetch();
        Antrean.sinkron({ diam: true });
        return true;
      }
      return false;
    } catch (e) { if ($('.app')) this.updateNet(); return !!Store.me; }
  },
  async muatHariIni() {
    try { const r = await API.call('hari', { tanggal: hariIni(), _fresh: true }); if (r.success) { Store.set({ hariIni: r.data }); document.dispatchEvent(new CustomEvent('hariIni')); } } catch (e) { }
  },
  prefetch() {
    const p = Store.punya.bind(Store), L = [];
    if (p('penjualan') || p('closing')) L.push(['hari', { tanggal: addDays(hariIni(), -1) }]);
    if (p('closing')) L.push(['closing.status', { tanggal: hariIni() }]);
    if (p('aset')) L.push(['aset.list', {}]);
    if (p('menu')) L.push(['menu.list', {}]);
    if (p('rekap')) L.push(['rekap.list', Param.rekap()]);
    if (p('belanja')) { L.push(['belanja.list', Param.bulan30()]); L.push(['belanja.saran', {}]); }
    if (p('analitik')) L.push(['analitik', Param.analitik('30')]);
    if (p('kalender') || p('beranda')) L.push(['kalender', { bulan: hariIni().slice(0, 7) }]);
    if (p('acara')) L.push(['acara.list', {}]);
    if (p('pengguna')) L.push(['pengguna.list', {}]);
    const jalan = () => prefetch(L);
    if ('requestIdleCallback' in window) requestIdleCallback(jalan, { timeout: 2500 }); else setTimeout(jalan, 800);
    if (p('belanja') || p('acara') || p('closing') || p('laporan')) Lib.siapkan();
  },

  /* ---------------- Layar konfigurasi (URL /exec belum diisi) ---------------- */
  layarKonfigurasi() {
    document.body.innerHTML = `<div class="login"><div class="card login-card" style="max-width:560px"><div class="icon-box warning" style="margin:0 auto 12px">${ic('settings')}</div><h1>Konfigurasi belum lengkap</h1><p class="muted center mt-8">Isi alamat Web App Google Apps Script (berakhiran <code>/exec</code>) di berkas <b>js/config.js</b>, lalu unggah ulang.</p><div class="formula mt-16">window.APP_CONFIG = {<br>&nbsp;&nbsp;GAS_URL: 'https://script.google.com/macros/s/ID_DEPLOYMENT/exec'<br>};</div><p class="muted small center mt-16">Panduan lengkap ada di PANDUAN-INSTALASI.md</p></div></div>`;
  },

  /* ---------------- Login: username + PIN dan/atau Google ---------------- */
  async login() {
    API.warm('pub');
    Kunci.lepas();
    document.body.classList.remove('in-app');
    let pub = null; try { pub = JSON.parse(localStorage.getItem('rp:pub') || 'null'); } catch (e) { }
    const root = document.createElement('div');
    document.body.innerHTML = ''; document.body.appendChild(root);
    document.body.insertAdjacentHTML('beforeend', '<div id="topline" class="topline"></div><div id="toasts" class="toasts"></div>');
    let sibuk = false, pad = null, gisSiap = false;
    const selesaiMasuk = (r, metode) => {
      API.setToken(r.data.token); Cache.hapusSemua(); Store.set(r.data);
      this.shell(); location.hash = '#/' + this.beranda(); this.route();
      toast(r.message, 'success');
      if (r.data.me.wajibGanti) setTimeout(() => this.gantiPin(true), 300);
      this.prefetch(); API.warm('app'); Antrean.sinkron({ diam: true }); Kunci.aktif();
      if (metode === 'pin') localStorage.setItem('rp:lastUser', r.data.me.username);
    };
    const kirim = async (action, data, metode) => {
      if (sibuk) return;
      if (!Net.up) { pad && pad.reset(true); return toast('Masuk membutuhkan koneksi internet.', 'error', 'Offline'); }
      sibuk = true; Topline.start();
      const lambat = setTimeout(() => Loader.show(metode === 'google' ? 'Memeriksa akun Google…' : 'Memeriksa PIN…'), 600);
      try {
        const r = await API.raw(action, data);
        clearTimeout(lambat); Loader.hide();
        if (!r.success) { pad && pad.reset(true); return toast(r.message, 'error', r.code === 'LOCKED' ? 'Akun terkunci' : 'Belum bisa masuk'); }
        selesaiMasuk(r, metode);
      } catch (e) { clearTimeout(lambat); Loader.hide(); pad && pad.reset(true); toast(e.message, 'error', e.code === 'SERVER' ? 'Server bermasalah' : 'Gagal terhubung'); }
      finally { sibuk = false; Topline.done(); }
    };
    const pasangGoogle = (clientId) => {
      const box = $('#g-btn', root); if (!box) return;
      const render = () => {
        try {
          if (!gisSiap) { google.accounts.id.initialize({ client_id: clientId, callback: (resp) => kirim('auth.google', { credential: resp.credential }, 'google'), ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true }); gisSiap = true; }
          box.innerHTML = ''; google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: Math.min(320, box.clientWidth || 300), locale: 'id' });
        } catch (e) { box.innerHTML = `<div class="small bad center">Tombol Google gagal dimuat: ${esc(e.message)}</div>`; }
      };
      if (window.google && google.accounts && google.accounts.id) return render();
      Lib.muat('https://accounts.google.com/gsi/client').then(render).catch(() => { box.innerHTML = '<div class="small bad center">Tidak dapat memuat tombol Google. Periksa koneksi.</div>'; });
    };
    const gambar = (p) => {
      const app = (p && p.app) || Store.app || { nama: 'Minuman Rempah Pelaut', subjudul: 'Pencatatan penjualan, biaya & laba-rugi', tagline: '', lokasiSingkat: 'Bugis, Tj. Redeb, Berau, Kaltim' };
      if (p && p.app) terapkanTema(p.app);
      const L = (p && p.login) || { pin: true, google: false };
      const demo = p && p.demo ? (p.akunDemo || []) : [];
      const unamePrev = ($('#lg-user', root) || {}).value || localStorage.getItem('rp:lastUser') || '';
      root.innerHTML = `<div class="login">
        <div class="login-top">
          <div class="small muted row gap-4">${ic('pin', 'sm')}${esc(app.lokasiSingkat || '')}</div>
          <div class="row gap-8"><span class="badge ${Net.up ? 'success' : 'danger'}" id="net-badge">${Net.up ? 'Online' : 'Offline'}</span></div>
        </div>
        <div class="card login-card">
          <div class="login-logo"><img src="${esc(app.logo || 'assets/logo-256.png')}" alt="Logo" onerror="this.onerror=null;this.src='assets/logo-256.png'"></div>
          <h1>${esc(app.nama)}</h1>
          ${app.tagline ? `<div class="tag-merek">${esc(app.tagline)}</div>` : ''}
          ${app.subtagline ? `<div class="sub-merek">${esc(app.subtagline)}</div>` : ''}
          ${L.google ? `<div class="mt-20 g-wrap"><div id="g-btn" class="g-btn"><div class="skel h-36" style="border-radius:99px"></div></div></div>` : ''}
          ${L.google && L.pin ? '<div class="atau"><span>atau masuk dengan username</span></div>' : ''}
          ${L.pin ? `<form class="mt-16" id="lg-form" autocomplete="on" onsubmit="return false">
            <div class="field"><label for="lg-user">Username</label><div class="input-ic">${ic('user', 'sm')}<input class="input" id="lg-user" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="mis. budi" value="${esc(unamePrev)}"></div></div>
            <div class="center mt-12 small muted" id="pin-lbl">PIN (4–8 digit)</div>
            <div class="pin-dots"></div>
            ${pinPadHTML(true)}
          </form>` : ''}
          ${demo.length ? `<div class="demo-hint col" style="align-items:stretch"><span class="small"><b>Data demo</b> — ketuk akun untuk masuk:</span><div class="chips mt-4">${demo.map((a, i) => `<button class="chip" type="button" data-demo="${i}">@${esc(a.username)} <span class="n">${esc(a.labelPeran)} · ${esc(a.pin)}</span></button>`).join('')}</div></div>` : ''}
          <p class="xs muted center mt-16">Lupa username atau PIN? Hubungi Superadmin.</p>
        </div>
        <div class="login-foot"><span>${esc(app.nama)} · versi ${esc(VERSI_APP)}</span><span>${esc(app.subjudul || '')}</span></div>
      </div>`;
      if (L.pin) {
        const u = $('#lg-user', root);
        const masukPin = (pin) => { const un = u.value.trim().toLowerCase().replace(/^@/, ''); if (!un) { pad.reset(true); u.classList.add('err'); u.focus(); return toast('Isi username terlebih dahulu.', 'warning'); } kirim('auth.login', { username: un, pin }, 'pin'); };
        pad = pasangPinPad(root, masukPin, 0);
        $('[data-k="OK"]', root).textContent = 'Masuk';
        u.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); u.blur(); } });
        u.addEventListener('input', () => u.classList.remove('err'));
        if (!u.value && innerWidth > 768) setTimeout(() => u.focus(), 80);
      }
      $$('[data-demo]', root).forEach((b) => b.onclick = () => { const a = demo[+b.dataset.demo]; const u = $('#lg-user', root); if (u) u.value = a.username; let i = 0; pad && pad.reset(); const t = setInterval(() => { const k = $(`.pin-pad [data-k="${a.pin[i]}"]`, root); k && k.click(); if (++i >= a.pin.length) { clearInterval(t); setTimeout(() => $('[data-k="OK"]', root).click(), 90); } }, 60); });
      if (L.google && L.clientId) pasangGoogle(L.clientId);
    };
    gambar(pub);
    try {
      const r = await API.raw('publik.boot', {});
      if (r.success) { localStorage.setItem('rp:pub', JSON.stringify(r.data)); if (JSON.stringify(r.data) !== JSON.stringify(pub)) { pub = r.data; gambarUlang(); } }
    } catch (e) { if (!pub) toast(e.message, 'error', 'Tidak dapat menghubungi server'); }
    function gambarUlang() { gambar(pub); }
  },
  beranda() { return Store.punya('dashboard') ? 'dashboard' : Store.punya('beranda') ? 'beranda' : Store.punya('penjualan') ? 'penjualan' : (Store.perm[0] || 'penjualan'); },
  sesiHabis() {
    if (!API.token) return;
    API.setToken(''); Cache.hapusSemua(); toast('Sesi berakhir. Silakan masuk kembali.', 'warning'); this.login();
  },
  async keluar() {
    const q = Antrean.list().length;
    if (q && !(await konfirmasi({ title: 'Masih ada data belum terkirim', text: q + ' data berstatus Pending/Gagal. Jika keluar, data tetap tersimpan di perangkat ini dan dikirim saat masuk berikutnya.', ok: 'Tetap keluar' }))) return;
    API.call('auth.logout', {}).catch(() => { });
    try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) { }
    API.setToken(''); Cache.hapusSemua(); Store.me = null; location.hash = ''; this.login();
  },

  /* ---------------- Kerangka aplikasi ---------------- */
  shell() {
    const me = Store.me, app = Store.app || {};
    document.body.classList.add('in-app');
    const nav = NAV.map((g) => { const it = g.items.filter((i) => bolehNav(i.k)); return it.length ? `<div class="grp">${g.grp}</div>` + it.map((i) => `<a href="#/${i.k}" data-nav="${i.k}">${ic(i.i)}<span>${i.l}</span>${i.k === 'closing' || i.k === 'acara' || i.k === 'dana' ? `<span class="cnt hidden" data-cnt="${i.k}"></span>` : ''}</a>`).join('') : ''; }).join('');
    const prio = Store.staff() ? ['penjualan', 'biaya', 'closing'] : Store.sup() ? ['dashboard', 'penjualan', 'belanja', 'acara'] : ['beranda', 'penjualan', 'belanja', 'acara'];
    const bawah = prio.filter((k) => bolehNav(k)).slice(0, 4);
    document.body.innerHTML = `<div id="topline" class="topline"></div><div id="toasts" class="toasts"></div>
    <div class="app">
      <aside class="sidebar" id="sidebar">
        <div class="brand"><img class="logo" src="${esc(app.logo || 'assets/logo-256.png')}" alt="" onerror="this.onerror=null;this.src='assets/logo-256.png'"><div class="grow"><div class="nm">${esc(app.singkat || app.nama)}</div><div class="sb truncate">${esc(app.lapak || app.lokasiSingkat || '')}</div></div></div>
        <nav class="nav" id="nav">${nav}</nav>
        <div class="foot">
          <button class="net-chip" id="net-chip" type="button" title="Status sinkron"><span class="row gap-8"><i class="dot"></i><span id="net-lbl">Online</span></span><span class="muted" id="net-q"></span></button>
        </div>
      </aside>
      <div class="main">
        <div id="banner"></div>
        <header class="topbar">
          <button class="btn ghost icon-only burger" id="burger" aria-label="Menu">${ic('menu')}</button>
          <div class="search pos-rel" id="gsearch">${ic('search')}<input class="input" placeholder="Cari halaman, menu, nota, pesanan…" aria-label="Pencarian (Ctrl K)"><span class="kbd">${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</span></div>
          <div class="grow"></div>
          ${Store.demo ? `<a class="badge warning hide-m" href="${Store.sup() ? '#/pengaturan?tab=data' : '#'}" title="Data demo aktif">Data demo</a>` : ''}
          ${Store.punya('belanja') ? `<a class="btn hide-m" href="#/belanja">${ic('bag', 'sm')}Catat belanja</a>` : ''}
          ${Store.punya('penjualan') ? `<a class="btn primary hide-m" href="#/penjualan">${ic('plus', 'sm')}Catat penjualan <span class="kbd">F2</span></a>` : ''}
          <div class="pos-rel"><button class="btn ghost icon-only bell" id="bell" aria-label="Notifikasi">${ic('bell')}<span class="cnt hidden" id="bell-cnt"></span></button></div>
          <div class="pos-rel"><button class="who" id="who" type="button"><span class="avatar">${esc(me.inisial)}</span><div><div class="nm">${esc(me.nama)}</div><div class="rl">${esc(me.labelPeran)}${me.jabatan ? ' · ' + esc(me.jabatan) : ''}</div></div>${ic('chev-d', 'sm hide-m')}</button></div>
        </header>
        <main class="content" id="view"></main>
        <footer class="foot-bar"><span>${esc(app.nama)} · ${esc(app.lokasi || '')}</span><span>Server: <b id="foot-net" class="ok">online</b> · versi ${esc(VERSI_APP)}</span></footer>
      </div>
    </div>
    <nav class="bottom-nav" id="bnav">${bawah.map((k) => { const n = navItem(k); return `<a href="#/${k}" data-nav="${k}">${ic(n.i)}<span>${LABEL_BAWAH[k] || n.l.split(' ')[0]}</span></a>`; }).join('')}<a href="#" id="bnav-more">${ic('grid')}<span>Menu</span><span class="cnt hidden" id="bnav-cnt"></span></a></nav>
    ${Store.punya('penjualan') && !Store.staff() ? `<button class="fab" id="fab" aria-label="Catat penjualan">${ic('plus', 'lg')}</button>` : ''}`;
    $('#burger').onclick = () => this.drawer(true);
    $('#bnav-more').onclick = (e) => { e.preventDefault(); this.menuSheet(); };
    $('#fab') && ($('#fab').onclick = () => { location.hash = '#/penjualan'; });
    $('#net-chip').onclick = () => bukaStatusSinkron();
    $('#who').onclick = (e) => { e.stopPropagation(); this.userMenu(); };
    $('#bell').onclick = (e) => { e.stopPropagation(); this.notifMenu(); };
    document.addEventListener('click', () => { $$('.dropdown, .search-res').forEach((d) => d.remove()); });
    this.pasangCari();
    this.updateNet(); this.updateBanner(); this.updateNotif();
  },
  drawer(buka) {
    const sb = $('#sidebar'); if (!sb) return;
    sb.classList.toggle('open', buka);
    $('.scrim') && $('.scrim').remove();
    if (buka) { const s = document.createElement('div'); s.className = 'scrim'; s.onclick = () => this.drawer(false); document.body.appendChild(s); }
  },
  aksiAkun() {
    return [
      { a: 'pin', i: 'key', l: 'Ganti PIN saya' },
      { a: 'sinkron', i: 'cloud', l: 'Status sinkron' },
      { a: 'tes', i: 'wifi', l: 'Tes koneksi server' },
      { a: 'sim', i: Net.sim ? 'wifi' : 'wifi-off', l: Net.sim ? 'Matikan uji mode offline' : 'Uji mode offline' },
      { a: 'refresh', i: 'refresh', l: 'Muat ulang data' },
      { a: 'out', i: 'logout', l: 'Keluar', bad: true }
    ];
  },
  jalankanAksi(a) {
    if (a === 'pin') this.gantiPin(); if (a === 'sinkron') bukaStatusSinkron(); if (a === 'tes') tesKoneksi();
    if (a === 'sim') { Net.set(!Net.sim); toast(Net.sim ? 'Uji mode offline aktif: data disimpan di perangkat sebagai Pending.' : 'Uji mode offline dimatikan.', 'info'); }
    if (a === 'out') this.keluar();
    if (a === 'refresh') { Cache.basi(); this.segarkanBoot().then(() => this.route()); toast('Data dimuat ulang dari server.', 'success'); }
  },
  menuSheet() {
    const items = []; NAV.forEach((g) => g.items.forEach((i) => { if (bolehNav(i.k)) items.push(i); }));
    const m = Modal.open({ title: 'Semua menu', sub: esc(Store.me.nama) + ' · ' + esc(Store.me.labelPeran), body: `<div class="sheet-menu"><div class="grid-menu">${items.map((i) => `<a href="#/${i.k}" class="${this.cur === i.k ? 'on' : ''}">${ic(i.i, 'lg')}${i.l}</a>`).join('')}</div><div class="mt-16">${this.aksiAkun().map((x) => `<button class="btn ghost block" style="justify-content:flex-start${x.bad ? ';color:var(--c-danger)' : ''}" data-a="${x.a}">${ic(x.i, 'sm')}${x.l}</button>`).join('')}</div></div>` });
    $$('a', m.el).forEach((a) => a.addEventListener('click', () => m.close()));
    $$('[data-a]', m.el).forEach((b) => b.onclick = () => { m.close(); this.jalankanAksi(b.dataset.a); });
  },
  userMenu() {
    $$('.dropdown').forEach((d) => d.remove());
    const d = document.createElement('div'); d.className = 'dropdown'; d.style.width = '280px';
    d.innerHTML = `<div class="li" style="padding:6px 8px"><span class="avatar">${esc(Store.me.inisial)}</span><div><div class="t">${esc(Store.me.nama)}</div><div class="s">@${esc(Store.me.username)} · ${esc(Store.me.labelPeran)}${Store.me.metode === 'google' ? ' · masuk dengan Google' : ''}</div></div></div><hr class="divider" style="margin:6px 0">${this.aksiAkun().map((x) => `<button class="btn ghost block" style="justify-content:flex-start${x.bad ? ';color:var(--c-danger)' : ''}" data-a="${x.a}">${ic(x.i, 'sm')}${x.l}</button>`).join('')}`;
    $('#who').parentElement.appendChild(d);
    d.onclick = (e) => { e.stopPropagation(); const a = e.target.closest('[data-a]'); if (!a) return; d.remove(); this.jalankanAksi(a.dataset.a); };
  },
  notifMenu() {
    $$('.dropdown').forEach((d) => d.remove());
    const q = Antrean.jumlah();
    const list = [].concat(q.pending ? [{ level: 'warning', judul: q.pending + ' data Pending', isi: 'Belum terkirim ke Google Sheets. Ketuk untuk melihat.', aksi: 'sync' }] : [], q.gagal ? [{ level: 'danger', judul: q.gagal + ' data Gagal disinkron', isi: 'Ditolak server. Ketuk untuk melihat sebabnya.', aksi: 'sync' }] : [], Store.notif || []);
    const d = document.createElement('div'); d.className = 'dropdown';
    d.innerHTML = `<div class="row between" style="padding:6px 8px 8px"><h3>Notifikasi</h3><span class="badge plain">${list.length}</span></div>` + (list.length ? list.map((n, i) => `<a class="li" href="${esc(n.link || '#')}" data-i="${i}" style="padding:8px"><div class="icon-box s ${n.level === 'danger' ? 'danger' : n.level === 'warning' ? 'warning' : 'info'}">${ic(n.jenis === 'closing' ? 'lock' : n.jenis === 'acara' ? 'gift' : n.aksi ? 'cloud' : 'alert', 'sm')}</div><div class="grow"><div class="t">${esc(n.judul)}</div><div class="s">${esc(n.isi)}</div></div></a>`).join('') : kosongHTML('Tidak ada notifikasi.', 'check-c'));
    $('#bell').parentElement.appendChild(d);
    d.onclick = (e) => { e.stopPropagation(); const a = e.target.closest('[data-i]'); if (!a) return; const n = list[+a.dataset.i]; if (n.aksi === 'sync') { e.preventDefault(); bukaStatusSinkron(); } d.remove(); };
  },
  updateNet() {
    const up = Net.up, st = API.status, gagalServer = st.t && st.ok === false && up;
    const q = Antrean.jumlah();
    const chip = $('#net-chip');
    if (chip) {
      chip.classList.toggle('off', !up || (gagalServer && st.sebab !== 'lambat'));
      chip.classList.toggle('warn', up && !gagalServer && q.pending + q.gagal > 0);
      $('#net-lbl').textContent = !up ? (Net.sim ? 'Uji offline' : 'Offline') : gagalServer ? 'Server tidak menjawab' : q.gagal ? q.gagal + ' gagal sinkron' : q.pending ? q.pending + ' pending' : 'Tersinkron';
      $('#net-q').textContent = (Store.app || {}).zona || 'WITA';
    }
    const f = $('#foot-net'); if (f) { f.textContent = !up ? 'offline' : gagalServer ? 'tidak menjawab' : 'online'; f.className = up && !gagalServer ? 'ok' : 'bad'; }
    const nb = $('#net-badge'); if (nb) { nb.className = 'badge ' + (up ? 'success' : 'danger'); nb.textContent = up ? 'Online' : 'Offline'; }
    this.updateBanner();
  },
  updateBanner() {
    const b = $('#banner'); if (!b) return;
    const q = Antrean.jumlah(), sv = API.versiServer;
    let h = '';
    if (sv && !serverCocok(sv)) h += `<div class="banner">${ic('alert', 'sm')}<div class="grow"><b>Tampilan v${esc(VERSI_APP)} membutuhkan server v${VERSI_API_MIN} (server: v${esc(sv)}).</b> ${Store.sup() ? 'Ganti Kode.gs & Setup.gs, jalankan perbaruiSkema(), lalu Deploy → Manage deployments → Edit → New version.' : 'Beberapa fitur mungkin belum berjalan — beri tahu Superadmin.'}</div></div>`;
    if (q.pending || q.gagal) h += `<div class="banner">${ic(q.gagal ? 'alert' : 'cloud', 'sm')}<div class="grow"><b>${q.pending ? q.pending + ' data Pending' : ''}${q.pending && q.gagal ? ', ' : ''}${q.gagal ? q.gagal + ' data Gagal' : ''}</b> — ${q.gagal ? 'ditolak server, perlu ditinjau.' : 'tersimpan di perangkat, belum terkirim ke Google Sheets.'}</div><button class="btn xs" id="lihat-sync">Lihat</button>${Net.up && q.pending ? `<button class="btn xs dark" id="sync-now">${Antrean.busy ? '<span class="spin"></span>' : ic('refresh', 'sm')}Kirim sekarang</button>` : ''}</div>`;
    else if (!Net.up) h += `<div class="banner">${ic('wifi-off', 'sm')}<div class="grow"><b>Perangkat offline.</b> Penjualan & biaya tetap bisa dicatat sebagai Pending, lalu dikirim otomatis saat sinyal kembali.</div></div>`;
    b.innerHTML = h;
    const s = $('#sync-now'); if (s) s.onclick = () => Antrean.sinkron();
    const l = $('#lihat-sync'); if (l) l.onclick = () => bukaStatusSinkron();
    this.updateNotif();
    const lbl = $('#net-lbl'); if (lbl && Net.up && !(API.status.ok === false)) lbl.textContent = q.gagal ? q.gagal + ' gagal sinkron' : q.pending ? q.pending + ' pending' : 'Tersinkron';
  },
  updateNotif() {
    const q = Antrean.jumlah();
    const n = (Store.notif || []).length + (q.pending ? 1 : 0) + (q.gagal ? 1 : 0);
    const c = $('#bell-cnt'); if (c) { c.textContent = n; c.classList.toggle('hidden', !n); }
    const bc = $('#bnav-cnt'); if (bc) { bc.textContent = n; bc.classList.toggle('hidden', !n); }
    const hit = { closing: (Store.notif || []).filter((x) => x.jenis === 'closing').length, acara: (Store.notif || []).filter((x) => x.jenis === 'acara').length, dana: (Store.notif || []).filter((x) => x.jenis === 'dana' && /persetujuan/i.test(x.judul)).length };
    Object.keys(hit).forEach((k) => { const e = $(`[data-cnt="${k}"]`); if (e) { e.textContent = hit[k]; e.classList.toggle('hidden', !hit[k]); } });
  },

  /* ---------------- Pencarian global ---------------- */
  pasangCari() {
    const box = $('#gsearch'), inp = $('input', box);
    const tutup = () => { const r = $('.search-res', box); r && r.remove(); };
    inp.addEventListener('click', (e) => e.stopPropagation());
    inp.addEventListener('input', debounce(() => {
      tutup(); const q = inp.value.trim().toLowerCase(); if (q.length < 2) return;
      const hasil = [];
      NAV.forEach((g) => g.items.forEach((i) => { if (bolehNav(i.k) && i.l.toLowerCase().includes(q)) hasil.push({ g: 'Halaman', t: i.l, s: 'Buka halaman', ic: i.i, href: '#/' + i.k }); }));
      (Store.menu || []).forEach((m) => { if (m.nama.toLowerCase().includes(q)) hasil.push({ g: 'Menu', t: m.nama, s: rp(m.harga) + ' · ' + m.kategori, img: m.foto, href: Store.punya('penjualan') ? '#/penjualan' : '#/menu' }); });
      const aset = Cache.get(Cache.key('aset.list', {})); if (aset) aset.d.rows.forEach((a) => { if ((a.nama + ' ' + a.id).toLowerCase().includes(q)) hasil.push({ g: 'Aset', t: a.nama, s: a.id + ' · ' + a.kondisi, img: a.foto, href: '#/aset?q=' + encodeURIComponent(a.nama) }); });
      const blj = Cache.get(Cache.key('belanja.list', Param.bulan30())); if (blj) blj.d.rows.forEach((n) => { if ((n.id + ' ' + n.sumber + ' ' + n.items.map((i) => i.nama).join(' ')).toLowerCase().includes(q)) hasil.push({ g: 'Nota belanja', t: n.id, s: tgl(n.tanggal, 'd MMM') + ' · ' + n.sumber + ' · ' + rp(n.total), ic: 'bag', href: '#/belanja?nota=' + n.id }); });
      const acr = Cache.get(Cache.key('acara.list', {})); if (acr) acr.d.rows.forEach((a) => { if ((a.noInvoice + ' ' + a.customer + ' ' + a.namaAcara + ' ' + a.lokasi).toLowerCase().includes(q)) hasil.push({ g: 'Pesanan acara', t: a.customer + ' · ' + a.namaAcara, s: a.noInvoice + ' · ' + tgl(a.tanggalAcara, 'd MMM yyyy'), ic: 'gift', href: '#/acara?id=' + a.id }); });
      if (!hasil.length) hasil.push({ g: 'Hasil', t: 'Tidak ditemukan', s: 'Coba kata kunci lain', ic: 'search', href: '#' });
      const d = document.createElement('div'); d.className = 'search-res';
      let g0 = ''; d.innerHTML = hasil.slice(0, 14).map((h) => { const head = h.g !== g0 ? `<div class="grp">${esc(h.g)}</div>` : ''; g0 = h.g; return head + `<a href="${esc(h.href)}">${h.img ? `<img class="thumb s" src="${esc(h.img)}" alt="">` : `<span class="icon-box s">${ic(h.ic || 'search', 'sm')}</span>`}<div class="grow"><div class="strong">${esc(h.t)}</div><div class="xs muted">${esc(h.s)}</div></div></a>`; }).join('');
      d.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('a')) { tutup(); inp.value = ''; } });
      box.appendChild(d);
    }, 180));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = $('.search-res a', box); if (a) { location.hash = a.getAttribute('href'); tutup(); inp.value = ''; } } if (e.key === 'Escape') { tutup(); inp.blur(); } });
  },

  /* ---------------- Router ---------------- */
  route() {
    if (!API.token || !Store.me) return;
    const h = location.hash.replace(/^#\/?/, '');
    let [name, qs] = h.split('?'); name = name || this.beranda();
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    if (name === 'pos') name = 'penjualan';
    if (!Pages[name]) name = this.beranda();
    if (!bolehNav(name)) { toast('Peran Anda tidak memiliki akses ke halaman ini.', 'warning'); name = this.beranda(); history.replaceState(null, '', '#/' + name); }
    this.drawer(false); Modal.stack.slice().forEach((m) => { if (!m.kunci) m.close(); });
    if (this.cleanup) { try { this.cleanup(); } catch (e) { } this.cleanup = null; }
    const pindah = this.cur !== name;
    this.cur = name;
    $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === name));
    const fab = $('#fab'); if (fab) fab.style.display = name === 'penjualan' ? 'none' : '';
    const lama = $('#view'); if (!lama) return;
    const view = lama.cloneNode(false);           // elemen baru = listener halaman lama tidak menumpuk
    view.className = 'content' + (pindah ? ' view' : ''); view.innerHTML = '';
    lama.replaceWith(view);
    Gerak.pasang(view, pindah);
    const it = navItem(name); document.title = (it ? it.l + ' — ' : '') + ((Store.app || {}).nama || '');
    try { this.cleanup = Pages[name].render(view, q) || null; } catch (e) { console.error(e); view.innerHTML = `<div class="card">${kosongHTML('Terjadi kesalahan saat menampilkan halaman: ' + e.message, 'alert')}</div>`; }
    if (pindah) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  },
  segarkan() { if ($('.app')) this.route(); },

  /* ---------------- Ganti PIN (panjang mengikuti aturan Superadmin) ---------------- */
  gantiPin(wajib) {
    if ($('[data-gantipin]')) return;
    const nLama = (Store.me && Store.me.panjangPin) || 6, nBaru = (Store.aturanPin && Store.aturanPin.panjang) || 6;
    let tahap = 0, lama = '', baru = '';
    const judul = ['Masukkan PIN lama (' + nLama + ' digit)', 'Buat PIN baru (' + nBaru + ' digit)', 'Ulangi PIN baru'];
    const m = Modal.open({ title: wajib ? 'Ganti PIN dulu' : 'Ganti PIN saya', sub: wajib ? (nLama !== nBaru ? 'Superadmin menetapkan PIN ' + nBaru + ' digit. Ganti PIN sebelum mencatat data.' : 'Demi keamanan, ganti PIN sebelum mencatat data.') : 'PIN dipakai untuk masuk dan mengonfirmasi tindakan penting.', size: 'sm', tutupLuar: !wajib, body: `<div data-gantipin class="center strong" id="gp-l">${judul[0]}</div>${(Store.aturanPin || {}).tolakLemah !== false ? '<div class="center xs muted mt-4">PIN mudah ditebak (123456, 111111, 121212…) akan ditolak.</div>' : ''}<div class="pin-dots"></div><div id="gp-pad">${pinPadHTML()}</div>` });
    let pad;
    const pasang = (n) => { $('#gp-pad', m.el).innerHTML = pinPadHTML(); pad = pasangPinPad(m.el, selesai, n); };
    const selesai = async (pin) => {
      if (tahap === 0) { lama = pin; tahap = 1; $('#gp-l', m.el).textContent = judul[1]; return pasang(nBaru); }
      if (tahap === 1) { baru = pin; tahap = 2; $('#gp-l', m.el).textContent = judul[2]; return pad.reset(); }
      if (pin !== baru) { toast('Konfirmasi PIN tidak sama.', 'error'); tahap = 1; $('#gp-l', m.el).textContent = judul[1]; return pad.reset(true); }
      const r = await tulis('auth.gantiPin', { pinLama: lama, pinBaru: baru }, { teks: 'Mengganti PIN…' });
      if (r.success) { Store.me.wajibGanti = false; Store.me.panjangPin = baru.length; Store.set({ me: Store.me }); m.close(); return; }
      tahap = 0; $('#gp-l', m.el).textContent = judul[0]; pasang(nLama);
    };
    pasang(nLama);
  }
};

/* ---------------- Kunci layar otomatis (Pengaturan → Login & keamanan) ---------------- */
const Kunci = {
  t: Date.now(), m: null, timer: null,
  pasang() {
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((ev) => addEventListener(ev, () => { if (!this.m) this.t = Date.now(); }, { passive: true }));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.cek(); });
    this.timer = setInterval(() => this.cek(), 20000);
  },
  aktif() { this.t = Date.now(); },
  lepas() { if (this.m) { const m = this.m; this.m = null; m.close(); } },
  cek() {
    const n = num((Store.aturanPin || {}).kunciOtomatisMenit);
    if (!n || !API.token || !Store.me || this.m || !$('.app')) return;
    if (Date.now() - this.t >= n * 60000) this.kunci();
  },
  kunci() {
    const panjang = (Store.me && Store.me.panjangPin) || 6;
    const m = Modal.open({ title: 'Layar terkunci', sub: 'Tidak ada aktivitas selama ' + (Store.aturanPin || {}).kunciOtomatisMenit + ' menit. Masukkan PIN ' + esc(Store.me.nama) + ' untuk melanjutkan.', size: 'sm', tutupLuar: false, body: `<div class="row" style="justify-content:center"><span class="avatar">${esc(Store.me.inisial)}</span></div><div class="pin-dots"></div>${pinPadHTML()}<button class="btn ghost block mt-12" data-ganti>Bukan ${esc(Store.me.nama.split(' ')[0])}? Keluar</button>` });
    m.kunci = true; this.m = m;
    const x = $('[data-x]', m.el); if (x) x.remove();
    const pad = pasangPinPad(m.el, async (pin) => {
      try {
        const r = await API.raw('auth.verifikasiPin', { pin });
        if (r.success) { this.m = null; this.t = Date.now(); m.close(); return; }
        pad.reset(true); toast(r.message, 'error');
      } catch (e) { pad.reset(true); toast(e.message, 'error'); }
    }, panjang);
    $('[data-ganti]', m.el).onclick = () => { this.m = null; m.close(); API.setToken(''); Cache.hapusSemua(); Store.me = null; location.hash = ''; App.login(); };
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
