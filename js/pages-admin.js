/* =====================================================================
   Administrasi: Master menu & kategori (Admin & Superadmin), Pengguna & PIN, Pengaturan (Superadmin)
   ===================================================================== */
'use strict';

/* ============================== MASTER MENU & KATEGORI ============================== */
Pages.menu = {
  render(el) {
    let kat = 'Semua', cari = '', stat = 'semua', data = null, lini = 'semua';
    const P = Pilih(el, { onChange: () => bar() });
    const kategori = () => (data && data.kategori && data.kategori.length ? data.kategori : (Store.opsi || {}).kategoriMenu || []);
    const bar = () => { const b = $('#bulk', el); if (b) b.innerHTML = bulkBarHTML(P.ids().length, `<button class="btn sm" data-bulk="aktif">Aktifkan</button><button class="btn sm" data-bulk="nonaktif">Nonaktifkan</button><button class="btn sm danger" data-bulk="hapus">${ic('trash', 'sm')}Hapus</button>`); };
    el.innerHTML = `${kepala({ judul: 'Master menu', desc: 'Nama, lini (Seduh Hangat / Varian Ice), kategori, harga, foto, dan urutan menu di form Catat penjualan. Penjualan menu otomatis masuk buku kas lininya. Menu yang sudah pernah terjual tidak bisa dihapus, hanya dinonaktifkan.', acts: `<button class="btn" data-act="kategori">${ic('layers', 'sm')}Kategori</button><button class="btn primary" data-act="baru">${ic('plus', 'sm')}Menu baru</button>` })}
      <div class="card"><div class="row wrap gap-8 mb-8"><div id="lini"></div></div><div class="row wrap between gap-8 mb-12"><div class="chips scroll" id="kat"></div><div class="row gap-8"><div id="stat"></div><div class="search" style="min-width:200px">${ic('search')}<input class="input" id="cari" placeholder="Cari menu…"></div></div></div><div id="bulk"></div><div id="tbl"><div class="skel h-200"></div></div></div>`;
    $('#stat', el).innerHTML = segHTML([{ v: 'semua', l: 'Semua' }, { v: 'aktif', l: 'Aktif' }, { v: 'nonaktif', l: 'Nonaktif' }], stat, 'mini');
    $('#lini', el).innerHTML = segHTML([{ v: 'semua', l: 'Semua lini' }, { v: LINI_SEDUH, l: 'Seduh Hangat' }, { v: LINI_ICE, l: 'Varian Ice' }], lini);
    pasangSeg($('#lini .seg', el), (v) => { lini = v; tabel(); });
    pasangSeg($('#stat .seg', el), (v) => { stat = v; tabel(); });
    $('#cari', el).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); tabel(); }, 180));
    const tabel = () => {
      if (!data) return;
      const kats = ['Semua'].concat(kategori());
      if (!kats.includes(kat)) kat = 'Semua';
      $('#kat', el).innerHTML = kats.map((k) => `<button class="chip ${k === kat ? 'on' : ''}" data-kat="${esc(k)}">${esc(k)} <span class="n">${k === 'Semua' ? data.rows.length : data.rows.filter((m) => m.kategori === k).length}</span></button>`).join('');
      const rows = data.rows.filter((m) => (lini === 'semua' || liniDari(m.lini) === lini) && (kat === 'Semua' || m.kategori === kat) && (stat === 'semua' || (stat === 'aktif') === !!m.aktif) && (!cari || (m.nama + ' ' + m.id).toLowerCase().includes(cari))).sort((a, b) => ((liniDari(a.lini) === LINI_ICE) - (liniDari(b.lini) === LINI_ICE)) || (a.urutan - b.urutan) || a.nama.localeCompare(b.nama));
      $('#tbl', el).innerHTML = rows.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr>${P.th()}<th>Menu</th><th>Lini</th><th>Kategori</th><th class="r">Harga</th><th class="r">Urutan</th><th class="c">Aktif</th><th></th></tr></thead><tbody>${rows.map((m) => `<tr class="${m.aktif ? '' : 'redup'}">${P.td(m.id)}<td data-l="Menu" class="main-cell"><div class="row gap-8"><img class="thumb" src="${esc(fotoUrl(m.foto || (liniDari(m.lini) === LINI_ICE ? 'assets/img/menu/ice.svg' : '')))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/img/menu/default.svg'"><div><b>${esc(m.nama)}</b><div class="id">${esc(m.id)}${m.deskripsi ? ' · ' + esc(m.deskripsi).slice(0, 60) : ''}</div></div></div></td><td data-l="Lini">${badgeLini(m.lini, true)}</td><td data-l="Kategori">${esc(m.kategori)}</td><td data-l="Harga" class="r"><b class="tnum">${m.dinamis ? rp(m.hargaMin) + ' – ' + rp(m.hargaMaks) : rp(m.harga)}</b>${m.dinamis ? '<div class="xs muted">harga bisa diubah saat mencatat</div>' : ''}</td><td data-l="Urutan" class="r tnum">${m.urutan}</td><td data-l="Aktif" class="c"><label class="switch" title="${m.aktif ? 'Nonaktifkan' : 'Aktifkan'}"><input type="checkbox" data-aktif="${esc(m.id)}" ${m.aktif ? 'checked' : ''} aria-label="Aktif"><span></span></label></td><td data-l="" class="r"><button class="btn ghost icon-only sm" data-edit="${esc(m.id)}" aria-label="Ubah ${esc(m.nama)}">${ic('edit', 'sm')}</button></td></tr>`).join('')}</tbody></table></div>` : kosongHTML('Menu tidak ditemukan.', 'cup');
      P.segar(); bar();
    };
    const edit = (m) => {
      const baru = !m; m = m || { lini: lini === LINI_ICE ? LINI_ICE : LINI_SEDUH, nama: '', kategori: kat !== 'Semua' ? kat : (lini === LINI_ICE && kategori().includes('Botolan') ? 'Botolan' : kategori()[0] || ''), harga: 0, aktif: true, dinamis: false, hargaMin: 0, hargaMaks: 0, urutan: 99, deskripsi: '', foto: '' };
      const md = Modal.open({ title: baru ? 'Menu baru' : 'Ubah menu ' + esc(m.id), size: 'lg', body: `<div class="row top wrap gap-20"><div class="photo-up" id="foto" role="button" aria-label="Ganti foto" style="width:140px;height:140px"><img src="${esc(fotoUrl(m.foto))}" alt="" onerror="this.src='assets/img/menu/default.svg'"><span class="ov">${baru ? 'Foto setelah disimpan' : 'Ganti foto'}</span></div>
        <div class="grow form-grid"><div class="field span-2"><label>Nama menu <span class="hint">wajib</span></label><input class="input" id="m-n" value="${esc(m.nama)}"></div>
        <div class="field span-2"><label>Lini (buku kas)</label><div class="pill-pilih" role="radiogroup">${[LINI_SEDUH, LINI_ICE].map((l) => `<label><input type="radio" name="m-l" value="${l}" ${l === liniDari(m.lini) ? 'checked' : ''}><span><i class="lini-dot ${l === LINI_ICE ? 'ice' : ''}"></i>${l}${l === LINI_ICE ? ' (botol)' : ' (cup)'}</span></label>`).join('')}</div>${baru ? '' : '<div class="xs muted mt-4">Memindah lini hanya berlaku untuk penjualan berikutnya; penjualan lama tetap di buku lamanya.</div>'}</div><div class="field"><label>Kategori</label><select class="input" id="m-k">${kategori().map((k) => `<option ${k === m.kategori ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div><div class="field"><label>Harga</label><div class="input-rp"><span>Rp</span><input class="input" id="m-h" inputmode="numeric" value="${m.harga ? fmtNum(m.harga) : ''}" placeholder="0"></div></div>
        <div class="field span-2"><label class="check"><input type="checkbox" id="m-d" ${m.dinamis ? 'checked' : ''}><div><b>Harga bisa diubah saat mencatat penjualan</b><div class="xs muted">Untuk menu dengan harga menyesuaikan, mis. racikan custom. Harga dibatasi minimum–maksimum.</div></div></label></div>
        <div class="field dyn"><label>Harga minimum</label><div class="input-rp"><span>Rp</span><input class="input" id="m-min" inputmode="numeric" value="${m.hargaMin ? fmtNum(m.hargaMin) : ''}"></div></div><div class="field dyn"><label>Harga maksimum</label><div class="input-rp"><span>Rp</span><input class="input" id="m-max" inputmode="numeric" value="${m.hargaMaks ? fmtNum(m.hargaMaks) : ''}"></div></div>
        <div class="field"><label>Urutan tampil</label><input class="input" id="m-u" type="number" min="1" step="1" value="${m.urutan}"></div><div class="field"><label>Status</label><label class="row gap-8" style="min-height:40px"><span class="switch"><input type="checkbox" id="m-a" ${m.aktif ? 'checked' : ''}><span></span></span>Tampil saat mencatat penjualan</label></div>
        <div class="field span-2"><label>Deskripsi <span class="hint">opsional</span></label><input class="input" id="m-ds" value="${esc(m.deskripsi)}"></div></div></div>`, foot: `${baru ? '' : `<button class="btn danger" data-h>${ic('trash', 'sm')}Hapus</button>`}<span class="grow"></span><button class="btn" data-b>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}Simpan menu</button>` });
      const dyn = () => $$('.dyn', md.el).forEach((x) => { x.style.display = $('#m-d', md.el).checked ? '' : 'none'; }); dyn(); $('#m-d', md.el).onchange = dyn;
      ['#m-h', '#m-min', '#m-max'].forEach((s) => $(s, md.el).addEventListener('input', (e) => angkaRp(e.target, 'Harga')));
      $('#foto', md.el).onclick = () => { if (baru) return toast('Simpan menu dulu, lalu unggah fotonya.', 'info'); const box = $('#foto', md.el); unggahFotoUI('menu', m.id, () => { box.classList.remove('up'); muat(true); App.segarkanBoot(); }, { sebelum: (prev) => { $('img', box).src = prev; box.classList.add('up'); }, gagal: () => box.classList.remove('up') }); };
      $('[data-b]', md.el).onclick = () => md.close();
      const h = $('[data-h]', md.el); if (h) h.onclick = async () => { if (!(await konfirmasi({ title: 'Hapus ' + m.nama + '?', text: 'Bila menu ini sudah pernah terjual, menu hanya dinonaktifkan agar riwayat penjualan tetap utuh.', danger: true, ok: 'Hapus' }))) return; if ((await tulis('menu.hapus', { ids: [m.id] }, { btn: h, teks: 'Menghapus menu…' })).success) { md.close(); muat(true); App.segarkanBoot(); } };
      $('[data-ok]', md.el).onclick = async (e) => {
        const nama = $('#m-n', md.el).value.trim(); if (!nama) { $('#m-n', md.el).classList.add('err'); $('#m-n', md.el).focus(); return toast('Nama menu wajib diisi.', 'warning'); }
        const harga = parseRp($('#m-h', md.el).value), dinamis = $('#m-d', md.el).checked, hMin = parseRp($('#m-min', md.el).value), hMaks = parseRp($('#m-max', md.el).value);
        if (!dinamis && harga <= 0) { $('#m-h', md.el).classList.add('err'); return toast('Harga menu harus lebih dari 0.', 'warning'); }
        if (dinamis && (hMin <= 0 || hMaks < hMin)) return toast('Isi harga minimum (> 0) dan maksimum (≥ minimum).', 'warning');
        const urutan = Math.max(1, Math.round(num($('#m-u', md.el).value)) || 99);
        const r = await tulis('menu.simpan', { id: m.id, lini: ($('[name=m-l]:checked', md.el) || {}).value || LINI_SEDUH, nama, kategori: $('#m-k', md.el).value, harga: dinamis ? (harga || hMin) : harga, dinamis, hargaMin: hMin, hargaMaks: hMaks, urutan, aktif: $('#m-a', md.el).checked, deskripsi: $('#m-ds', md.el).value.trim() }, { btn: e.currentTarget, teks: 'Menyimpan menu…' });
        if (r.success) { md.close(); muat(true); App.segarkanBoot(); }
      };
    };
    /* Kelola kategori: tambah, ganti nama (menu ikut pindah), urutkan, hapus (bila tidak dipakai) */
    const kelolaKategori = () => {
      let L = kategori().map((k) => ({ asal: k, nama: k }));
      const dipakai = (k) => (data ? data.rows.filter((m) => m.kategori === k).length : 0);
      const m = Modal.open({ title: 'Kategori menu', sub: 'Ganti nama kategori otomatis memindahkan menunya. Kategori yang masih dipakai tidak bisa dihapus.', size: 'md', body: '<div id="kt"></div><div class="row mt-12"><input class="input grow" id="kt-baru" placeholder="Nama kategori baru"><button class="btn" data-kt-tambah>' + ic('plus', 'sm') + 'Tambah</button></div>', foot: `<button class="btn" data-b>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}Simpan kategori</button>` });
      const gb = () => { $('#kt', m.el).innerHTML = L.map((x, i) => `<div class="row li gap-8" data-kt="${i}"><div class="col" style="gap:2px"><button class="btn ghost icon-only xs" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Naik">${ic('chev-l', 'sm rot90')}</button><button class="btn ghost icon-only xs" data-down="${i}" ${i < L.length - 1 ? '' : 'disabled'} aria-label="Turun">${ic('chev-r', 'sm rot90')}</button></div><input class="input grow" data-kn="${i}" value="${esc(x.nama)}" aria-label="Nama kategori"><span class="xs muted nowrap">${x.asal ? dipakai(x.asal) + ' menu' : 'baru'}</span><button class="btn ghost icon-only sm" data-kh="${i}" ${x.asal && dipakai(x.asal) ? 'disabled title="Masih dipakai menu"' : ''} aria-label="Hapus">${ic('trash', 'sm')}</button></div>`).join(''); };
      gb();
      m.el.addEventListener('input', (e) => { const i = e.target.dataset.kn; if (i !== undefined) L[+i].nama = e.target.value; });
      m.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'kt-baru') { e.preventDefault(); $('[data-kt-tambah]', m.el).click(); } });
      m.el.addEventListener('click', async (e) => {
        const up = e.target.closest('[data-up]'), dn = e.target.closest('[data-down]');
        if (up || dn) { const i = +(up || dn).dataset[up ? 'up' : 'down'], j = up ? i - 1 : i + 1; [L[i], L[j]] = [L[j], L[i]]; gb(); return; }
        const kh = e.target.closest('[data-kh]'); if (kh) { L.splice(+kh.dataset.kh, 1); gb(); return; }
        if (e.target.closest('[data-kt-tambah]')) { const inp = $('#kt-baru', m.el), v = inp.value.trim(); if (!v) return; if (L.some((x) => x.nama.toLowerCase() === v.toLowerCase())) return toast(v + ' sudah ada.', 'warning'); L.push({ asal: '', nama: v }); inp.value = ''; gb(); return; }
        if (e.target.closest('[data-b]')) return m.close();
        const ok = e.target.closest('[data-ok]');
        if (ok) {
          const daftar = L.map((x) => x.nama.trim()).filter(Boolean); if (!daftar.length) return toast('Minimal satu kategori.', 'warning');
          const ganti = {}; L.forEach((x) => { if (x.asal && x.nama.trim() && x.asal !== x.nama.trim()) ganti[x.asal] = x.nama.trim(); });
          const r = await tulis('menu.kategori', { daftar, ganti }, { btn: ok, teks: 'Menyimpan kategori…' });
          if (r.success) { m.close(); await App.segarkanBoot(); muat(true); }
        }
      });
    };
    el.addEventListener('change', async (e) => {
      const sw = e.target.closest('[data-aktif]'); if (!sw) return;
      const r = await tulis('menu.hapus', { ids: [sw.dataset.aktif], aktif: sw.checked }, { teks: 'Menyimpan…', loader: false });
      if (r.success) { const m = data.rows.find((x) => x.id === sw.dataset.aktif); if (m) m.aktif = sw.checked; sw.closest('tr').classList.toggle('redup', !sw.checked); App.segarkanBoot(); } else sw.checked = !sw.checked;
    });
    el.onclick = async (e) => {
      if (e.target.closest('td.ck, th.ck, .switch')) return;
      const k = e.target.closest('[data-kat]'); if (k) { kat = k.dataset.kat; tabel(); return; }
      const ed = e.target.closest('[data-edit]'); if (ed) return edit(data.rows.find((x) => x.id === ed.dataset.edit));
      const b = e.target.closest('[data-bulk]');
      if (b && b.dataset.bulk === 'batal-pilih') return P.kosongkan();
      if (b && (b.dataset.bulk === 'aktif' || b.dataset.bulk === 'nonaktif')) { if ((await tulis('menu.hapus', { ids: P.ids(), aktif: b.dataset.bulk === 'aktif' }, { btn: b, teks: 'Menyimpan…' })).success) { P.kosongkan(); muat(true); App.segarkanBoot(); } return; }
      if (b && b.dataset.bulk === 'hapus') { if (!(await konfirmasi({ title: 'Hapus ' + P.ids().length + ' menu?', text: 'Menu yang sudah pernah terjual hanya dinonaktifkan agar riwayat penjualan tetap utuh.', danger: true, ok: 'Hapus' }))) return; if ((await tulis('menu.hapus', { ids: P.ids() }, { btn: b, teks: 'Menghapus menu…' })).success) { P.kosongkan(); muat(true); App.segarkanBoot(); } return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'baru') edit(null);
      if (a.dataset.act === 'kategori') kelolaKategori();
    };
    const muat = (force) => pakai('menu.list', {}, (d) => { data = d; tabel(); }, { maxAge: force ? 0 : 60000, force, onError: (m) => { $('#tbl', el).innerHTML = kosongHTML(m, 'alert'); } });
    if (Store.menu && Store.menu.length && !Cache.get(Cache.key('menu.list', {}))) { data = { rows: Store.menu.slice(), kategori: (Store.opsi || {}).kategoriMenu }; tabel(); }
    muat(false);
  }
};

/* ============================== PENGGUNA & PIN (Superadmin) ============================== */
const PERAN_OPSI = [['SUPERADMIN', 'Superadmin', 'Akses penuh, termasuk pengguna & pengaturan'], ['ADMIN', 'Admin', 'Hak akses diatur Superadmin di Pengaturan → Peran & hak akses'], ['STAFF', 'Staff', 'Hanya catat penjualan, biaya operasional, preview & closing']];
Pages.pengguna = {
  render(el) {
    let data = null;
    const ap = () => Store.aturanPin || {};
    const P = Pilih(el, { onChange: () => bar() });
    const bar = () => { const b = $('#bulk', el); if (b) b.innerHTML = bulkBarHTML(P.ids().length, `<button class="btn sm" data-bulk="aktif">Aktifkan</button><button class="btn sm danger" data-bulk="nonaktif">Nonaktifkan</button>`); };
    el.innerHTML = `${kepala({ judul: 'Pengguna & PIN', desc: 'Akun Superadmin, Admin, dan Staff. Masuk dengan username + PIN dan/atau akun Google (email yang didaftarkan di sini). PIN disimpan sebagai hash. Akun tidak dihapus agar riwayatnya tetap jelas; nonaktifkan bila sudah tidak bekerja.', acts: `<a class="btn" href="#/pengaturan?tab=login">${ic('shield', 'sm')}Cara masuk & aturan PIN</a><button class="btn primary" data-act="baru">${ic('plus', 'sm')}Pengguna baru</button>` })}
      <div class="card"><div id="ring" class="mb-12"></div><div id="bulk"></div><div id="tbl"><div class="skel h-200"></div></div></div>`;
    const gambar = (d) => {
      data = d; const a = ap(), lg = d.login || {};
      const nAp = d.rows.filter((u) => u.approver && u.aktif).length;
      $('#ring', el).innerHTML = `${nAp < 2 ? `<div class="notice mb-8">${ic('shield')}<div class="small grow"><b>Approver Dana Aset: ${nAp}/2.</b> Tandai 2 akun owner sebagai Approver (ubah pengguna → centang "Approver Dana Aset"). Pengeluaran & talangan Dana Aset perlu persetujuan keduanya.</div></div>` : ''}<div class="row wrap gap-8 small"><span class="badge ${lg.pin ? 'success' : ''} plain">${ic(lg.pin ? 'check' : 'x', 'sm')}Username + PIN</span><span class="badge ${lg.google ? 'success' : ''} plain">${ic(lg.google ? 'check' : 'x', 'sm')}Akun Google</span><span class="muted">PIN ${a.panjang || 6} digit · terkunci ${a.kunciMenit || 15} menit setelah ${a.maksGagal || 5}× salah · sesi ${a.sesiJam || 14} jam${a.masaBerlakuHari ? ' · wajib ganti tiap ' + a.masaBerlakuHari + ' hari' : ''}</span></div>`;
      $('#tbl', el).innerHTML = d.rows.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr>${P.th()}<th>Pengguna</th><th>Peran</th><th>PIN</th><th>Login terakhir</th><th class="c">Status</th><th></th></tr></thead><tbody>${d.rows.map((u) => `<tr class="${u.aktif ? '' : 'redup'}">${P.td(u.id, u.id !== Store.me.id)}<td data-l="Pengguna" class="main-cell"><div class="row gap-8"><span class="avatar">${esc(u.inisial)}</span><div><b>${esc(u.nama)}</b>${u.id === Store.me.id ? ' <span class="badge plain">Anda</span>' : ''}<div class="id">@${esc(u.username || '—')}${u.jabatan ? ' · ' + esc(u.jabatan) : ''}</div>${u.email ? `<div class="xs muted">${ic('user', 'sm')} ${esc(u.email)}</div>` : ''}</div></div></td><td data-l="Peran"><span class="badge ${u.peran === 'SUPERADMIN' ? 'gold' : u.peran === 'ADMIN' ? 'info' : ''} plain">${esc(u.labelPeran)}</span>${u.approver ? `<div class="mt-4"><span class="badge success plain">${ic('shield', 'sm')}Approver Dana Aset</span></div>` : ''}</td><td data-l="PIN" class="small"><div>${u.panjangPin} digit${u.panjangPin !== (ap().panjang || 6) ? ' <span class="badge warning plain">beda aturan</span>' : ''}</div><div class="xs muted">${u.terkunci ? '<span class="bad strong">Terkunci</span> · ' : ''}${u.wajibGanti ? 'Wajib ganti saat masuk' : 'Diubah ' + esc(u.pinDiubah ? tgl(u.pinDiubah, 'd MMM yyyy') : '—')}</div></td><td data-l="Login terakhir" class="small">${u.loginTerakhir ? esc(tgl(u.loginTerakhir, 'd MMM yyyy, HH:mm')) : '<span class="muted">belum pernah</span>'}</td><td data-l="Status" class="c">${u.aktif ? '<span class="badge success">Aktif</span>' : '<span class="badge">Nonaktif</span>'}</td><td data-l="" class="r"><div class="row gap-4" style="justify-content:flex-end"><button class="btn xs" data-pin="${esc(u.id)}">${ic('key', 'sm')}Atur PIN</button><button class="btn ghost icon-only sm" data-edit="${esc(u.id)}" aria-label="Ubah ${esc(u.nama)}">${ic('edit', 'sm')}</button></div></td></tr>`).join('')}</tbody></table></div>
        <p class="xs muted mt-12">Halaman dan aturan untuk Admin & Staff diatur di <a href="#/pengaturan?tab=peran">Pengaturan → Peran & hak akses</a>. Masuk dengan Google hanya berlaku untuk email yang terdaftar di sini.</p>` : kosongHTML('Belum ada pengguna.', 'users');
      P.segar(); bar();
    };
    const pinBaru = (judul, sub) => new Promise((res) => {
      let p1 = ''; const n = ap().panjang || 6;
      const m = Modal.open({ title: judul, sub: sub || ('PIN ' + n + ' digit. Pengguna wajib menggantinya saat masuk berikutnya.'), size: 'sm', body: `<div class="center strong" id="l">PIN baru</div>${ap().tolakLemah !== false ? '<div class="center xs muted mt-4">PIN mudah ditebak (123456, 111111…) akan ditolak.</div>' : ''}<div class="pin-dots"></div>${pinPadHTML()}`, onClose: (v) => res(v || null) });
      const pad = pasangPinPad(m.el, (pin) => { if (!p1) { p1 = pin; $('#l', m.el).textContent = 'Ulangi PIN'; pad.reset(); } else if (pin === p1) m.close(pin); else { p1 = ''; $('#l', m.el).textContent = 'Tidak sama. Masukkan PIN baru lagi'; pad.reset(true); } }, n);
    });
    const simpanUser = (u, patch) => tulis('pengguna.simpan', Object.assign({ id: u.id, nama: u.nama, username: u.username, email: u.email, jabatan: u.jabatan, peran: u.peran, aktif: u.aktif, approver: !!u.approver }, patch), { teks: 'Menyimpan pengguna…', toast: false });
    const usernameDari = (nama) => String(nama || '').toLowerCase().replace(/^(h\.|hj\.)\s*/, '').split(/\s+/)[0].replace(/[^a-z0-9._-]/g, '').slice(0, 30);
    const edit = (u) => {
      const baru = !u; u = u || { nama: '', username: '', email: '', jabatan: '', peran: 'STAFF', aktif: true, approver: false };
      let unameManual = !baru;
      const md = Modal.open({ title: baru ? 'Pengguna baru' : 'Ubah ' + esc(u.nama), size: 'md', body: `<div class="form-grid"><div class="field span-2"><label>Nama lengkap <span class="hint">wajib</span></label><input class="input" id="u-n" value="${esc(u.nama)}"></div>
          <div class="field"><label>Username <span class="hint">untuk masuk dengan PIN</span></label><div class="input-ic">${ic('user', 'sm')}<input class="input" id="u-u" value="${esc(u.username)}" autocapitalize="none" spellcheck="false" placeholder="mis. budi"></div></div>
          <div class="field"><label>Email Google <span class="hint">opsional</span></label><input class="input" id="u-e" type="email" value="${esc(u.email)}" placeholder="nama@gmail.com"></div>
          <div class="field"><label>Jabatan</label><input class="input" id="u-j" placeholder="mis. Staff gerobak, barista" value="${esc(u.jabatan)}"></div>
          <div class="field"><label>Status</label><label class="row gap-8" style="min-height:40px"><span class="switch"><input type="checkbox" id="u-a" ${u.aktif ? 'checked' : ''} ${u.id === Store.me.id ? 'disabled' : ''}><span></span></span>Akun aktif (bisa masuk)</label></div>
          <div class="field span-2"><label>Peran</label><div class="col gap-8">${PERAN_OPSI.map((p) => `<label class="check" style="background:var(--c-inset)"><input type="radio" name="u-p" value="${p[0]}" ${u.peran === p[0] ? 'checked' : ''}><div><b class="small">${p[1]}</b><div class="xs muted">${p[2]}</div></div></label>`).join('')}</div></div>
          <div class="field span-2"><label class="check" style="background:var(--c-inset)"><input type="checkbox" id="u-ap" ${u.approver ? 'checked' : ''}><div><b class="small">Approver Dana Aset (owner)</b><div class="xs muted">Maksimal 2 akun (Superadmin / Admin). Pemasukan manual, pengeluaran, dan talangan Dana Aset perlu persetujuan 2 approver berbeda, masing-masing dengan PIN.</div></div></label></div></div>
          ${baru ? '<p class="xs muted mt-8">Setelah menekan Simpan, Anda membuat PIN awal. Pengguna wajib menggantinya saat masuk pertama.</p>' : '<p class="xs muted mt-8">Mengubah peran atau menonaktifkan akun langsung mengeluarkan pengguna dari semua perangkat.</p>'}`, foot: `<button class="btn" data-b>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}Simpan</button>` });
      $('#u-n', md.el).addEventListener('input', (e) => { if (!unameManual) $('#u-u', md.el).value = usernameDari(e.target.value); });
      $('#u-u', md.el).addEventListener('input', (e) => { unameManual = true; e.target.value = e.target.value.toLowerCase().replace(/\s+/g, ''); });
      $('[data-b]', md.el).onclick = () => md.close();
      $('[data-ok]', md.el).onclick = async () => {
        const d = { id: u.id, nama: $('#u-n', md.el).value.trim(), username: $('#u-u', md.el).value.trim().toLowerCase(), email: $('#u-e', md.el).value.trim().toLowerCase(), jabatan: $('#u-j', md.el).value.trim(), peran: ($('[name=u-p]:checked', md.el) || {}).value || 'STAFF', aktif: $('#u-a', md.el).checked, approver: $('#u-ap', md.el).checked };
        if (d.approver && d.peran === 'STAFF') return toast('Approver Dana Aset harus Superadmin atau Admin.', 'warning');
        if (!d.nama) { $('#u-n', md.el).classList.add('err'); return toast('Nama pengguna wajib diisi.', 'warning'); }
        if (!/^[a-z0-9._-]{3,30}$/.test(d.username)) { $('#u-u', md.el).classList.add('err'); return toast('Username 3–30 karakter: huruf kecil, angka, titik, garis bawah, atau strip.', 'warning'); }
        if (d.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(d.email)) { $('#u-e', md.el).classList.add('err'); return toast('Format email tidak valid.', 'warning'); }
        md.close();
        if (baru) { const pin = await pinBaru('PIN awal untuk ' + d.nama); if (!pin) return; d.pin = pin; }
        if ((await tulis('pengguna.simpan', d, { teks: 'Menyimpan pengguna…' })).success) { muat(true); if (u.id === Store.me.id) App.segarkanBoot(); }
      };
    };
    el.onclick = async (e) => {
      if (e.target.closest('td.ck, th.ck')) return;
      const ed = e.target.closest('[data-edit]'); if (ed) return edit(data.rows.find((x) => x.id === ed.dataset.edit));
      const pn = e.target.closest('[data-pin]');
      if (pn) { const u = data.rows.find((x) => x.id === pn.dataset.pin), saya = u.id === Store.me.id; const pin = await pinBaru(saya ? 'Atur PIN Anda' : 'Atur PIN ' + u.nama, saya ? 'PIN baru untuk akun Anda sendiri.' : undefined); if (pin && (await tulis('pengguna.resetPin', { id: u.id, pinBaru: pin }, { teks: 'Menyimpan PIN…' })).success) muat(true); return; }
      const b = e.target.closest('[data-bulk]');
      if (b && b.dataset.bulk === 'batal-pilih') return P.kosongkan();
      if (b && (b.dataset.bulk === 'aktif' || b.dataset.bulk === 'nonaktif')) {
        const aktif = b.dataset.bulk === 'aktif', pilih = data.rows.filter((u) => P.ids().includes(u.id));
        if (!aktif && !(await konfirmasi({ title: 'Nonaktifkan ' + pilih.length + ' akun?', text: 'Akun tidak bisa masuk dan langsung keluar dari semua perangkat. Riwayatnya tetap tersimpan.', ok: 'Nonaktifkan', danger: true }))) return;
        b.classList.add('busy'); let ok = 0, gagal = '';
        for (const u of pilih) { const r = await simpanUser(u, { aktif }); if (r.success) ok++; else gagal = gagal || r.message; }
        b.classList.remove('busy'); toast(ok + ' akun ' + (aktif ? 'diaktifkan.' : 'dinonaktifkan.') + (gagal ? ' ' + gagal : ''), gagal ? 'warning' : 'success');
        P.kosongkan(); muat(true); return;
      }
      const a = e.target.closest('[data-act]'); if (a && a.dataset.act === 'baru') edit(null);
    };
    const muat = (force) => pakai('pengguna.list', {}, gambar, { maxAge: force ? 0 : 30000, force, onError: (m) => { $('#tbl', el).innerHTML = kosongHTML(m, 'alert'); } });
    muat(false);
  }
};

/* ============================== PENGATURAN (Superadmin) ============================== */
const PRESET_TEMA = [
  { n: 'Merek resmi (bawaan)', t: { primary: '#B87D3B', primaryHover: '#9A6429', secondary: '#0F1E2E', bg: '#FBF6EB', card: '#FFFDF8', text: '#0F1E2E', muted: '#6B5B45', border: '#E6D5B8', success: '#2D5A37', danger: '#B91C1C', warning: '#C97A16', radius: 14 } },
  { n: 'Hijau rempah (v2.0)', t: { primary: '#059669', primaryHover: '#047857', secondary: '#0F172A', bg: '#F8FAFC', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#E2E8F0', success: '#16A34A', danger: '#DC2626', warning: '#D97706', radius: 16 } },
  { n: 'Kedai hangat', t: { primary: '#A8782A', primaryHover: '#8E6420', secondary: '#5B3E26', bg: '#F6F1E7', card: '#FFFFFF', text: '#2A2118', muted: '#776B5C', border: '#E6DDCC', success: '#2F7A4D', danger: '#B23A2A', warning: '#B7791F' } },
  { n: 'Kopi tubruk', t: { primary: '#8A5A3B', primaryHover: '#714A30', secondary: '#3B2A20', bg: '#F3EEE8', card: '#FFFFFF', text: '#261C16', muted: '#75685E', border: '#E2D8CE', success: '#2F7A4D', danger: '#B23A2A', warning: '#B7791F' } },
  { n: 'Daun pandan', t: { primary: '#4E7A3A', primaryHover: '#3F6430', secondary: '#2F4A26', bg: '#F1F4EC', card: '#FFFFFF', text: '#1E2A1B', muted: '#66705C', border: '#DCE3D2', success: '#2F7A4D', danger: '#B23A2A', warning: '#B7791F' } },
  { n: 'Laut pagi', t: { primary: '#2F6EA8', primaryHover: '#275C8C', secondary: '#1E3A55', bg: '#EEF2F6', card: '#FFFFFF', text: '#17222E', muted: '#5F6B78', border: '#D8E0E8', success: '#2F7A4D', danger: '#B23A2A', warning: '#B7791F' } }
];
const LABEL_WARNA = { primary: 'Tombol & aksen utama', primaryHover: 'Tombol saat disentuh', secondary: 'Aksen gelap (pilihan aktif)', bg: 'Latar halaman', card: 'Kartu', text: 'Teks', muted: 'Teks keterangan', border: 'Garis tepi', success: 'Positif', danger: 'Negatif / bahaya', warning: 'Waspada' };
const IMPOR_SHEET = ['Master_Menu', 'Aset_Inventaris', 'Trx_Penjualan', 'Trx_Penjualan_Detail', 'Trx_Pengeluaran_Operasional', 'Trx_Belanja_Bahan', 'Hari_Libur', 'Paket_Acara', 'Pesanan_Acara', 'Pembayaran_Acara', 'Rekap_Kas_Harian', 'Tutup_Buku_Bulanan', 'Saldo_Awal_Bulan', 'Mutasi_Dana_Aset'];
Pages.pengaturan = {
  render(el, q) {
    let tab = q.tab || 'identitas', cfg = null, tema = null, sys = null, auditRows = [];
    const TABS = [['identitas', 'Identitas & logo', 'stall'], ['tampilan', 'Warna & font', 'palette'], ['login', 'Login & keamanan', 'shield'], ['peran', 'Peran & hak akses', 'users'], ['operasional', 'Operasional & batas catat', 'sliders'], ['keuangan', 'Keuangan & MOU', 'wallet'], ['penjualan', 'Metode bayar & jenis pesanan', 'cup'], ['biaya', 'Kategori biaya & daftar', 'layers'], ['acara', 'Pesanan acara & dokumen', 'gift'], ['data', 'Data & sistem', 'database']];
    if (!TABS.some((t) => t[0] === tab)) tab = 'identitas';
    el.innerHTML = `${kepala({ judul: 'Pengaturan', desc: 'Identitas usaha, tampilan, cara masuk, hak akses Admin & Staff, batas pencatatan, pilihan di form, pesanan acara, dan pengelolaan data. Khusus Superadmin.' })}
      <div class="grid g-set"><div class="card pad-s set-tabs"><div class="tabs-v" id="tabs">${TABS.map((t) => `<button data-tab="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${ic(t[2], 'sm')}${t[1]}</button>`).join('')}</div></div><div id="isi"></div></div>`;
    const isi = $('#isi', el);
    const N = () => cfg.nilai, J = (k) => { try { return JSON.parse(N()[k]); } catch (e) { return null; } };
    const B = (k) => String(N()[k]) === 'true';
    const simpan = async (nilai, teks, btn) => {
      const r = await tulis('pengaturan.simpan', { nilai }, { teks: teks || 'Menyimpan pengaturan…', btn, pinSub: 'Menyimpan pengaturan perlu PIN Anda.' });
      if (r.success) {
        Object.keys(nilai).forEach((k) => { const v = nilai[k]; N()[k] = typeof v === 'string' ? v : typeof v === 'boolean' ? String(v) : JSON.stringify(v); });
        /* tampilan baru langsung berlaku & tersimpan di perangkat (tanpa menunggu boot) → tidak ada kedip tema lama saat dimuat ulang */
        if (nilai.TEMA || nilai.FONT_JUDUL || nilai.FONT_ISI || nilai.APP_NAMA || nilai.APP_TAGLINE || nilai.APP_SUBTAGLINE) {
          const ap = Object.assign({}, Store.app || {});
          if (nilai.TEMA) ap.tema = typeof nilai.TEMA === 'string' ? JSON.parse(nilai.TEMA) : nilai.TEMA;
          if (nilai.FONT_JUDUL) ap.fontJudul = nilai.FONT_JUDUL; if (nilai.FONT_ISI) ap.fontIsi = nilai.FONT_ISI;
          if (nilai.APP_NAMA) ap.nama = nilai.APP_NAMA; if (nilai.APP_TAGLINE !== undefined) ap.tagline = nilai.APP_TAGLINE; if (nilai.APP_SUBTAGLINE !== undefined) ap.subtagline = nilai.APP_SUBTAGLINE;
          Store.set({ app: ap });
          try { const pub = JSON.parse(localStorage.getItem('rp:pub') || 'null'); if (pub && pub.app) { pub.app = Object.assign(pub.app, { tema: ap.tema, fontJudul: ap.fontJudul, fontIsi: ap.fontIsi, nama: ap.nama, tagline: ap.tagline, subtagline: ap.subtagline }); localStorage.setItem('rp:pub', JSON.stringify(pub)); } } catch (e) { }
          Cache.basi();
        }
        await App.segarkanBoot();
      }
      return r.success;
    };
    const tombolSimpan = (act, l) => `<div class="row mt-16" style="justify-content:flex-end"><button class="btn primary" data-act="${act}">${ic('check', 'sm')}${l}</button></div>`;
    const saklar = (id, on, judul, ket) => `<label class="row between li" style="cursor:pointer;gap:12px"><div class="grow"><b class="small">${judul}</b>${ket ? `<div class="xs muted">${ket}</div>` : ''}</div><span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></span></label>`;

    /* ---------- identitas ---------- */
    const tabIdentitas = () => {
      isi.innerHTML = `<div class="stack"><div class="card"><div class="card-head"><div><h2>Identitas usaha</h2><div class="sub">Tampil di menu samping, halaman masuk, laporan, invoice, dan kwitansi</div></div></div>
        <div class="row top wrap gap-20"><div class="col" style="align-items:center"><div class="photo-up" id="logo" role="button" aria-label="Ganti logo" style="width:120px;height:120px;border-radius:50%"><img src="${esc(N().LOGO_URL || 'assets/logo-256.png')}" alt="" onerror="this.onerror=null;this.src='assets/logo-256.png'"><span class="ov">Ganti logo</span></div>${N().LOGO_URL ? '<button class="link-btn xs" data-act="logo-reset">Pakai logo bawaan</button>' : ''}</div>
        <div class="grow form-grid">${[['APP_NAMA', 'Nama usaha'], ['APP_SINGKAT', 'Nama singkat (menu samping)'], ['APP_SUBJUDUL', 'Keterangan di halaman masuk'], ['APP_TAGLINE', 'Tagline (juga di invoice & kwitansi)'], ['APP_SUBTAGLINE', 'Sub-tagline (halaman masuk & kaki dokumen)'], ['LAPAK_NAMA', 'Nama lapak'], ['KOTA', 'Kota (untuk tanggal di kwitansi)'], ['LOKASI', 'Alamat lengkap'], ['LOKASI_SINGKAT', 'Lokasi singkat'], ['ZONA_LABEL', 'Label zona waktu']].map((f) => `<div class="field ${f[0] === 'LOKASI' || f[0] === 'APP_TAGLINE' || f[0] === 'APP_SUBTAGLINE' ? 'span-2' : ''}"><label>${f[1]}</label><input class="input" data-k="${f[0]}" value="${esc(N()[f[0]])}"></div>`).join('')}</div></div>
        ${tombolSimpan('simpan-id', 'Simpan identitas')}</div></div>`;
      $('#logo', isi).onclick = () => { const box = $('#logo', isi); unggahFotoUI('logo', '', async (url) => { box.classList.remove('up'); N().LOGO_URL = url; await App.segarkanBoot(); tabIdentitas(); }, { sebelum: (prev) => { $('img', box).src = prev; box.classList.add('up'); }, gagal: () => box.classList.remove('up') }); };
    };
    /* ---------- tampilan ---------- */
    const tabTampilan = () => {
      tema = tema || Object.assign({}, temaEfektif(J('TEMA')));
      const fj = cfg.fontJudul, fi = cfg.fontIsi;
      isi.innerHTML = `<div class="stack"><div class="card"><div class="card-head"><div><h2>Warna</h2><div class="sub">Perubahan langsung terlihat sebagai pratinjau. Tekan Simpan agar berlaku untuk semua pengguna.</div></div><button class="btn sm" data-act="tema-reset">${ic('refresh', 'sm')}Batalkan perubahan</button></div>
          <div class="grid g-3" style="gap:8px">${PRESET_TEMA.map((p, i) => `<button class="preset" data-preset="${i}"><span class="dots">${['primary', 'secondary', 'bg', 'success', 'danger'].map((k) => `<i style="background:${p.t[k]}"></i>`).join('')}</span><b class="small">${p.n}</b></button>`).join('')}</div>
          <div class="grid g-2 mt-16" style="gap:8px">${Object.keys(LABEL_WARNA).map((k) => `<label class="color-row"><input type="color" data-w="${k}" value="${esc(tema[k] || '#000000')}"><div class="grow"><div class="small strong">${LABEL_WARNA[k]}</div><div class="xs muted tnum" data-wv="${k}">${esc(tema[k] || '')}</div></div></label>`).join('')}</div>
          <div class="field mt-16" style="max-width:360px"><label>Kelengkungan sudut kartu <span class="hint" id="rv">${tema.radius || 16}px</span></label><input type="range" min="6" max="20" id="radius" value="${Math.max(6, Math.min(20, tema.radius || 16))}" style="accent-color:var(--c-primary)"></div></div>
        <div class="card"><div class="card-head"><div><h2>Font</h2><div class="sub">Satu keluarga font untuk judul dan isi biasanya paling rapi.</div></div></div>
          <div class="form-grid"><div class="field"><label>Font judul</label><select class="input" id="fj">${cfg.fontJudulOpsi.map((f) => `<option ${f === fj ? 'selected' : ''}>${f}</option>`).join('')}</select></div><div class="field"><label>Font isi</label><select class="input" id="fi">${cfg.fontIsiOpsi.map((f) => `<option ${f === fi ? 'selected' : ''}>${f}</option>`).join('')}</select></div></div>
          <div class="theme-preview mt-16"><h2>${esc(N().APP_NAMA)}</h2><p class="muted small mt-4">Penjualan kemarin <b class="tnum" style="color:var(--c-text)">Rp 1.257.000</b> dari 71 cup.</p><div class="row wrap mt-12 gap-8"><button class="btn primary sm" type="button">Simpan</button><button class="btn sm" type="button">Batal</button><span class="badge success">Dikunci</span><span class="badge warning">Belum dicatat</span><span class="badge danger">Dibatalkan</span></div></div>
          ${tombolSimpan('simpan-tema', 'Simpan tampilan')}</div></div>`;
      const pratinjau = () => terapkanTema(Object.assign({}, Store.app, { tema, fontJudul: $('#fj', isi).value, fontIsi: $('#fi', isi).value }));
      $$('[data-w]', isi).forEach((inp) => inp.addEventListener('input', () => { tema[inp.dataset.w] = inp.value.toUpperCase(); $(`[data-wv="${inp.dataset.w}"]`, isi).textContent = tema[inp.dataset.w]; pratinjau(); }));
      $('#radius', isi).addEventListener('input', (e) => { tema.radius = +e.target.value; $('#rv', isi).textContent = tema.radius + 'px'; pratinjau(); });
      $('#fj', isi).onchange = pratinjau; $('#fi', isi).onchange = pratinjau;
    };
    /* ---------- login & keamanan ---------- */
    const tabLogin = () => {
      const a = cfg.aturanPin, aksi = cfg.aturanPinAksi, lg = cfg.login, asal = location.origin;
      const angka = (id, l, v, min, max, sat, hint) => `<div class="field"><label for="${id}">${l}</label><div class="row gap-8"><input class="input" type="number" id="${id}" min="${min}" max="${max}" step="1" value="${v}" style="max-width:110px"><span class="small muted">${sat}${hint ? ' · ' + hint : ''}</span></div></div>`;
      isi.innerHTML = `<div class="stack">
        <div class="card"><div class="card-head"><div><h2>Cara masuk</h2><div class="sub">Boleh aktif keduanya. Minimal satu harus aktif.</div></div></div>
          ${saklar('lg-pin', lg.pin, 'Username + PIN', 'Pengguna mengetik username lalu PIN. Cocok untuk HP bersama di lapak.')}
          ${saklar('lg-g', lg.google, 'Akun Google (Gmail, OAuth 2.0)', 'Hanya email yang didaftarkan di Pengguna & PIN yang bisa masuk. Perlu Google Client ID.')}
          <div class="field mt-12"><label>Google Client ID ${lg.clientIdAda ? `<span class="badge success plain">tersimpan · ${esc(lg.clientIdSamar)}</span>` : '<span class="badge plain">belum diisi</span>'}</label><div class="row gap-8"><input class="input grow" id="lg-cid" type="password" autocomplete="off" placeholder="${lg.clientIdAda ? 'Kosongkan bila tidak diubah' : '1234567890-xxxx.apps.googleusercontent.com'}">${lg.clientIdAda ? `<button class="btn" data-act="cid-hapus">${ic('trash', 'sm')}Hapus</button>` : ''}</div><div class="xs muted mt-4">Disimpan di Script Properties (bukan di spreadsheet atau kode).</div></div>
          <details class="mt-12 guide"><summary class="small strong">Cara membuat Google Client ID (±5 menit)</summary><ol class="small muted">
            <li>Buka <b>console.cloud.google.com</b> dengan akun Google pemilik usaha → buat project baru (mis. "Rempah Pelaut").</li>
            <li>Menu <b>APIs & Services → OAuth consent screen</b>: pilih <b>External</b>, isi nama aplikasi & email, simpan. Tambahkan email pengguna di <b>Test users</b> atau tekan <b>Publish app</b>.</li>
            <li>Menu <b>Credentials → Create credentials → OAuth client ID</b> → jenis <b>Web application</b>.</li>
            <li>Di <b>Authorized JavaScript origins</b> tambahkan alamat aplikasi ini: <code class="copy" data-salin="${esc(asal)}">${esc(asal)}</code> (ketuk untuk menyalin).</li>
            <li>Tekan <b>Create</b>, salin <b>Client ID</b> (berakhiran .apps.googleusercontent.com), tempel di kolom di atas, lalu Simpan.</li>
            <li>Isi <b>email Google</b> setiap pengguna di halaman Pengguna & PIN.</li></ol></details>
          ${!lg.superBerEmail ? `<div class="notice mt-12">${ic('info')}<div class="small">Belum ada Superadmin aktif yang punya email Google. Isi dulu sebelum mematikan masuk dengan PIN.</div></div>` : ''}
          ${tombolSimpan('simpan-login', 'Simpan cara masuk')}</div>
        <div class="card"><div class="card-head"><div><h2>Aturan PIN & sesi</h2><div class="sub">Berlaku untuk semua akun</div></div></div>
          <div class="form-grid">${angka('ap-pj', 'Panjang PIN', a.panjang, 4, 8, 'digit', '4–8')}${angka('ap-mg', 'Batas salah PIN', a.maksGagal, 3, 10, 'kali', '3–10')}${angka('ap-km', 'Lama dikunci setelah batas', a.kunciMenit, 1, 1440, 'menit')}${angka('ap-sj', 'Lama sesi masuk', a.sesiJam, 1, 72, 'jam', 'lalu wajib masuk lagi')}${angka('ap-ko', 'Kunci layar otomatis', a.kunciOtomatisMenit, 0, 240, 'menit tanpa aktivitas', '0 = mati')}${angka('ap-mb', 'Wajib ganti PIN setiap', a.masaBerlakuHari, 0, 365, 'hari', '0 = tidak wajib')}</div>
          <label class="check mt-12"><input type="checkbox" id="ap-tl" ${a.tolakLemah ? 'checked' : ''}><div><b>Tolak PIN yang mudah ditebak</b><div class="xs muted">Angka sama (111111), berurutan (123456 / 654321), pola berulang (121212).</div></div></label>
          <div class="card-head mt-16"><div><h3>Aksi yang meminta PIN ulang</h3><div class="sub">Walau sudah masuk, pengguna harus memasukkan PIN lagi sebelum aksi berikut</div></div></div>
          <div class="perm-grid">${Object.keys(aksi).map((k) => `<label class="check" style="background:var(--c-inset)"><input type="checkbox" data-aksi="${k}" ${a.aksi.includes(k) ? 'checked' : ''}><span class="small">${esc(aksi[k])}</span></label>`).join('')}</div>
          <p class="xs muted mt-8">Mengubah aturan PIN, cara masuk, dan "Mulai data riil" selalu meminta PIN. Pengguna yang masuk dengan Google diminta PIN-nya untuk aksi di atas bila PIN sudah dibuat.</p>
          ${tombolSimpan('simpan-pin', 'Simpan aturan PIN')}</div></div>`;
    };
    /* ---------- peran ---------- */
    const tabPeran = () => {
      const perm = J('PERM_ADMIN') || cfg.permAdminDefault, atA = J('ATURAN_ADMIN') || cfg.aturanAdminDefault, atS = J('ATURAN_STAFF') || cfg.aturanStaffDefault;
      const uang = cfg.modul.filter((m) => m.uang).map((m) => m.k);
      isi.innerHTML = `<div class="stack">
        <div class="card"><div class="card-head"><div><h2>Superadmin</h2><div class="sub">Akses penuh ke semua halaman, termasuk Pengguna & PIN dan Pengaturan. Tidak bisa dibatasi.</div></div><span class="badge gold plain">Penuh</span></div></div>
        <div class="card"><div class="card-head"><div><h2>Admin — halaman yang boleh dibuka</h2><div class="sub">Halaman bertanda ${ic('shield', 'sm')} memuat data keuangan rahasia dan hanya terbuka bila aturan "lihat keuangan" aktif</div></div><button class="btn sm" data-act="perm-default">${ic('refresh', 'sm')}Bawaan</button></div>
          <div class="perm-grid">${cfg.modul.map((m) => { const khusus = cfg.khususSuper.includes(m.k); return `<label class="check" style="background:var(--c-inset);${khusus ? 'opacity:.55' : ''}"><input type="checkbox" data-perm="${m.k}" ${perm.includes(m.k) && !khusus ? 'checked' : ''} ${khusus ? 'disabled' : ''}><div><b class="small">${esc(m.n)} ${uang.includes(m.k) ? ic('shield', 'sm') : ''}</b>${khusus ? '<div class="xs muted">Khusus Superadmin</div>' : ''}</div></label>`; }).join('')}</div>
          <div class="card-head mt-16"><div><h3>Aturan Admin</h3><div class="sub">Dicek server pada setiap penyimpanan</div></div></div>
          ${Object.keys(cfg.aturanAdminDefault).map((k) => `<label class="row between li" style="cursor:pointer"><div class="grow small">${esc(cfg.aturanInfo[k] || k)}${k === 'lihatKeuangan' ? ' <span class="badge warning plain">rahasia</span>' : ''}</div><span class="switch"><input type="checkbox" data-ata="${k}" ${atA[k] ? 'checked' : ''}><span></span></span></label>`).join('')}</div>
        <div class="card"><div class="card-head"><div><h2>Staff</h2><div class="sub">Murni input: Catat penjualan, Biaya operasional, Preview & closing. Tidak melihat saldo kas, rekap, grafik, atau data keuangan lain.</div></div><span class="badge plain">Tetap</span></div>
          <div class="chips mb-12">${cfg.permStaff.map((k) => `<span class="badge info plain">${esc((cfg.modul.find((m) => m.k === k) || {}).n || k)}</span>`).join('')}</div>
          ${Object.keys(cfg.aturanStaffDefault).map((k) => `<label class="row between li" style="cursor:pointer"><div class="grow small">${esc(cfg.aturanInfo[k] || k)}</div><span class="switch"><input type="checkbox" data-ats="${k}" ${atS[k] ? 'checked' : ''}><span></span></span></label>`).join('')}
          ${tombolSimpan('simpan-peran', 'Simpan peran & hak akses')}</div></div>`;
    };
    /* ---------- operasional ---------- */
    const tabOperasional = () => {
      isi.innerHTML = `<div class="stack">
        <div class="card"><div class="card-head"><div><h2>Batas pencatatan</h2><div class="sub">Penjualan biasanya dicatat keesokan harinya. Atur seberapa jauh ke belakang Staff & Admin boleh mencatat.</div></div></div>
          ${saklar('o-ba', B('BATAS_CATAT_AKTIF'), 'Aktifkan batas pencatatan', 'Bila mati, tanggal berapa pun (sejak tanggal mulai pembukuan) boleh dicatat selama belum di-closing.')}
          <div class="field mt-12" id="o-bh-wrap"><label>Boleh mencatat sampai</label><div class="row gap-8"><input class="input" type="number" id="o-bh" min="0" max="60" step="1" value="${esc(N().BATAS_CATAT_HARI)}" style="max-width:100px"><span class="small muted">hari ke belakang · 0 = hanya hari ini, 1 = hari ini & kemarin</span></div></div>
          <p class="xs muted mt-8">Superadmin tidak terikat batas ini. Admin bisa dibebaskan lewat Peran & hak akses. Data yang dibuat saat offline diberi kelonggaran 1 hari.</p>
          ${tombolSimpan('simpan-batas', 'Simpan batas pencatatan')}</div>
        <div class="card"><div class="card-head"><div><h2>Target & plafon harian</h2></div></div>
          <div class="form-grid"><div class="field"><label>Target cup harian</label><input class="input" id="o-t" type="number" min="1" step="1" value="${esc(N().TARGET_CUP)}"></div><div class="field"><label>Plafon biaya operasional per hari <span class="hint">0 = tanpa batas</span></label><div class="input-rp"><span>Rp</span><input class="input rpi" id="o-p" inputmode="numeric" value="${fmtNum(N().PLAFON_BIAYA)}"></div></div><div class="field"><label>Jam buka</label><input class="input" type="time" id="o-b" value="${esc(N().JAM_BUKA)}"></div><div class="field"><label>Jam tutup</label><input class="input" type="time" id="o-c" value="${esc(N().JAM_TUTUP)}"></div></div>
          ${tombolSimpan('simpan-op', 'Simpan target & plafon')}</div>
        <div class="card"><div class="card-head"><div><h2>Buku kas</h2><div class="sub">Mengubah bagian ini menghitung ulang seluruh rantai saldo.</div></div></div>
          <div class="form-grid"><div class="field"><label>Saldo awal Kas Seduh Hangat</label><div class="input-rp"><span>Rp</span><input class="input rpi" id="o-s" inputmode="numeric" value="${fmtNum(N().SALDO_AWAL_PERTAMA)}"></div></div><div class="field"><label>Saldo awal Kas Varian Ice</label><div class="input-rp"><span>Rp</span><input class="input rpi" id="o-si" inputmode="numeric" value="${fmtNum(N().SALDO_AWAL_ICE)}"></div></div><div class="field"><label>Tanggal mulai pembukuan <span class="hint">hari sebelumnya diabaikan</span></label><input class="input" type="date" id="o-m" value="${esc(N().TANGGAL_MULAI)}" max="${hariIni()}"></div></div>
          ${saklar('o-al', B('ALAT_KURANGI_SALDO'), 'Belanja alat lama (sebelum v2.1) mengurangi Kas Seduh', 'Sejak v2.1 setiap nota alat memilih sumber dana: Kas Seduh, Kas Ice, atau Dana Aset. Saklar ini hanya untuk nota alat lama yang belum punya sumber dana.')}
          ${tombolSimpan('simpan-kas', 'Simpan buku kas')}</div></div>`;
      $$('.rpi', isi).forEach((i) => i.addEventListener('input', () => angkaRp(i, 'Nominal')));
      const sw = () => { $('#o-bh-wrap', isi).style.opacity = $('#o-ba', isi).checked ? '' : '.5'; }; sw(); $('#o-ba', isi).onchange = sw;
    };
    /* ---------- metode bayar & jenis pesanan ---------- */
    const daftarTampil = (k, kAktif, kSembunyi, judul, sub, catatan) => {
      const L = J(k) || [], sembunyi = J(kSembunyi) || [];
      return `<div class="card" data-dt="${k}" data-aktif="${kAktif}" data-sembunyi="${kSembunyi}"><div class="card-head"><div><h2>${judul}</h2><div class="sub">${sub}</div></div></div>
        ${saklar('sw-' + k, B(kAktif), 'Tampilkan isian ini di form Catat penjualan', 'Bila dimatikan, isian disembunyikan dari semua pengguna dan tidak muncul di analitik.')}
        <div class="mt-12" data-items>${L.map((v, i) => `<div class="row li gap-8" data-item><span class="grow small strong">${esc(v)}${i === 0 && k === 'METODE_BAYAR' ? ' <span class="xs muted">(sisa otomatis)</span>' : ''}</span><label class="check small" title="Tampilkan pilihan ini"><input type="checkbox" data-tampil ${sembunyi.includes(v) ? '' : 'checked'}><span>Tampil</span></label><button class="btn ghost icon-only sm" data-hapus-item aria-label="Hapus ${esc(v)}">${ic('trash', 'sm')}</button><input type="hidden" data-v value="${esc(v)}"></div>`).join('')}</div>
        <div class="row mt-12"><input class="input grow" data-baru placeholder="Tambah pilihan…"><button class="btn" data-tambah-item>${ic('plus', 'sm')}Tambah</button></div>
        ${catatan ? `<p class="xs muted mt-8">${catatan}</p>` : ''}</div>`;
    };
    const tabPenjualan = () => {
      isi.innerHTML = `<div class="stack">
        ${daftarTampil('METODE_BAYAR', 'METODE_AKTIF', 'METODE_SEMBUNYI', 'Metode bayar', 'Rincian cara bayar pada rekap penjualan harian', 'Pilihan pertama dihitung otomatis sebagai sisa (mis. Tunai = total − QRIS − Transfer). Pilihan yang disembunyikan tetap tersimpan di data lama.')}
        ${daftarTampil('JENIS_PESANAN', 'JENIS_AKTIF', 'JENIS_SEMBUNYI', 'Jenis pesanan', 'Kolom jumlah cup per jenis (mis. Dine In / Bungkus)', 'Bila isian jenis pesanan dimatikan, jumlah cup dicatat tanpa pembagian jenis.')}
        <div class="card"><div class="row between"><div><b>Kategori & daftar menu</b><div class="xs muted">Dikelola Admin & Superadmin di Master menu</div></div><a class="btn" href="#/menu">${ic('list', 'sm')}Master menu</a></div></div>
        <div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="simpan-jual">${ic('check', 'sm')}Simpan metode & jenis</button></div></div>`;
    };
    /* ---------- kategori biaya & daftar ---------- */
    const daftarEditor = (k, judul, sub) => `<div class="card" data-list="${k}"><div class="card-head"><div><h3>${judul}</h3><div class="sub">${sub}</div></div></div><div class="chips" data-chips>${(J(k) || []).map((v) => `<span class="chip" style="cursor:default">${esc(v)}<button class="link-btn" data-hapus-chip aria-label="Hapus ${esc(v)}">${ic('x', 'sm')}</button></span>`).join('')}</div><div class="row mt-12"><input class="input grow" data-baru placeholder="Tambah…"><button class="btn" data-tambah-chip>${ic('plus', 'sm')}Tambah</button></div></div>`;
    const tcBaris = (x, kats) => `<div class="row wrap li" data-tc><input class="input" style="width:120px" data-f="label" value="${esc(x.label || '')}" placeholder="Label" aria-label="Label"><select class="input" style="width:210px" data-f="kategori" aria-label="Kategori">${kats.map((k) => `<option ${k === x.kategori ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select><div class="input-rp" style="width:140px"><span>Rp</span><input class="input" data-f="nominal" inputmode="numeric" value="${x.nominal ? fmtNum(x.nominal) : ''}" aria-label="Nominal"></div><input class="input grow" data-f="ket" value="${esc(x.ket || '')}" placeholder="Keterangan otomatis" aria-label="Keterangan"><button class="btn ghost icon-only sm" data-hapus-li aria-label="Hapus">${ic('trash', 'sm')}</button></div>`;
    const kbBaris = (x) => `<div class="row li" data-kb><input class="input grow" data-f="nama" value="${esc(x.nama)}" aria-label="Nama kategori"><div class="input-rp" style="width:150px"><span>Rp</span><input class="input" data-f="acuan" inputmode="numeric" value="${x.acuan ? fmtNum(x.acuan) : ''}" aria-label="Nominal acuan"></div><button class="btn ghost icon-only sm" data-hapus-li aria-label="Hapus">${ic('trash', 'sm')}</button></div>`;
    const tabBiaya = () => {
      const kb = J('KATEGORI_BIAYA') || [], tc = J('TOMBOL_CEPAT_BIAYA') || [];
      isi.innerHTML = `<div class="stack">
        <div class="card"><div class="card-head"><div><h3>Kategori biaya operasional</h3><div class="sub">Pilihan kategori di form Biaya operasional. Nominal acuan hanya petunjuk.</div></div><button class="btn sm" data-act="kb-tambah">${ic('plus', 'sm')}Kategori</button></div><div id="kb">${kb.map(kbBaris).join('')}</div></div>
        <div class="card"><div class="card-head"><div><h3>Tombol cepat biaya</h3><div class="sub">Satu ketukan mengisi kategori, nominal, dan keterangan</div></div><button class="btn sm" data-act="tc-tambah">${ic('plus', 'sm')}Tombol</button></div><div id="tc">${tc.map((x) => tcBaris(x, kb.map((k) => k.nama))).join('')}</div></div>
        <div class="grid g-2">${daftarEditor('KATEGORI_ASET', 'Kategori aset', 'Pengelompokan inventaris & alat dari nota belanja')}${daftarEditor('SATUAN', 'Satuan', 'kg, botol, pcs… untuk nota belanja')}</div>
        <div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="simpan-kat">${ic('check', 'sm')}Simpan kategori & daftar</button></div></div>`;
    };
    /* ---------- pesanan acara & dokumen ---------- */
    const tabAcara = () => {
      const bank = J('ACARA_BANK') || {}, ket = J('ACARA_KETENTUAN') || [];
      const f = (k, l, extra = '', span = false) => `<div class="field ${span ? 'span-2' : ''}"><label>${l}</label><input class="input" data-ac="${k}" value="${esc(N()[k] || '')}" ${extra}></div>`;
      isi.innerHTML = `<div class="stack">
        <div class="card"><div class="card-head"><div><h2>Pesanan & pembayaran</h2><div class="sub">Nomor dokumen: INV/${esc(N().ACARA_KODE)}/001/${hariIni().slice(0, 4)} dan KWT/${esc(N().ACARA_KODE)}/001/${hariIni().slice(0, 4)} — urut per tahun</div></div><a class="btn sm" href="#/acara">${ic('gift', 'sm')}Paket harga</a></div>
          <div class="form-grid">${f('ACARA_KODE', 'Kode nomor dokumen', 'maxlength="8" style="text-transform:uppercase"')}${f('ACARA_DP_PERSEN', 'DP bawaan (%)', 'inputmode="decimal"')}${f('ACARA_JATUH_TEMPO_HARI', 'Jatuh tempo pelunasan (hari sebelum acara)', 'inputmode="numeric"')}</div>
          ${saklar('ac-var', B('ACARA_VARIAN_AKTIF'), 'Isian request varian', 'Tampilkan isian varian menu yang diminta pemesan (opsional per pesanan).')}</div>
        <div class="card"><div class="card-head"><div><h2>Informasi transfer</h2><div class="sub">Tercetak di invoice</div></div></div>
          <div class="form-grid"><div class="field"><label>Bank</label><input class="input" id="bk-b" value="${esc(bank.bank || '')}"></div><div class="field"><label>Atas nama</label><input class="input" id="bk-n" value="${esc(bank.atasNama || '')}"></div><div class="field"><label>No. rekening</label><input class="input" id="bk-r" inputmode="numeric" value="${esc(bank.noRek || '')}"></div></div></div>
        <div class="card"><div class="card-head"><div><h2>Ketentuan pembayaran</h2><div class="sub">Satu baris satu poin. Tulis {DP} untuk persen DP pesanan.</div></div></div>
          <textarea class="input" id="ac-ket" rows="6">${esc(ket.join('\n'))}</textarea></div>
        <div class="card"><div class="card-head"><div><h2>Tanda tangan, penutup & kontak</h2></div></div>
          <div class="form-grid">${f('ACARA_TTD_NAMA', 'Nama penanda tangan')}${f('ACARA_TTD_JABATAN', 'Jabatan')}${f('ACARA_TERIMA_KASIH_INV', 'Ucapan di invoice', '', true)}${f('ACARA_TERIMA_KASIH_KW', 'Ucapan di kwitansi', '', true)}${f('ACARA_MOTTO', 'Motto (pita emas)', '', true)}${f('KONTAK_WA', 'Nomor WhatsApp')}${f('KONTAK_TIKTOK', 'Akun TikTok')}${f('KONTAK_ALAMAT', 'Alamat di kaki dokumen', '', true)}</div>
          <div class="row wrap gap-8 mt-16" style="justify-content:flex-end"><button class="btn" data-act="contoh-inv">${ic('eye', 'sm')}Contoh invoice</button><button class="btn" data-act="contoh-kw">${ic('eye', 'sm')}Contoh kwitansi</button><button class="btn primary" data-act="simpan-acara">${ic('check', 'sm')}Simpan pengaturan acara</button></div></div></div>`;
    };
    const nilaiAcara = () => {
      const v = {}; $$('[data-ac]', isi).forEach((i) => { v[i.dataset.ac] = i.value.trim(); });
      v.ACARA_KODE = (v.ACARA_KODE || 'MRP').toUpperCase();
      v.ACARA_VARIAN_AKTIF = $('#ac-var', isi).checked;
      v.ACARA_BANK = { bank: $('#bk-b', isi).value.trim(), atasNama: $('#bk-n', isi).value.trim(), noRek: $('#bk-r', isi).value.trim() };
      v.ACARA_KETENTUAN = $('#ac-ket', isi).value.split('\n').map((x) => x.trim()).filter(Boolean);
      return v;
    };
    const cfgContoh = () => { const v = nilaiAcara(), a = Store.app || {}; return { appNama: a.nama, tagline: a.tagline, kota: a.kota, alamat: v.KONTAK_ALAMAT, motto: v.ACARA_MOTTO, wa: v.KONTAK_WA, tiktok: v.KONTAK_TIKTOK, bank: v.ACARA_BANK, ketentuan: v.ACARA_KETENTUAN, ttdNama: v.ACARA_TTD_NAMA, ttdJabatan: v.ACARA_TTD_JABATAN, terimaKasihInv: v.ACARA_TERIMA_KASIH_INV, terimaKasihKw: v.ACARA_TERIMA_KASIH_KW }; };
    const acaraContoh = () => { const v = nilaiAcara(), dp = num(v.ACARA_DP_PERSEN) || 60, t = hariIni(); const a = { id: 'CONTOH', noInvoice: 'INV/' + v.ACARA_KODE + '/001/' + t.slice(0, 4), tanggalInvoice: t, jatuhTempo: addDays(t, 13), customer: 'Kak Issah', noHp: '', namaAcara: 'Wedding / Event', tanggalAcara: addDays(t, 14), lokasi: 'Gedung Aula Paraduta Kodim Berau', items: [{ idPaket: 'PKT-01', nama: 'Package 1', qty: 1, harga: 1500000, total: 1500000 }], subtotal: 1500000, biayaTambahan: 0, ketBiayaTambahan: '', total: 1500000, dpPersen: dp, dpNominal: Math.round(1500000 * dp / 100), varian: [], bayar: [], dibayar: 0 }; a.sisa = a.total; a.status = 'BELUM BAYAR'; return a; };
    /* ---------- data & sistem ---------- */
    /* ---------- keuangan & MOU (v2.1) ---------- */
    const btBaris = (b) => `<div class="row wrap li" data-bt><input class="input grow" data-f="nama" value="${esc(b.nama)}" placeholder="mis. Sewa Tempat" aria-label="Nama biaya tetap" style="min-width:160px"><div class="input-rp" style="width:160px"><span>Rp</span><input class="input rpi" data-f="nominal" inputmode="numeric" value="${b.nominal ? fmtNum(b.nominal) : ''}" placeholder="0" aria-label="Nominal"></div><select class="input" data-f="lini" style="width:160px" aria-label="Lini">${[LINI_SEDUH, LINI_ICE].map((l) => `<option ${l === liniDari(b.lini) ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn ghost icon-only sm" data-hapus-bt aria-label="Hapus">${ic('trash', 'sm')}</button></div>`;
    const tabKeuangan = () => {
      const mS = J('MOU_SEDUH') || { danaAset: 10, owner1: 60, owner2: 40 }, mI = J('MOU_ICE') || { danaAset: 10, owner1: 60, owner2: 40 }, bt = J('BIAYA_TETAP') || [];
      const o1 = N().OWNER_1_NAMA || 'Owner 1', o2 = N().OWNER_2_NAMA || 'Owner 2';
      const mouHTML = (p, m, nama, warna) => `<div class="inset"><div class="row gap-8 mb-8"><i class="lini-dot ${warna}"></i><b>${nama}</b></div><div class="mou-grid">
          <label class="mou-row" for="${p}-d"><span class="grow"><b class="small">Dana Aset</b><span class="xs muted">% dari laba bersih</span></span><span class="mou-in"><input class="input" type="number" min="0" max="100" step="0.5" id="${p}-d" value="${m.danaAset}"><i>%</i></span></label>
          <label class="mou-row" for="${p}-1"><span class="grow"><b class="small" data-o1>${esc(o1)}</b><span class="xs muted">% dari sisa laba</span></span><span class="mou-in"><input class="input" type="number" min="0" max="100" step="0.5" id="${p}-1" value="${m.owner1}"><i>%</i></span></label>
          <label class="mou-row" for="${p}-2"><span class="grow"><b class="small" data-o2>${esc(o2)}</b><span class="xs muted">% dari sisa laba</span></span><span class="mou-in"><input class="input" type="number" min="0" max="100" step="0.5" id="${p}-2" value="${m.owner2}"><i>%</i></span></label></div>
          <div class="xs muted mt-4" id="${p}-ket"></div></div>`;
      isi.innerHTML = `<div class="stack">
        <div class="card"><div class="card-head"><div><h2>MOU bagi hasil per lini</h2><div class="sub">Dipakai saat Tutup buku bulanan. Dana Aset diambil dulu dari laba bersih; sisanya dibagi kedua owner (jumlah keduanya harus 100%).</div></div></div>
          <div class="form-grid mb-12"><div class="field"><label>Nama Owner 1</label><input class="input" id="mo-1" value="${esc(o1)}"></div><div class="field"><label>Nama Owner 2</label><input class="input" id="mo-2" value="${esc(o2)}"></div></div>
          <div class="grid g-2">${mouHTML('ms', mS, 'Seduh Hangat', '')}${mouHTML('mi', mI, 'Varian Ice', 'ice')}</div></div>
        <div class="card"><div class="card-head"><div><h2>Biaya tetap bulanan</h2><div class="sub">Dipotong saat tutup buku bila belum dicatat di Biaya Operasional harian bulan itu (ada pilihan centang di layar tutup buku).</div></div><button class="btn sm" data-act="bt-tambah">${ic('plus', 'sm')}Biaya tetap</button></div>
          <div id="bt">${bt.map(btBaris).join('')}</div></div>
        <div class="card"><div class="row wrap gap-8"><span class="icon-box s">${ic('shield', 'sm')}</span><div class="grow small muted">Saldo awal kas, Approver Dana Aset, dan tutup buku: <a href="#/pengaturan?tab=operasional">Operasional</a> · <a href="#/pengguna">Pengguna & PIN</a> · <a href="#/tutupbuku">Tutup buku bulanan</a>.</div></div>
          ${tombolSimpan('simpan-mou', 'Simpan MOU & biaya tetap')}</div></div>`;
      const ket = (p) => { const d = num($('#' + p + '-d', isi).value), a1 = num($('#' + p + '-1', isi).value), a2 = num($('#' + p + '-2', isi).value); const e = $('#' + p + '-ket', isi); const ok = Math.round((a1 + a2) * 100) === 10000; e.innerHTML = ok ? `Contoh laba Rp 1.000.000 → Dana Aset ${rp(Math.round(1e6 * d / 100))} · ${esc($('#mo-1', isi).value)} ${rp(Math.round((1e6 - Math.round(1e6 * d / 100)) * a1 / 100))} · ${esc($('#mo-2', isi).value)} ${rp(1e6 - Math.round(1e6 * d / 100) - Math.round((1e6 - Math.round(1e6 * d / 100)) * a1 / 100))}` : `<span class="bad">Owner 1 + Owner 2 = ${fmtNum(a1 + a2, 1)}% (harus 100%)</span>`; };
      ['ms', 'mi'].forEach((p) => { ket(p); ['-d', '-1', '-2'].forEach((s) => $('#' + p + s, isi).addEventListener('input', () => ket(p))); });
      ['mo-1', 'mo-2'].forEach((id, i) => $('#' + id, isi).addEventListener('input', (e) => { $$(i ? '[data-o2]' : '[data-o1]', isi).forEach((x) => { x.textContent = e.target.value; }); ket('ms'); ket('mi'); }));
      const btBox = $('#bt', isi);
      btBox.addEventListener('input', (e) => { if (e.target.matches('.rpi')) angkaRp(e.target, 'Nominal'); });
      btBox.addEventListener('click', (e) => { const h = e.target.closest('[data-hapus-bt]'); if (h) h.closest('[data-bt]').remove(); });
    };
    const laporanSinkron = (d, dryRun) => `<div class="notice ${dryRun ? 'info' : 'success'}">${ic(dryRun ? 'eye' : 'check-c')}<div class="grow small"><b>${dryRun ? 'Pratinjau — belum ada yang diubah.' : 'Data resmi terpasang.'}</b>
      <div class="mt-4">Menu: tambah ${d.menuTambah.length}${d.menuTambah.length ? ' (' + esc(d.menuTambah.join(', ')) + ')' : ''} · perbarui ${d.menuUbah.length} · hapus ${d.menuHapus.length}${d.menuHapus.length ? ' (' + esc(d.menuHapus.join(', ')) + ')' : ''}</div>
      <div>Aset: tambah ${d.asetTambah} · perbarui ${d.asetUbah} · ditandai dihapus ${d.asetHapus.length}${d.totalAsetLama ? ' (nilai ' + rp(d.totalAsetLama) + ')' : ''} · total aset resmi <b>${rp(d.totalAsetResmi)}</b></div>
      ${d.asetHapus.length ? `<details class="mt-4"><summary class="xs">Lihat aset lama yang diganti</summary><div class="xs muted">${esc(d.asetHapus.join(' · '))}</div></details>` : ''}</div></div>`;
    const tabData = () => {
      isi.innerHTML = `<div class="stack">
        <div class="card"><div class="card-head"><div><h2>Status sistem</h2><div class="sub">Server, cache, dan isi database</div></div><button class="btn sm" data-act="sys">${ic('refresh', 'sm')}Periksa</button></div><div id="sys">${sys ? '' : '<div class="skel h-120"></div>'}</div></div>
        <div class="card"><div class="card-head"><div><h2>Sinkron data resmi</h2><div class="sub">Pasang 14 menu resmi Seduh Hangat + Rempah Request / Custom, hapus 4 menu lama dari Master Menu, dan ganti aset contoh dengan 62 aset inventaris riil (total Rp 15.199.929). Aman diulang.</div></div></div>
          <p class="xs muted">Riwayat penjualan menu yang dihapus tetap tersimpan & terbaca di laporan. Aset dari nota belanja tidak disentuh. Aset lama ditandai "dihapus" (bisa dipulihkan dari halaman Aset).</p>
          <div class="row mt-12 gap-8"><button class="btn" data-act="sinkron-pindai">${ic('eye', 'sm')}Pratinjau</button><button class="btn primary" data-act="sinkron-jalan">${ic('refresh', 'sm')}Pasang data resmi</button></div><div id="sk-hasil" class="mt-12"></div></div>
        <div class="card"><div class="card-head"><div><h2>Impor dari spreadsheet lain</h2><div class="sub">Untuk memasukkan buku lama. Sumber hanya dibaca dan impor aman diulang (tidak dobel).</div></div></div>
          <div class="field"><label>URL atau ID Google Sheets sumber</label><input class="input" id="im-src" placeholder="https://docs.google.com/spreadsheets/d/…"></div>
          <div class="perm-grid mt-12">${IMPOR_SHEET.map((s) => `<label class="check" style="background:var(--c-inset)"><input type="checkbox" data-im="${s}" checked><span class="small">${s}</span></label>`).join('')}</div>
          <label class="check mt-8"><input type="checkbox" id="im-timpa"><div><b class="small">Timpa data master yang sudah ada</b><div class="xs muted">Hanya menu, aset, dan paket acara. Transaksi tidak pernah ditimpa.</div></div></label>
          <p class="xs muted mt-8">Nama sheet & judul kolom sumber harus sama dengan database aplikasi. Sheet Pengguna tidak diimpor.</p>
          <div class="row mt-12 gap-8"><button class="btn" data-act="im-pindai">${ic('eye', 'sm')}Pratinjau impor</button><button class="btn primary" data-act="im-jalan">${ic('upload', 'sm')}Jalankan impor</button></div><div id="im-hasil" class="mt-12"></div></div>
        <div class="card"><div class="card-head"><div><h2>Riwayat aktivitas</h2><div class="sub">Semua aksi penting tercatat (tanpa PIN atau rahasia)</div></div><div class="row gap-8"><div class="search" style="min-width:190px">${ic('search')}<input class="input" id="au-q" placeholder="Cari aksi / nama…"></div><button class="btn sm" data-act="au-unduh">${ic('eye', 'sm')}Pratinjau & unduh</button></div></div><div id="audit"><div class="skel h-120"></div></div></div>
        <div class="card" style="border-color:color-mix(in srgb,var(--c-danger) 35%,var(--c-border))"><div class="card-head"><div><h2 class="bad">Mulai data riil</h2><div class="sub">Kosongkan data contoh (penjualan, biaya, belanja, libur, pesanan acara, rekap, tutup buku, Dana Aset, menu Ice contoh) lalu mulai pembukuan sungguhan.</div></div>${cfg.demo ? '<span class="badge warning">Data contoh aktif</span>' : '<span class="badge success">Data riil</span>'}</div>
          <div class="form-grid"><div class="field"><label>Saldo riil Kas Seduh Hangat</label><div class="input-rp"><span>Rp</span><input class="input" id="mr-s" inputmode="numeric" placeholder="0"></div></div><div class="field"><label>Saldo riil Kas Varian Ice</label><div class="input-rp"><span>Rp</span><input class="input" id="mr-si" inputmode="numeric" placeholder="0"></div></div><div class="field"><label>Tanggal mulai</label><input class="input" type="date" id="mr-t" value="${hariIni()}" max="${hariIni()}"></div></div>
          <label class="check mt-8"><input type="checkbox" id="mr-as"><span class="small">Hapus semua data aset contoh</span></label><label class="check"><input type="checkbox" id="mr-k"><span class="small">Nonaktifkan akun contoh (Admin, Staff & owner kedua demo)</span></label>
          <div class="notice danger mt-12">${ic('alert')}<div class="small">Tidak dapat dibatalkan. Pengguna lain wajib mengganti PIN saat masuk berikutnya. Unduh laporan yang diperlukan terlebih dahulu.</div></div>
          <div class="row mt-12" style="justify-content:flex-end"><button class="btn danger" data-act="mulai-riil">${ic('database', 'sm')}Kosongkan data contoh</button></div></div>
      </div>`;
      $('#mr-s', isi).addEventListener('input', (e) => angkaRp(e.target, 'Saldo')); $('#mr-si', isi).addEventListener('input', (e) => angkaRp(e.target, 'Saldo'));
      muatSys(); muatAudit('');
      $('#au-q', isi).addEventListener('input', debounce((e) => muatAudit(e.target.value), 350));
    };
    const muatSys = async (force) => {
      const box = $('#sys', isi); if (!box) return;
      if (!sys || force) { const r = await API.call('sistem.status', {}).catch((e) => ({ success: false, message: e.message })); if (!r.success) { box.innerHTML = kosongHTML(r.message, 'alert'); return; } sys = r.data; }
      const b = sys.baris;
      box.innerHTML = `${sys.docEngineLama ? `<div class="notice danger mb-12">${ic('alert')}<div class="small"><b>Berkas DocEngine.gs versi lama masih ada di proyek Apps Script.</b> Hapus berkas itu lalu deploy ulang (lihat PANDUAN-INSTALASI).</div></div>` : ''}
        <div class="grid g-4 kpis">${[['Versi server', sys.versi + (sys.versi !== VERSI_APP ? ' · tampilan ' + VERSI_APP : '')], ['Cache server', sys.cacheHangat ? 'Hangat' : 'Dingin'], ['Pemanas otomatis', sys.keepWarm === 'off' ? 'Mati' : 'Aktif'], ['Script Properties', sys.propsKB + ' KB']].map((x) => `<div class="inset"><div class="xs muted">${x[0]}</div><b>${esc(x[1])}</b></div>`).join('')}</div>
        <div class="table-wrap mt-12" style="max-height:260px"><table class="tbl"><thead><tr><th>Sheet</th><th class="r">Baris</th></tr></thead><tbody>${Object.keys(b).map((k) => `<tr><td>${esc(k)}</td><td class="r">${fmtNum(b[k])}</td></tr>`).join('')}</tbody></table></div>
        <div class="row wrap gap-8 mt-12"><a class="btn sm" href="${esc(sys.spreadsheetUrl)}" target="_blank" rel="noopener">${ic('ext', 'sm')}Buka spreadsheet</a>${sys.folderUrl ? `<a class="btn sm" href="${esc(sys.folderUrl)}" target="_blank" rel="noopener">${ic('ext', 'sm')}Folder Drive</a>` : ''}<span class="badge ${sys.rahasia.sessionSecret ? 'success' : 'danger'} plain">Kunci sesi ${sys.rahasia.sessionSecret ? 'ada' : 'belum ada'}</span><span class="badge ${sys.rahasia.googleClientId ? 'success' : ''} plain">Google Client ID ${sys.rahasia.googleClientId ? 'ada' : 'belum diisi'}</span><span class="xs muted">Pemanasan terakhir: ${sys.warmTerakhir ? esc(relatif(sys.warmTerakhir.at)) : '—'}</span></div>`;
    };
    const muatAudit = async (qq) => {
      const r = await API.call('audit.list', { q: qq, limit: 100 }).catch((e) => ({ success: false, message: e.message })); const box = $('#audit', isi); if (!box) return;
      auditRows = r.success ? r.data.rows : [];
      box.innerHTML = r.success ? (auditRows.length ? `<div class="table-wrap" style="max-height:380px"><table class="tbl cards"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>${auditRows.map((a) => `<tr><td data-l="Waktu" class="main-cell"><span class="tnum small">${esc(tgl(a.waktu, 'd MMM yyyy HH:mm'))}</span></td><td data-l="Pengguna">${esc(a.nama)}</td><td data-l="Aksi"><span class="badge plain ${/GAGAL|DITOLAK|HAPUS|BATAL|BUKA|KOREKSI|TERKUNCI/.test(a.aksi) ? 'danger' : ''}">${esc(labelAksi(a.aksi))}</span></td><td data-l="Detail" class="small muted" style="white-space:normal">${esc(a.entitas)} · ${esc(a.detail)}</td></tr>`).join('')}</tbody></table></div>` : kosongHTML('Tidak ada catatan.', 'history')) : kosongHTML(r.message, 'alert');
    };
    const laporanImpor = (d) => `<div class="inset"><div class="strong small">${d.dryRun ? 'Pratinjau (belum ada yang ditulis)' : 'Hasil impor'} · ${esc(d.sumber.nama)}</div><div class="table-wrap mt-8"><table class="tbl"><thead><tr><th>Sheet</th><th class="r">Di sumber</th><th class="r">Ditambah</th><th class="r">Diperbarui</th><th class="r">Dilewati</th></tr></thead><tbody>${Object.keys(d.laporan).map((k) => { const x = d.laporan[k]; return `<tr><td>${esc(k)}${x.catatan ? `<div class="xs muted">${esc(x.catatan)}</div>` : ''}</td><td class="r">${x.sumber}</td><td class="r ok">${x.ditambah}</td><td class="r">${x.diperbarui}</td><td class="r muted">${x.dilewati}</td></tr>`; }).join('')}</tbody></table></div>${d.peringatan.length ? `<ul class="small warn mt-8">${d.peringatan.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div>`;
    const gambar = () => { $$('#tabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.tab === tab)); ({ identitas: tabIdentitas, tampilan: tabTampilan, login: tabLogin, peran: tabPeran, operasional: tabOperasional, keuangan: tabKeuangan, penjualan: tabPenjualan, biaya: tabBiaya, acara: tabAcara, data: tabData })[tab](); };

    el.addEventListener('input', (e) => { if (e.target.matches('[data-kb] [data-f=acuan], [data-tc] [data-f=nominal]')) angkaRp(e.target, 'Nominal'); });
    el.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-tab]'); if (t) { if (tab === 'tampilan') terapkanTema(Store.app); tab = t.dataset.tab; tema = null; history.replaceState(null, '', '#/pengaturan?tab=' + tab); gambar(); if (innerWidth < 900) isi.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const pr = e.target.closest('[data-preset]'); if (pr) { tema = Object.assign({}, tema, PRESET_TEMA[+pr.dataset.preset].t); tabTampilan(); terapkanTema(Object.assign({}, Store.app, { tema, fontJudul: $('#fj', isi).value, fontIsi: $('#fi', isi).value })); return; }
      const sl = e.target.closest('[data-salin]'); if (sl) { try { await navigator.clipboard.writeText(sl.dataset.salin); toast('Disalin: ' + sl.dataset.salin, 'success'); } catch (x) { toast('Salin manual: ' + sl.dataset.salin, 'info'); } return; }
      const hc = e.target.closest('[data-hapus-chip]'); if (hc) { hc.closest('.chip').remove(); return; }
      const tcp = e.target.closest('[data-tambah-chip]'); if (tcp) { const card = tcp.closest('[data-list]'), inp = $('[data-baru]', card), v = inp.value.trim(); if (!v) return; if ($$('[data-chips] .chip', card).some((c) => c.textContent.trim().toLowerCase() === v.toLowerCase())) return toast(v + ' sudah ada.', 'warning'); $('[data-chips]', card).insertAdjacentHTML('beforeend', `<span class="chip" style="cursor:default">${esc(v)}<button class="link-btn" data-hapus-chip aria-label="Hapus ${esc(v)}">${ic('x', 'sm')}</button></span>`); inp.value = ''; return; }
      const hi = e.target.closest('[data-hapus-item]'); if (hi) { const card = hi.closest('[data-dt]'); if ($$('[data-item]', card).length <= 1) return toast('Minimal satu pilihan.', 'warning'); hi.closest('[data-item]').remove(); return; }
      const ti = e.target.closest('[data-tambah-item]'); if (ti) { const card = ti.closest('[data-dt]'), inp = $('[data-baru]', card), v = inp.value.trim(); if (!v) return; if ($$('[data-v]', card).some((c) => c.value.toLowerCase() === v.toLowerCase())) return toast(v + ' sudah ada.', 'warning'); $('[data-items]', card).insertAdjacentHTML('beforeend', `<div class="row li gap-8" data-item><span class="grow small strong">${esc(v)}</span><label class="check small"><input type="checkbox" data-tampil checked><span>Tampil</span></label><button class="btn ghost icon-only sm" data-hapus-item aria-label="Hapus ${esc(v)}">${ic('trash', 'sm')}</button><input type="hidden" data-v value="${esc(v)}"></div>`); inp.value = ''; return; }
      const hl = e.target.closest('[data-hapus-li]'); if (hl) { hl.closest('.li').remove(); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'simpan-id') { const nilai = {}; $$('[data-k]', isi).forEach((i) => { nilai[i.dataset.k] = i.value.trim(); }); if (!nilai.APP_NAMA) return toast('Nama usaha wajib diisi.', 'warning'); simpan(nilai, 'Menyimpan identitas…', a); }
      if (act === 'logo-reset') { if (await simpan({ LOGO_URL: '' }, 'Menyimpan…', a)) tabIdentitas(); }
      if (act === 'tema-reset') { tema = Object.assign({}, temaEfektif(J('TEMA'))); terapkanTema(Store.app); tabTampilan(); }
      if (act === 'simpan-tema') { if (await simpan({ TEMA: Object.assign({}, tema, { gaya: 3 }), FONT_JUDUL: $('#fj', isi).value, FONT_ISI: $('#fi', isi).value }, 'Menerapkan tampilan…', a)) { cfg.fontJudul = $('#fj', isi).value; cfg.fontIsi = $('#fi', isi).value; } }
      if (act === 'simpan-login' || act === 'cid-hapus') {
        const d = { loginPin: $('#lg-pin', isi).checked, loginGoogle: $('#lg-g', isi).checked, clientId: act === 'cid-hapus' ? '__HAPUS__' : $('#lg-cid', isi).value.trim() };
        if (act === 'cid-hapus') { if (!(await konfirmasi({ title: 'Hapus Google Client ID?', text: 'Masuk dengan Google otomatis dimatikan.', ok: 'Hapus', danger: true }))) return; d.loginGoogle = false; d.loginPin = true; }
        if (!d.loginPin && !d.loginGoogle) return toast('Minimal satu cara masuk harus aktif.', 'warning');
        if (d.clientId && d.clientId !== '__HAPUS__' && !/\.apps\.googleusercontent\.com$/.test(d.clientId)) return toast('Client ID harus berakhiran .apps.googleusercontent.com', 'warning');
        const r = await tulis('login.simpan', d, { btn: a, teks: 'Menyimpan cara masuk…', pinSub: 'Mengubah cara masuk perlu PIN Anda.' });
        if (r.success) { Object.assign(cfg.login, { pin: r.data.pin, google: r.data.google, clientIdAda: r.data.clientIdAda, clientIdSamar: r.data.clientIdSamar }); Cache.hapus && Cache.hapus(Cache.key('publik.boot', {})); tabLogin(); }
      }
      if (act === 'simpan-pin') {
        const v = (id) => Math.round(num($('#' + id, isi).value));
        const baru = { panjang: v('ap-pj'), maksGagal: v('ap-mg'), kunciMenit: v('ap-km'), sesiJam: v('ap-sj'), kunciOtomatisMenit: v('ap-ko'), masaBerlakuHari: v('ap-mb'), tolakLemah: $('#ap-tl', isi).checked, aksi: $$('[data-aksi]:checked', isi).map((c) => c.dataset.aksi) };
        const batas = [['panjang', 4, 8, 'Panjang PIN'], ['maksGagal', 3, 10, 'Batas salah PIN'], ['kunciMenit', 1, 1440, 'Lama dikunci'], ['sesiJam', 1, 72, 'Lama sesi'], ['kunciOtomatisMenit', 0, 240, 'Kunci layar otomatis'], ['masaBerlakuHari', 0, 365, 'Masa berlaku PIN']];
        const salah = batas.find((b) => !(baru[b[0]] >= b[1] && baru[b[0]] <= b[2])); if (salah) return toast(salah[3] + ' harus ' + salah[1] + '–' + salah[2] + '.', 'warning');
        if (await simpan({ ATURAN_PIN: baru }, 'Menyimpan aturan PIN…', a)) cfg.aturanPin = baru;
      }
      if (act === 'perm-default') { $$('[data-perm]', isi).forEach((c) => { c.checked = cfg.permAdminDefault.includes(c.dataset.perm) && !c.disabled; }); toast('Kembali ke bawaan. Tekan Simpan untuk menerapkan.', 'info'); }
      if (act === 'simpan-peran') {
        const perm = $$('[data-perm]:checked', isi).map((c) => c.dataset.perm), atA = {}, atS = {};
        $$('[data-ata]', isi).forEach((c) => { atA[c.dataset.ata] = c.checked; }); $$('[data-ats]', isi).forEach((c) => { atS[c.dataset.ats] = c.checked; });
        const uang = cfg.modul.filter((m) => m.uang).map((m) => m.k);
        if (perm.some((p) => uang.includes(p)) && !atA.lihatKeuangan) toast('Halaman keuangan yang dicentang baru terbuka untuk Admin bila "lihat data keuangan" diaktifkan.', 'info');
        simpan({ PERM_ADMIN: perm, ATURAN_ADMIN: atA, ATURAN_STAFF: atS }, 'Menyimpan hak akses…', a);
      }
      if (act === 'simpan-batas') { const h = Math.round(num($('#o-bh', isi).value)); if (!(h >= 0 && h <= 60)) return toast('Batas pencatatan 0–60 hari.', 'warning'); simpan({ BATAS_CATAT_AKTIF: $('#o-ba', isi).checked, BATAS_CATAT_HARI: String(h) }, 'Menyimpan batas pencatatan…', a); }
      if (act === 'simpan-op') { const t2 = Math.round(num($('#o-t', isi).value)); if (!(t2 >= 1)) return toast('Target cup minimal 1.', 'warning'); simpan({ TARGET_CUP: String(t2), PLAFON_BIAYA: String(parseRp($('#o-p', isi).value)), JAM_BUKA: $('#o-b', isi).value, JAM_TUTUP: $('#o-c', isi).value }, 'Menyimpan operasional…', a); }
      if (act === 'simpan-kas') { if (!(await konfirmasi({ title: 'Simpan pengaturan buku kas?', text: 'Seluruh rantai saldo kedua buku kas dihitung ulang dari awal. Laba tidak berubah.', ok: 'Simpan' }))) return; simpan({ SALDO_AWAL_PERTAMA: String(parseRp($('#o-s', isi).value)), SALDO_AWAL_ICE: String(parseRp($('#o-si', isi).value)), TANGGAL_MULAI: $('#o-m', isi).value, ALAT_KURANGI_SALDO: $('#o-al', isi).checked }, 'Menghitung ulang saldo…', a); }
      if (act === 'bt-tambah') { $('#bt', isi).insertAdjacentHTML('beforeend', btBaris({ nama: '', nominal: 0, lini: LINI_SEDUH })); $$('#bt [data-f=nama]', isi).pop().focus(); }
      if (act === 'simpan-mou') {
        const ang = (id) => Number(String($('#' + id, isi).value).replace(',', '.'));
        const mou = (p) => ({ danaAset: ang(p + '-d'), owner1: ang(p + '-1'), owner2: ang(p + '-2') });
        const S = mou('ms'), I = mou('mi');
        for (const [nm, m] of [['Seduh Hangat', S], ['Varian Ice', I]]) { if ([m.danaAset, m.owner1, m.owner2].some((v) => !(v >= 0 && v <= 100))) return toast('Persentase MOU ' + nm + ' harus 0–100.', 'warning'); if (Math.round((m.owner1 + m.owner2) * 100) !== 10000) return toast('MOU ' + nm + ': Owner 1 + Owner 2 harus 100% (sekarang ' + fmtNum(m.owner1 + m.owner2, 1) + '%).', 'warning'); }
        const o1 = $('#mo-1', isi).value.trim(), o2 = $('#mo-2', isi).value.trim(); if (!o1 || !o2) return toast('Nama kedua owner wajib diisi.', 'warning');
        const bt = $$('#bt [data-bt]', isi).map((r) => ({ nama: $('[data-f=nama]', r).value.trim(), nominal: parseRp($('[data-f=nominal]', r).value), lini: $('[data-f=lini]', r).value })).filter((b) => b.nama);
        if (bt.some((b) => !(b.nominal > 0))) return toast('Nominal biaya tetap harus lebih dari 0.', 'warning');
        if (await simpan({ MOU_SEDUH: S, MOU_ICE: I, OWNER_1_NAMA: o1, OWNER_2_NAMA: o2, BIAYA_TETAP: bt }, 'Menyimpan MOU & biaya tetap…', a)) tabKeuangan();
      }
      if (act === 'sinkron-pindai' || act === 'sinkron-jalan') {
        const dryRun = act === 'sinkron-pindai';
        if (!dryRun && !(await konfirmasi({ title: 'Pasang data resmi?', text: 'Menu resmi diperbarui, 4 menu lama dihapus dari Master Menu (riwayat penjualan tetap terbaca), dan aset contoh lama diganti 62 aset inventaris riil. Perlu PIN.', ok: 'Pasang data resmi' }))) return;
        const r = await tulis('data.sinkronResmi', { dryRun }, { btn: a, teks: dryRun ? 'Membaca data…' : 'Memasang data resmi…', toast: !dryRun, pinSub: 'Sinkron data resmi wajib PIN.' });
        if (r.success) { $('#sk-hasil', isi).innerHTML = laporanSinkron(r.data, dryRun); if (!dryRun) { Cache.basi(); App.segarkanBoot(); } }
      }
      if (act === 'simpan-jual') {
        const nilai = {};
        $$('[data-dt]', isi).forEach((card) => { const k = card.dataset.dt; nilai[k] = $$('[data-item]', card).map((r) => $('[data-v]', r).value); nilai[card.dataset.sembunyi] = $$('[data-item]', card).filter((r) => !$('[data-tampil]', r).checked).map((r) => $('[data-v]', r).value); nilai[card.dataset.aktif] = $('#sw-' + k, card).checked; if (nilai[card.dataset.sembunyi].length >= nilai[k].length) nilai._salah = (k === 'METODE_BAYAR' ? 'Metode bayar' : 'Jenis pesanan') + ': minimal satu pilihan harus tampil.'; });
        if (nilai._salah) return toast(nilai._salah, 'warning');
        simpan(nilai, 'Menyimpan metode & jenis…', a);
      }
      if (act === 'kb-tambah') { $('#kb', isi).insertAdjacentHTML('beforeend', kbBaris({ nama: '', acuan: 0 })); $$('#kb [data-f=nama]', isi).pop().focus(); }
      if (act === 'tc-tambah') { $('#tc', isi).insertAdjacentHTML('beforeend', tcBaris({}, $$('#kb [data-f=nama]', isi).map((i) => i.value.trim()).filter(Boolean))); }
      if (act === 'simpan-kat') {
        const kb = $$('#kb [data-kb]', isi).map((r) => ({ nama: $('[data-f=nama]', r).value.trim(), acuan: parseRp($('[data-f=acuan]', r).value), ikon: ikonBiaya($('[data-f=nama]', r).value) })).filter((x) => x.nama);
        if (!kb.length) return toast('Minimal satu kategori biaya.', 'warning');
        if (new Set(kb.map((x) => x.nama.toLowerCase())).size !== kb.length) return toast('Ada nama kategori biaya yang sama.', 'warning');
        const tc = $$('#tc [data-tc]', isi).map((r) => ({ label: $('[data-f=label]', r).value.trim(), kategori: $('[data-f=kategori]', r).value, nominal: parseRp($('[data-f=nominal]', r).value), ket: $('[data-f=ket]', r).value.trim() })).filter((x) => x.label && x.nominal > 0);
        const nilai = { KATEGORI_BIAYA: kb, TOMBOL_CEPAT_BIAYA: tc };
        let kosong = '';
        $$('[data-list]', isi).forEach((c) => { nilai[c.dataset.list] = $$('[data-chips] .chip', c).map((x) => x.textContent.trim()); if (!nilai[c.dataset.list].length) kosong = kosong || $('h3', c).textContent; });
        if (kosong) return toast(kosong + ' minimal berisi satu pilihan.', 'warning');
        if (await simpan(nilai, 'Menyimpan kategori…', a)) tabBiaya();
      }
      if (act === 'simpan-acara') {
        const v = nilaiAcara();
        if (!/^[A-Z0-9]{1,8}$/.test(v.ACARA_KODE)) return toast('Kode nomor dokumen 1–8 huruf/angka, mis. MRP.', 'warning');
        const dp = Number(String(v.ACARA_DP_PERSEN).replace(',', '.')); if (!(dp >= 0 && dp <= 100)) return toast('DP harus 0–100%.', 'warning');
        const jt = Math.round(num(v.ACARA_JATUH_TEMPO_HARI)); if (!(jt >= 0 && jt <= 60)) return toast('Jatuh tempo 0–60 hari.', 'warning');
        v.ACARA_DP_PERSEN = String(dp); v.ACARA_JATUH_TEMPO_HARI = String(jt);
        simpan(v, 'Menyimpan pengaturan acara…', a);
      }
      if (act === 'contoh-inv') tampilPDF(() => Dok.invoice(acaraContoh(), cfgContoh(), [{ id: 'PKT-01', nama: 'Package 1', harga: 1500000, isi: ['Stand Booth', 'Peralatan & 1 Crew', '50 Cup (Free 10 Cup)', 'Free Request All Varian Menu 10 Cup'], aktif: true }, { id: 'PKT-02', nama: 'Package 2', harga: 2500000, isi: [], aktif: true }]), 'Contoh-Invoice.pdf', 'Contoh invoice', 'Data contoh — memakai isian di halaman ini', a);
      if (act === 'contoh-kw') { const ac = acaraContoh(), b = { id: 'B1', noKwitansi: 'KWT/' + nilaiAcara().ACARA_KODE + '/001/' + hariIni().slice(0, 4), tanggal: hariIni(), jenis: 'DP', nominal: ac.dpNominal, metode: 'Transfer', untuk: 'DP pembayaran konsumsi ' + ((Store.app || {}).nama || '') + ' untuk acara pernikahan', batal: false }; ac.bayar = [b]; tampilPDF(() => Dok.kwitansi(b, ac, cfgContoh()), 'Contoh-Kwitansi.pdf', 'Contoh kwitansi', 'Data contoh — memakai isian di halaman ini', a); }
      if (act === 'sys') muatSys(true);
      if (act === 'au-unduh') unduhPDF('Riwayat-Aktivitas-' + hariIni(), 'Riwayat aktivitas', [{ k: 'waktu', l: 'Waktu' }, { k: 'nama', l: 'Pengguna' }, { k: 'aksiL', l: 'Aksi' }, { k: 'entitas', l: 'Data' }, { k: 'detail', l: 'Detail' }], auditRows.map((x) => Object.assign({}, x, { aksiL: labelAksi(x.aksi) })), [], { landscape: true });
      if (act === 'im-pindai' || act === 'im-jalan') {
        const src = $('#im-src', isi).value.trim(); if (!src) return toast('Tempel URL spreadsheet sumber.', 'warning');
        const sheets = $$('[data-im]:checked', isi).map((c) => c.dataset.im); if (!sheets.length) return toast('Pilih minimal satu sheet.', 'warning');
        const dryRun = act === 'im-pindai';
        if (!dryRun && !(await konfirmasi({ title: 'Jalankan impor?', text: 'Data dari sumber ditambahkan ke database. Data yang sudah ada tidak digandakan. Sebaiknya lihat Pratinjau impor dulu.', ok: 'Jalankan impor' }))) return;
        a.classList.add('busy'); Loader.show(dryRun ? 'Membaca sumber…' : 'Mengimpor data…', 'Membaca spreadsheet sumber');
        const r = await API.call('import.jalankan', { sumber: src, sheets, dryRun, timpa: $('#im-timpa', isi).checked }).catch((e2) => ({ success: false, message: e2.message }));
        a.classList.remove('busy'); Loader.hide();
        if (r.success) { toast(r.message, 'success'); $('#im-hasil', isi).innerHTML = laporanImpor(r.data); if (!dryRun) { Cache.basi(); App.segarkanBoot(); } } else toast(r.message, 'error');
      }
      if (act === 'mulai-riil') {
        if (!(await konfirmasi({ title: 'Kosongkan data contoh?', text: 'Semua penjualan, biaya, belanja, libur, pesanan acara, dan rekap contoh dihapus permanen.', ok: 'Ya, lanjutkan', danger: true }))) return;
        const pin = await mintaPin({ title: 'Konfirmasi PIN Superadmin', sub: 'Tindakan ini tidak dapat dibatalkan' }); if (!pin) return;
        const r = await tulis('data.mulaiRiil', { pin, saldoAwal: parseRp($('#mr-s', isi).value), saldoAwalIce: parseRp($('#mr-si', isi).value), tanggalMulai: $('#mr-t', isi).value, hapusAset: $('#mr-as', isi).checked, nonaktifDemo: $('#mr-k', isi).checked }, { btn: a, teks: 'Mengosongkan data contoh…', sub: 'Menyiapkan pembukuan riil', segera: true });
        if (r.success) { Cache.hapusSemua(); await App.segarkanBoot(); location.hash = '#/dashboard'; }
      }
    });
    isi.innerHTML = '<div class="skel h-200"></div>';
    API.call('pengaturan.get', {}).then((r) => {
      if (!r.success) { isi.innerHTML = `<div class="card">${kosongHTML(r.message, 'alert')}</div>`; return; }
      const d = r.data;
      cfg = { nilai: d.nilai, modul: d.modul, khususSuper: d.khususSuper || [], permStaff: d.permStaff || [], permAdminDefault: d.permAdminDefault || [], aturanInfo: d.aturanInfo || {}, aturanAdminDefault: d.aturanAdminDefault || {}, aturanStaffDefault: d.aturanStaffDefault || {}, aturanPin: d.aturanPin || {}, aturanPinAksi: d.aturanPinAksi || {}, fontJudulOpsi: d.fontJudul, fontIsiOpsi: d.fontIsi, fontJudul: d.nilai.FONT_JUDUL, fontIsi: d.nilai.FONT_ISI, demo: d.demo, login: d.login || {} };
      gambar();
    }).catch((e) => { isi.innerHTML = `<div class="card">${kosongHTML(e.message, 'alert')}</div>`; });
    return () => { if (tab === 'tampilan' && Store.app) terapkanTema(Store.app); };
  }
};
