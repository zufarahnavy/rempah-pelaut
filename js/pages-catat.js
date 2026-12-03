/* =====================================================================
   Pencatatan harian: Beranda, Catat penjualan (kartu / spreadsheet),
   Biaya operasional, Preview & closing, Kalender jualan & libur.
   Alur Staff: catat penjualan & biaya → preview → Closing & Kunci Penjualan.
   ===================================================================== */
'use strict';
function kepala({ judul = '', desc = '', acts = '', badge = '' }) {
  return `<div class="page-head"><div class="grow"><div class="row wrap gap-8"><h1>${judul}</h1>${badge}</div>${desc ? `<p class="desc">${desc}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
}
/* Kartu metrik: label kecil · angka besar · status/persentase · sparkline opsional */
function kpiHTML({ label, ikon = 'cash', cls = '', val = '', id = '', foot = '', hero = false, valCls = '', spark = null, sparkWarna = '' }) {
  const sp = spark && spark.length > 1 ? `<div class="spark">${sparkArea(spark, { warna: sparkWarna || (hero ? 'var(--c-primary-h)' : 'var(--c-primary)') })}</div>` : '';
  return `<div class="card kpi ${hero ? 'hero' : ''}"><div class="top"><span class="lbl2">${label}</span><span class="icon-box s ${cls}">${ic(ikon, 'sm')}</span></div><div class="kpi-val ${valCls}" ${id ? `id="${id}"` : ''}>${val}</div><div class="foot">${foot}</div>${sp}</div>`;
}
const ikonBiaya = (k) => /listrik/i.test(k) ? 'bolt' : /galon|air/i.test(k) ? 'drop' : /gaji|bonus/i.test(k) ? 'users1' : /konsumsi|makan/i.test(k) ? 'food' : /gas|lpg/i.test(k) ? 'flame' : 'truck';
const zona = () => (Store.app || {}).zona || 'WITA';
/* Angka rupiah dari input: hanya digit; tanda minus ditolak dengan pesan */
function angkaRp(inp, label) {
  const mentah = String(inp.value || '');
  if (/-/.test(mentah)) { toast((label || 'Nilai') + ' tidak boleh minus.', 'warning'); inp.classList.add('err'); setTimeout(() => inp.classList.remove('err'), 1200); }
  const v = Math.max(0, num(mentah.replace(/[^\d]/g, '')));
  inp.value = v ? fmtNum(v) : '';
  return v;
}
const milikSaya = (x) => (x.idUser ? x.idUser === Store.me.id : x.oleh === Store.me.nama);
const statusHari = (h) => (h.libur ? 'Libur' : h.terkunci ? 'Terkunci' : h.status === 'Dibuka' ? 'Dibuka' : h.penjualan ? 'Terbuka' : 'Belum dicatat');

/* ---------------- Tanggal kerja (dipakai bersama halaman penjualan, biaya, closing) ---------------- */
const TglKerja = {
  get(q) {
    const t = hariIni(); let v = q && /^\d{4}-\d{2}-\d{2}$/.test(q.t || '') ? q.t : sessionStorage.getItem('rp:tglKerja');
    if (!v || v > t) v = t;
    sessionStorage.setItem('rp:tglKerja', v); return v;
  },
  set(v) { sessionStorage.setItem('rp:tglKerja', v); },
  /* tanggal paling awal yang boleh dicatat pengguna ini (batas pencatatan dari Superadmin) */
  awal() {
    const o = Store.opsi || {}, b = o.batas || {}, tm = o.tanggalMulai || '';
    if (Store.sup() || (Store.aturan || {}).bebasBatasCatat || !b.aktif) return tm;
    const x = addDays(hariIni(), -(num(b.hari) || 0));
    return tm && tm > x ? tm : x;
  },
  bolehCatat(t) { const a = this.awal(); return t <= hariIni() && (!a || t >= a); },
  bar(t, { status = '', judul = '' } = {}) {
    const h = hariIni(), k = addDays(h, -1);
    return `<div class="card tgl-bar"><div class="row wrap gap-8">
      <div class="grow"><div class="xs muted">${esc(judul || 'Tanggal penjualan')}</div><div class="row wrap gap-8"><b class="tgl-big">${tgl(t, 'EEEE, d MMMM yyyy')}</b><span id="tgl-status">${status}</span></div></div>
      <div class="row gap-4 tgl-ctl"><button class="btn sm ghost icon-only" data-tg="prev" aria-label="Tanggal sebelumnya">${ic('chev-l', 'sm')}</button>
        <button class="chip ${t === h ? 'on' : ''}" data-tg="${h}">Hari ini</button><button class="chip ${t === k ? 'on' : ''}" data-tg="${k}">Kemarin</button>
        <input type="date" class="input" id="tg-pick" value="${t}" max="${h}" ${this.awal() && !Store.sup() ? `min="${this.awal()}"` : ''} aria-label="Pilih tanggal">
        <button class="btn sm ghost icon-only" data-tg="next" aria-label="Tanggal berikutnya" ${t >= h ? 'disabled' : ''}>${ic('chev-r', 'sm')}</button></div></div></div>`;
  },
  pasang(el, t, onChange) {
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-tg]'); if (!b || !el.contains(b) || b.closest('.modal')) return; let v = b.dataset.tg; if (v === 'prev') v = addDays(t, -1); if (v === 'next') v = addDays(t, 1); if (v > hariIni()) return; this.set(v); onChange(v); });
    const p = $('#tg-pick', el); if (p) p.addEventListener('change', () => { if (p.value && p.value <= hariIni()) { this.set(p.value); onChange(p.value); } });
  }
};
function catatanBatasHTML(t) {
  if (TglKerja.bolehCatat(t)) return '';
  const a = TglKerja.awal();
  return `<div class="notice">${ic('lock')}<div class="grow"><b>Di luar batas pencatatan.</b><div class="small">Superadmin membatasi pencatatan ${a ? 'mulai ' + tgl(a, 'd MMM yyyy') : ''}. Hubungi Superadmin bila tanggal ini perlu dicatat.</div></div></div>`;
}

/* ============================== BERANDA (Admin & Superadmin) ============================== */
Pages.beranda = {
  render(el) {
    let kal = null, kalLalu = null, acr = null;
    const gambar = () => {
      const h = Store.hariIni || {}, t = hariIni(), kmrn = addDays(t, -1), app = Store.app || {};
      const hariList = [].concat((kalLalu || {}).hari || [], (kal || {}).hari || []);
      const peta = {}; hariList.forEach((x) => { peta[x.tanggal] = x; });
      const perlu = [];
      for (let i = 1; i <= 14; i++) { const k = addDays(t, -i), x = peta[k]; if (!x || x.status === 'sebelum' || x.status === 'mendatang') continue; if (x.status === 'kosong') perlu.push({ t: k, j: 'catat' }); else if (x.status === 'jualan' && x.closing !== 'Terkunci') perlu.push({ t: k, j: 'closing' }); }
      const rk = (kal || {}).ringkas || {};
      const mendatang = ((acr || {}).rows || []).filter((a) => !a.batal && a.tanggalAcara >= t).sort((a, b) => (a.tanggalAcara < b.tanggalAcara ? -1 : 1)).slice(0, 4);
      el.innerHTML = `<div class="stack">
        <div class="card hello"><div><h1>${sapaan()}, ${esc(Store.me.nama.split(' ')[0])}</h1><p class="muted mt-4">${tgl(t, 'EEEE, d MMMM yyyy')} · ${esc(app.lapak || '')}</p>
          <p class="mt-8">${h.penjualan ? `Penjualan hari ini sudah dicatat: <b>${h.penjualan.cup} cup</b>.` : h.libur ? 'Hari ini ditandai libur.' : 'Penjualan hari ini belum dicatat — biasanya dicatat besok dari buku.'}</p></div>
          <div class="status-box"><span class="icon-box s ${h.terkunci ? 'success' : 'warning'}">${ic(h.terkunci ? 'lock' : 'unlock', 'sm')}</span><div><div class="small muted">Hari ini</div><b>${statusHari(h)}</b></div>${Store.punya('penjualan') ? `<a class="btn primary" href="#/penjualan">${ic('plus', 'sm')}Catat penjualan</a>` : ''}</div></div>
        <div class="grid g-main">
          <div class="stack">
            <div class="card"><div class="card-head"><div><h2>Perlu tindakan</h2><div class="sub">14 hari terakhir</div></div>${kal ? `<span class="badge ${perlu.length ? 'warning' : 'success'} plain">${perlu.length || 'Beres'}</span>` : ''}</div>
              ${!kal ? '<div class="skel h-120"></div>' : perlu.length ? perlu.map((p) => `<div class="li"><span class="icon-box s ${p.j === 'catat' ? 'warning' : 'info'}">${ic(p.j === 'catat' ? 'cup' : 'lock', 'sm')}</span><div class="grow"><div class="t">${tgl(p.t, 'EEEE, d MMM')}</div><div class="s">${p.j === 'catat' ? 'Belum ada penjualan & tidak ditandai libur' : 'Sudah dicatat, belum di-closing'}</div></div>${p.j === 'catat' ? `${Store.punya('penjualan') ? `<a class="btn xs" href="#/penjualan?t=${p.t}">Catat</a>` : ''}${Store.punya('kalender') ? `<a class="btn xs ghost" href="#/kalender?t=${p.t}">Libur?</a>` : ''}` : `<a class="btn xs dark" href="#/closing?t=${p.t}">Preview & closing</a>`}</div>`).join('') : kosongHTML('Semua tanggal sudah dicatat dan dikunci.', 'check-c')}</div>
            <div class="grid g-2">
              ${[[kmrn, 'Kemarin'], [t, 'Hari ini']].map((x) => { const d = peta[x[0]] || {}; return `<div class="card kpi"><div class="top"><span class="lbl2">${x[1]} · ${tgl(x[0], 'd MMM')}</span>${badgeStatus(d.status === 'libur' ? 'Libur' : d.closing === 'Terkunci' ? 'Terkunci' : d.status === 'jualan' ? 'Terbuka' : 'Belum dicatat')}</div><div class="kpi-val">${fmtNum(d.cup || 0)} <small>cup</small></div><div class="foot">Penjualan ${rp(d.penjualan || 0)} · biaya ${rp(d.biaya || 0)}</div></div>`; }).join('')}
            </div>
          </div>
          <div class="stack">
            <div class="card"><div class="card-head"><div><h3>${BULAN[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}</h3><div class="sub">Hari jualan & libur</div></div>${Store.punya('kalender') ? `<a class="link-btn small" href="#/kalender">Kalender ${ic('chev-r', 'sm')}</a>` : ''}</div>
              <div class="grid g-3" style="gap:8px">${[['Jualan', rk.jualan, 'success'], ['Libur', rk.libur, ''], ['Belum dicatat', rk.kosong, 'warning']].map((x) => `<div class="inset center"><div class="kpi-val" style="font-size:24px">${x[1] === undefined ? '–' : x[1]}</div><div class="xs muted">${x[0]}</div></div>`).join('')}</div>
              ${(kal && kal.daftarLibur.length) ? `<div class="mt-12 small">${kal.daftarLibur.slice(-3).map((l) => `<div class="row between"><span>${tgl(l.tanggal, 'EEE, d MMM')}</span><span class="muted truncate" style="max-width:60%">${esc(l.keterangan)}</span></div>`).join('')}</div>` : ''}</div>
            ${Store.punya('acara') ? `<div class="card"><div class="card-head"><h3>Acara mendatang</h3><a class="link-btn small" href="#/acara">Semua ${ic('chev-r', 'sm')}</a></div>${!acr ? '<div class="skel h-80"></div>' : mendatang.length ? mendatang.map((a) => `<a class="li" href="#/acara?id=${esc(a.id)}"><span class="icon-box s">${ic('gift', 'sm')}</span><div class="grow"><div class="t">${esc(a.customer)}</div><div class="s">${esc(a.namaAcara)} · ${tgl(a.tanggalAcara, 'd MMM')}</div></div>${badgeStatus(a.status)}</a>`).join('') : kosongHTML('Belum ada acara mendatang.', 'gift')}</div>` : ''}
            <div class="card"><h3 class="mb-12">Aksi cepat</h3><div class="col gap-8">
              ${Store.punya('penjualan') ? `<a class="qa" href="#/penjualan"><span class="icon-box s solid">${ic('cup', 'sm')}</span><div><div class="t">Catat penjualan</div><div class="s">Dari buku harian · F2</div></div>${ic('chev-r', 'sm chev')}</a>` : ''}
              ${Store.punya('biaya') ? `<a class="qa" href="#/biaya"><span class="icon-box s">${ic('receipt', 'sm')}</span><div><div class="t">Biaya operasional</div><div class="s">Listrik, galon, konsumsi</div></div>${ic('chev-r', 'sm chev')}</a>` : ''}
              ${Store.punya('belanja') ? `<a class="qa" href="#/belanja"><span class="icon-box s">${ic('bag', 'sm')}</span><div><div class="t">Belanja bahan & alat</div><div class="s">Nota pasar / toko</div></div>${ic('chev-r', 'sm chev')}</a>` : ''}
              ${Store.punya('acara') ? `<a class="qa" href="#/acara?baru=1"><span class="icon-box s">${ic('gift', 'sm')}</span><div><div class="t">Pesanan acara baru</div><div class="s">Wedding / event · invoice</div></div>${ic('chev-r', 'sm chev')}</a>` : ''}
            </div></div>
          </div>
        </div></div>`;
    };
    gambar();
    const t = hariIni(), bl = t.slice(0, 7), blLalu = addDays(bl + '-01', -1).slice(0, 7);
    pakai('kalender', { bulan: bl }, (d) => { kal = d; gambar(); }, { maxAge: 20000 });
    if (+t.slice(8, 10) <= 14) pakai('kalender', { bulan: blLalu }, (d) => { kalLalu = d; gambar(); }, { maxAge: 60000 });
    if (Store.punya('acara')) pakai('acara.list', {}, (d) => { acr = d; gambar(); }, { maxAge: 60000 });
    const on = () => gambar(); document.addEventListener('hariIni', on); document.addEventListener('boot', on);
    return () => { document.removeEventListener('hariIni', on); document.removeEventListener('boot', on); };
  }
};

/* ============================== CATAT PENJUALAN ==============================
   Satu rekap per tanggal. Tampilan Kartu (ketuk +/−) atau Spreadsheet (ketik angka, Enter/Tab/panah pindah sel).
   Draf tersimpan otomatis di perangkat sampai disimpan ke server. */
Pages.penjualan = {
  render(el, q) {
    let tanggal = TglKerja.get(q), data = null, draft = null;
    let view = localStorage.getItem('rp:viewJual') === 'sheet' ? 'sheet' : 'kartu';
    let kat = 'Semua', cari = '', lini = q && (q.lini === 'ice' || q.lini === 'seduh') ? (q.lini === 'ice' ? LINI_ICE : LINI_SEDUH) : (sessionStorage.getItem('rp:liniJual') || LINI_SEDUH);
    const opsi = () => Store.opsi || {};
    const kunciDraft = () => 'rp:draftJual:' + tanggal;
    const menuAktif = () => Store.menu || [];
    const jenisList = () => {
      const v = (opsi().jenisPesanan || []).slice();
      if (draft) draft.baris.forEach((b) => Object.keys(b.qty).forEach((j) => { if (j && !v.includes(j) && b.qty[j]) v.push(j); }));
      return v.length ? v : [''];
    };
    let jenisPilih = jenisList()[0];
    const metodeUtama = () => (opsi().metodeSemua || ['Tunai'])[0] || 'Tunai';
    const metodeLain = () => (opsi().metodeAktif === false ? [] : (opsi().metodeBayar || []).filter((m) => m !== metodeUtama()));
    const menuBy = () => { const m = {}; menuAktif().forEach((x) => { m[x.id] = x; }); if (data && data.penjualan) data.penjualan.items.forEach((i) => { if (!m[i.id]) m[i.id] = { id: i.id, nama: i.nama, kategori: i.kategori, lini: i.lini || LINI_SEDUH, harga: i.harga, dinamis: false, hargaMin: i.harga, hargaMaks: i.harga, nonaktif: true, terhapus: !!i.terhapus, foto: '' }; }); return m; };
    const adaIce = () => Object.values(menuBy()).some((m) => liniDari(m.lini) === LINI_ICE);
    const cocokLini = (m) => !adaIce() || liniDari(m.lini) === lini;
    /* ---- draf: baris per (menu, harga); qty per jenis pesanan ---- */
    const draftDariServer = (d) => {
      const by = menuBy(), baris = [], ada = {};
      ((d && d.penjualan && d.penjualan.items) || []).forEach((i) => { const k = i.id + '|' + i.harga; let b = ada[k]; if (!b) { b = ada[k] = { id: i.id, harga: i.harga, qty: {} }; baris.push(b); } b.qty[i.jenis || ''] = (b.qty[i.jenis || ''] || 0) + i.qty; });
      Object.values(by).forEach((m) => { if (!m.nonaktif && !baris.some((b) => b.id === m.id)) baris.push({ id: m.id, harga: m.harga, qty: {} }); });
      const urut = {}; menuAktif().forEach((m, i) => { urut[m.id] = i; });
      baris.sort((a, b) => ((urut[a.id] === undefined ? 999 : urut[a.id]) - (urut[b.id] === undefined ? 999 : urut[b.id])) || a.harga - b.harga);
      const p = (d && d.penjualan) || {};
      const rinc = {}; metodeLain().forEach((m) => { rinc[m] = num((p.rincian || {})[m]); });
      return { baris, tips: num(p.tips), rincian: rinc, catatan: p.catatan || '', kotor: false, pending: false };
    };
    const simpanDraft = () => { if (!draft) return; draft.kotor = true; draft.t = Date.now(); try { localStorage.setItem(kunciDraft(), JSON.stringify(draft)); } catch (e) { } };
    const buangDraft = () => { localStorage.removeItem(kunciDraft()); };
    const muatDraftLokal = () => { try { const x = JSON.parse(localStorage.getItem(kunciDraft()) || 'null'); if (x && x.pending && !Antrean.list().some((a) => a.action === 'penjualan.simpan' && a.data.tanggal === tanggal)) { localStorage.removeItem(kunciDraft()); return null; } return x; } catch (e) { return null; } };
    const total = () => {
      let cup = 0, omset = 0, cupS = 0, botol = 0, omsetS = 0, omsetI = 0; const perJ = {}, by = menuBy();
      draft.baris.forEach((b) => { const ice = liniDari((by[b.id] || {}).lini) === LINI_ICE; Object.keys(b.qty).forEach((j) => { const n = num(b.qty[j]); cup += n; omset += n * b.harga; perJ[j] = (perJ[j] || 0) + n; if (ice) { botol += n; omsetI += n * b.harga; } else { cupS += n; omsetS += n * b.harga; } }); });
      const masuk = omset + num(draft.tips), lain = metodeLain().reduce((a, m) => a + num(draft.rincian[m]), 0);
      return { cup, omset, masuk, perJ, utama: masuk - lain, lain, cupS, botol, omsetS, omsetI };
    };
    const labelQty = (t) => (t.cupS || !t.botol ? t.cupS + ' cup' : '') + (t.cupS && t.botol ? ' · ' : '') + (t.botol ? t.botol + ' botol' : '');
    const bolehEdit = () => !!data && !data.libur && TglKerja.bolehCatat(tanggal) && !data.terkunci;

    el.innerHTML = `${kepala({ judul: 'Catat penjualan', desc: 'Salin jumlah cup (Seduh Hangat) dan botol (Varian Ice) per menu dari buku harian. Boleh dicatat keesokan harinya — pilih tanggalnya di bawah.', acts: `<a class="btn" href="#/biaya">${ic('receipt', 'sm')}Biaya operasional</a><a class="btn" href="#/closing">${ic('lock', 'sm')}Preview & closing</a>` })}
      <div id="tbar"></div><div id="isi" class="mt-12"></div><div class="cart-bar hidden" id="jual-bar"></div>`;
    const isi = $('#isi', el);
    const tbar = () => { $('#tbar', el).innerHTML = TglKerja.bar(tanggal, { status: data ? badgeStatus(statusHari(data)) : '<span class="skel" style="display:inline-block;width:80px;height:20px"></span>' }); };

    const hargaSel = (b, m, i) => (m.dinamis && bolehEdit() && (Store.sup() || Store.aturan.ubahHarga) ? `<div class="input-rp hg-in"><span>Rp</span><input class="input" inputmode="numeric" data-hg="${i}" value="${fmtNum(b.harga)}" aria-label="Harga ${esc(m.nama)}"></div>` : `<span class="tnum">${rp(b.harga)}</span>`);
    const qtyInput = (i, j, n, extra = '') => `<input class="qin" inputmode="numeric" autocomplete="off" data-b="${i}" data-j="${esc(j)}" value="${n || ''}" placeholder="0" ${bolehEdit() ? '' : 'disabled'} aria-label="Jumlah${j ? ' ' + esc(j) : ''}" ${extra}>`;
    /* ---- tampilan kartu ---- */
    const kartuHTML = () => {
      const by = menuBy(), J = jenisList();
      const grup = {}; draft.baris.forEach((b, i) => { const m = by[b.id]; if (!m || !cocokLini(m)) return; if (kat !== 'Semua' && m.kategori !== kat) return; if (cari && !m.nama.toLowerCase().includes(cari)) return; (grup[m.id] = grup[m.id] || { m, rows: [] }).rows.push({ b, i }); });
      const kartu = Object.values(grup).map(({ m, rows }) => {
        const totM = rows.reduce((a, r) => a + Object.values(r.b.qty).reduce((x, y) => x + num(y), 0), 0);
        return `<div class="card mcard jual ${totM ? 'has' : ''} ${bolehEdit() ? '' : 'off'}" data-m="${m.id}">
          <div class="ph"><img src="${esc(fotoUrl(m.foto || (liniDari(m.lini) === LINI_ICE ? 'assets/img/menu/ice.svg' : '')))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/img/menu/default.svg'"><span class="kat">${esc((m.kategori || '').replace(' / Add-on', ''))}</span><span class="qty-pill">${totM}</span></div>
          <div class="nm">${esc(m.nama)}${m.terhapus ? ' <span class="xs muted">(menu lama)</span>' : m.nonaktif ? ' <span class="xs muted">(nonaktif)</span>' : ''}</div>
          ${rows.map(({ b, i }) => `<div class="jrow">${m.dinamis || rows.length > 1 ? `<div class="hg">${hargaSel(b, m, i)}</div>` : `<div class="hg">${rp(b.harga)}</div>`}
            <div class="stepper"><button type="button" data-min="${i}" aria-label="Kurangi" ${bolehEdit() && num(b.qty[jenisPilih]) ? '' : 'disabled'}>${ic('minus', 'sm')}</button>${qtyInput(i, jenisPilih, b.qty[jenisPilih])}<button type="button" class="plus" data-plus="${i}" aria-label="Tambah" ${bolehEdit() ? '' : 'disabled'}>${ic('plus', 'sm')}</button></div>
            ${J.length > 1 ? `<div class="xs muted jsum">${J.map((j) => `${esc(j)} <b>${num(b.qty[j])}</b>`).join(' · ')}</div>` : ''}</div>`).join('')}
          ${m.dinamis && bolehEdit() ? `<button class="link-btn xs" data-tambah-harga="${m.id}">${ic('plus', 'sm')}Harga lain</button>` : ''}
        </div>`;
      }).join('');
      return kartu ? `<div class="menu-grid">${kartu}</div>` : `<div class="card">${kosongHTML('Menu tidak ditemukan.', 'cup')}</div>`;
    };
    /* ---- tampilan spreadsheet ---- */
    const sheetHTML = () => {
      const by = menuBy(), J = jenisList();
      const rows = draft.baris.map((b, i) => ({ b, i, m: by[b.id] })).filter((x) => x.m && cocokLini(x.m) && (kat === 'Semua' || x.m.kategori === kat) && (!cari || x.m.nama.toLowerCase().includes(cari)));
      const t = total();
      return `<div class="card pad-0"><div class="table-wrap sheet-wrap"><table class="sheet" id="sheet"><thead><tr><th class="c">#</th><th>Menu</th><th class="r">Harga</th>${J.map((j) => `<th class="c qcol">${esc(j || (adaIce() && lini === LINI_ICE ? 'Botol' : 'Cup'))}</th>`).join('')}${J.length > 1 ? `<th class="c">${adaIce() && lini === LINI_ICE ? 'Botol' : 'Cup'}</th>` : ''}<th class="r">Subtotal</th></tr></thead>
        <tbody>${rows.map(({ b, i, m }, r) => { const cup = Object.values(b.qty).reduce((a, x) => a + num(x), 0); return `<tr class="${cup ? 'isi' : ''}" data-row="${r}"><td class="c muted xs">${r + 1}</td><td class="nm"><div class="strong">${esc(m.nama)}</div><div class="xs muted">${esc(m.kategori || '')}${m.dinamis ? ' · harga bisa diubah' : ''}${m.terhapus ? ' · menu lama' : m.nonaktif ? ' · nonaktif' : ''}</div>${m.dinamis && bolehEdit() ? `<button class="link-btn xs" data-tambah-harga="${m.id}">+ harga lain</button>` : ''}</td><td class="r">${hargaSel(b, m, i)}</td>${J.map((j, c) => `<td class="c qcell">${qtyInput(i, j, b.qty[j], `data-r="${r}" data-c="${c}"`)}</td>`).join('')}${J.length > 1 ? `<td class="c tnum strong" data-cup="${i}">${cup || ''}</td>` : ''}<td class="r tnum" data-sub="${i}">${cup ? rp(cup * b.harga) : '<span class="muted">—</span>'}</td></tr>`; }).join('')}</tbody>
        <tfoot><tr><td></td><td class="strong">Total ${adaIce() ? (lini === LINI_ICE ? 'Varian Ice' : 'Seduh Hangat') : ''}</td><td></td>${J.map((j) => `<td class="c strong tnum" data-tj="${esc(j)}">${t.perJ[j] || 0}</td>`).join('')}${J.length > 1 ? `<td class="c strong tnum" id="t-cup">${adaIce() ? (lini === LINI_ICE ? t.botol : t.cupS) : t.cup}</td>` : ''}<td class="r strong tnum" id="t-omset">${rp(adaIce() ? (lini === LINI_ICE ? t.omsetI : t.omsetS) : t.omset)}</td></tr></tfoot></table></div>
        <div class="xs muted sheet-hint">${ic('info', 'sm')}Ketik jumlah lalu tekan <span class="kbd">Enter</span> untuk turun · <span class="kbd">Tab</span> / panah untuk pindah kolom.</div></div>`;
    };
    /* ---- panel ringkasan & pembayaran ---- */
    const ringkasHTML = () => {
      const t = total(), ML = metodeLain(), metodeOn = opsi().metodeAktif !== false;
      return `<div class="struk">
        <div class="struk-head"><b>Ringkasan ${tgl(tanggal, 'd MMM')}</b><span class="badge gold plain" id="r-cup">${labelQty(t)}</span></div>
        <div class="struk-sum">${jenisList().length > 1 ? jenisList().map((j) => `<div class="r"><span>${esc(j)}</span><b data-rj="${esc(j)}">${t.perJ[j] || 0}</b></div>`).join('') : ''}
          ${adaIce() ? `<div class="r"><span class="row gap-6"><i class="lini-dot"></i>Seduh Hangat · <b id="r-cs">${t.cupS}</b>&nbsp;cup</span><b id="r-os">${rp(t.omsetS)}</b></div><div class="r"><span class="row gap-6"><i class="lini-dot ice"></i>Varian Ice · <b id="r-bi">${t.botol}</b>&nbsp;botol</span><b id="r-oi">${rp(t.omsetI)}</b></div>` : ''}
          <div class="r"><span>Penjualan menu</span><b id="r-omset">${rp(t.omset)}</b></div></div>
        <div class="cart-opts">
          <div class="field"><label>Tips${adaIce() ? ' <span class="hint">masuk buku Seduh Hangat</span>' : ''}</label><div class="input-rp"><span>Rp</span><input class="input" inputmode="numeric" id="j-tips" placeholder="0" value="${draft.tips ? fmtNum(draft.tips) : ''}" ${bolehEdit() ? '' : 'disabled'}></div></div>
          ${metodeOn ? `<div class="field"><label>Rincian pembayaran</label>
            ${ML.map((m) => `<div class="row gap-8 mt-4"><span class="small grow">${esc(m)}</span><div class="input-rp" style="max-width:170px"><span>Rp</span><input class="input" inputmode="numeric" data-met="${esc(m)}" placeholder="0" value="${draft.rincian[m] ? fmtNum(draft.rincian[m]) : ''}" ${bolehEdit() ? '' : 'disabled'}></div></div>`).join('')}
            <div class="row gap-8 mt-8"><span class="small grow strong">${esc(metodeUtama())} <span class="xs muted">(sisa otomatis)</span></span><b class="tnum ${t.utama < 0 ? 'bad' : ''}" id="r-utama">${rp(t.utama)}</b></div></div>` : ''}
          <div class="field"><label>Catatan <span class="hint">opsional</span></label><input class="input" id="j-cat" placeholder="mis. hujan sore, ramai acara kampung" value="${esc(draft.catatan)}" ${bolehEdit() ? '' : 'disabled'}></div>
        </div>
        <div class="cart-foot"><div class="struk-total"><span class="l">Total masuk</span><span class="v" id="r-masuk">${rp(t.masuk)}</span></div>
          ${bolehEdit() ? `<div class="col gap-8" style="padding:0 12px 12px"><button class="btn primary block" data-act="simpan-lanjut">${ic('check', 'sm')}Simpan & lihat preview</button><button class="btn block" data-act="simpan">Simpan saja</button>${draft.kotor ? `<button class="link-btn xs" data-act="buang">Buang perubahan yang belum disimpan</button>` : ''}</div>` : `<div style="padding:0 12px 12px"><a class="btn block" href="#/closing?t=${tanggal}">${ic('eye', 'sm')}Lihat preview & closing</a></div>`}
          ${!Net.up && bolehEdit() ? '<div class="small muted" style="padding:0 12px 12px">Offline — penjualan disimpan sebagai Pending lalu dikirim otomatis.</div>' : ''}</div></div>`;
    };
    const segarAngka = () => {
      const t = total();
      const s = (id, v) => { const e = $(id, el); if (e) e.textContent = v; };
      s('#r-cup', labelQty(t)); s('#r-omset', rp(t.omset)); s('#r-masuk', rp(t.masuk)); s('#r-cs', t.cupS); s('#r-bi', t.botol); s('#r-os', rp(t.omsetS)); s('#r-oi', rp(t.omsetI));
      s('#t-omset', rp(adaIce() ? (lini === LINI_ICE ? t.omsetI : t.omsetS) : t.omset)); s('#t-cup', adaIce() ? (lini === LINI_ICE ? t.botol : t.cupS) : t.cup);
      const nS = $('[data-lini-n="s"]', el), nI = $('[data-lini-n="i"]', el); if (nS) nS.textContent = t.cupS; if (nI) nI.textContent = t.botol;
      const u = $('#r-utama', el); if (u) { u.textContent = rp(t.utama); u.classList.toggle('bad', t.utama < 0); }
      $$('[data-rj]', el).forEach((x) => { x.textContent = (t.perJ[x.dataset.rj] || 0); });
      $$('[data-tj]', el).forEach((x) => { x.textContent = t.perJ[x.dataset.tj] || 0; });
      const bar = $('#jual-bar', el); if (bar) { bar.classList.toggle('hidden', !bolehEdit() || !t.cup); bar.innerHTML = `<div class="grow" style="min-width:0"><div class="t">${labelQty(t)} · ${rp(t.masuk)}</div><div class="xs" style="opacity:.85">${tgl(tanggal, 'EEE, d MMM')}${draft.kotor ? ' · belum disimpan' : ''}</div></div><span class="btn sm" style="--bg:#fff;--fg:var(--c-secondary);--bd:#fff" data-act="simpan-lanjut">Simpan & preview</span>`; }
    };
    const segarBaris = (i) => {
      const b = draft.baris[i], cup = Object.values(b.qty).reduce((a, x) => a + num(x), 0);
      const c = $(`[data-cup="${i}"]`, el); if (c) c.textContent = cup || '';
      const s = $(`[data-sub="${i}"]`, el); if (s) s.innerHTML = cup ? rp(cup * b.harga) : '<span class="muted">—</span>';
      const tr = s && s.closest('tr'); if (tr) tr.classList.toggle('isi', !!cup);
      const card = $(`.mcard[data-m="${b.id}"]`, el); if (card) { const tot = draft.baris.filter((x) => x.id === b.id).reduce((a, x) => a + Object.values(x.qty).reduce((p, q) => p + num(q), 0), 0); card.classList.toggle('has', !!tot); const pill = $('.qty-pill', card); if (pill) { pill.textContent = tot; Gerak.pop(pill); } const mn = $(`[data-min="${i}"]`, card); if (mn) mn.disabled = !num(b.qty[jenisPilih]); const js = $$('.jsum', card)[draft.baris.filter((x) => x.id === b.id).indexOf(b)]; if (js) js.innerHTML = jenisList().map((j) => `${esc(j)} <b>${num(b.qty[j])}</b>`).join(' · '); }
      segarAngka();
    };
    const gambar = () => {
      tbar();
      if (!data) { isi.innerHTML = `<div class="grid g-main-l"><div class="skel h-200"></div><div class="skel h-200"></div></div>`; return; }
      const katLini = {}; Object.values(menuBy()).forEach((m) => { if (cocokLini(m)) katLini[m.kategori] = true; });
      const kategori = ['Semua'].concat((opsi().kategoriMenu || []).filter((k) => katLini[k]));
      if (!kategori.includes(kat)) kat = 'Semua';
      const tt = total();
      const J = jenisList(); if (!J.includes(jenisPilih)) jenisPilih = J[0];
      const notes = [];
      if (data.libur) notes.push(`<div class="notice">${ic('calendar')}<div class="grow"><b>Tanggal ini ditandai libur.</b><div class="small">${esc(data.libur.keterangan || '')} · oleh ${esc(data.libur.oleh || '-')}</div></div>${Store.punya('kalender') ? `<button class="btn sm" data-act="batal-libur">Ternyata jualan</button>` : ''}</div>`);
      else if (data.terkunci) notes.push(`<div class="closed-note">${ic('lock')}<div class="grow"><b>${data.tutupBuku ? 'Bulan ini sudah tutup buku.' : 'Penjualan tanggal ini sudah di-closing & dikunci.'}</b><div class="small" style="opacity:.85">${data.closing ? 'Oleh ' + esc(data.closing.oleh) + ' · ' + esc(tgl(data.closing.waktu, 'd MMM yyyy, HH:mm')) + ' · ' : ''}Data terkunci tidak bisa diubah${Store.sup() && !data.tutupBuku ? ' kecuali kunci dibuka (dengan PIN)' : ''}.</div></div>${Store.sup() && !data.tutupBuku ? `<a class="btn sm" href="#/closing?t=${tanggal}">${ic('unlock', 'sm')}Buka kunci</a>` : ''}</div>`);
      const batas = catatanBatasHTML(tanggal); if (batas) notes.push(batas);
      if (draft.kotor && !draft.pending) notes.push(`<div class="notice info">${ic('edit')}<div class="grow small"><b>Ada isian yang belum disimpan</b> (draf di perangkat ini, ${esc(relatif(new Date(draft.t || Date.now()).toISOString()))}).</div></div>`);
      if (draft.pending) notes.push(`<div class="notice">${ic('cloud')}<div class="grow small"><b>Tersimpan di perangkat (Pending).</b> Akan dikirim otomatis begitu server dapat dihubungi.</div></div>`);
      if (data.penjualan && data.penjualan.gabungan) notes.push(`<div class="notice info">${ic('info')}<div class="grow small">Tanggal ini punya ${data.penjualan.gabungan + (data.penjualan.id ? 1 : 0)} catatan transaksi versi lama. Saat disimpan, semuanya digabung menjadi satu rekap harian.</div></div>`);
      if (data.penjualan && !draft.kotor) notes.push(`<div class="xs muted">Dicatat ${esc(data.penjualan.oleh || '-')}${data.penjualan.diubah ? ' · diperbarui ' + esc(data.penjualan.diubahOleh || '') + ' ' + esc(relatif(data.penjualan.diubah)) : ''}</div>`);
      isi.innerHTML = `${notes.length ? `<div class="stack mb-12">${notes.join('')}</div>` : ''}
        <div class="pos jual-wrap">
          <div class="stack">
            <div class="card pos-tools">${adaIce() ? `<div class="row wrap gap-8 mb-8"><div class="lini-tabs" id="lini-tab" role="tablist" aria-label="Lini menu"><button type="button" role="tab" class="${lini === LINI_SEDUH ? 'on' : ''}" data-lini="${LINI_SEDUH}"><i class="lini-dot"></i>Seduh Hangat <span class="n" data-lini-n="s">${tt.cupS}</span></button><button type="button" role="tab" class="ice ${lini === LINI_ICE ? 'on' : ''}" data-lini="${LINI_ICE}"><i class="lini-dot ice"></i>Varian Ice <span class="n" data-lini-n="i">${tt.botol}</span></button></div><span class="xs muted">Satu form — nominal otomatis masuk ke buku kas masing-masing.</span></div>` : ''}<div class="row wrap gap-8"><div class="search grow">${ic('search')}<input class="input" id="cari" placeholder="Cari menu…" value="${esc(cari)}"></div><div id="vt">${segHTML([{ v: 'kartu', i: 'grid', l: 'Kartu' }, { v: 'sheet', i: 'table', l: 'Spreadsheet' }], view, 'mini')}</div></div>
              <div class="row wrap gap-8 mt-8">${view === 'kartu' && J.length > 1 ? `<div class="row gap-8"><span class="xs muted">Mencatat untuk</span><div id="jp">${segHTML(J.map((j) => ({ v: j, l: j })), jenisPilih, 'mini')}</div></div>` : ''}<div class="chips scroll grow" id="kat">${kategori.map((k) => `<button class="chip ${k === kat ? 'on' : ''}" data-kat="${esc(k)}">${esc(k.replace(' / Add-on', ''))}</button>`).join('')}</div></div></div>
            <div id="area">${view === 'sheet' ? sheetHTML() : kartuHTML()}</div>
          </div>
          <aside class="cart" id="ringkas">${ringkasHTML()}</aside>
        </div>`;
      pasangSeg($('#vt .seg', isi), (v) => { view = v; localStorage.setItem('rp:viewJual', v); gambar(); });
      const jp = $('#jp .seg', isi); if (jp) pasangSeg(jp, (v) => { jenisPilih = v; $('#area', isi).innerHTML = kartuHTML(); });
      $('#cari', isi).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); $('#area', isi).innerHTML = view === 'sheet' ? sheetHTML() : kartuHTML(); }, 150));
      segarAngka();
    };
    /* Penyegaran dari latar (data server / boot) tidak boleh merebut fokus & isian yang sedang diketik */
    const gambarJaga = () => {
      const a = document.activeElement; let sel = null, pos = null;
      if (a && el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
        sel = a.id ? '#' + a.id : a.dataset.b !== undefined ? `.qin[data-b="${a.dataset.b}"][data-j="${CSS.escape(a.dataset.j || '')}"]` : a.dataset.hg !== undefined ? `[data-hg="${a.dataset.hg}"]` : a.dataset.met ? `[data-met="${CSS.escape(a.dataset.met)}"]` : null;
        try { pos = a.selectionStart; } catch (e) { }
      }
      gambar();
      if (sel) { const x = $(sel, el); if (x) { x.focus({ preventScroll: true }); try { if (pos !== null) x.setSelectionRange(pos, pos); } catch (e) { } } }
    };
    const ubahQty = (i, j, v) => { const b = draft.baris[i]; v = Math.max(0, Math.round(num(v))); if (v) b.qty[j] = v; else delete b.qty[j]; simpanDraft(); };
    const tambahHarga = async (idMenu) => {
      const m = menuBy()[idMenu]; if (!m) return;
      const v = await mintaTeks({ title: 'Harga lain · ' + m.nama, label: 'Harga per cup (Rp ' + fmtNum(m.hargaMin) + ' – ' + fmtNum(m.hargaMaks) + ')', placeholder: fmtNum(m.hargaMaks), ok: 'Tambah baris' });
      if (!v) return; const h = parseRp(v);
      if (!Store.sup() && (h < m.hargaMin || h > m.hargaMaks)) return toast('Harga harus antara ' + rp(m.hargaMin) + ' – ' + rp(m.hargaMaks) + '.', 'warning');
      if (draft.baris.some((b) => b.id === idMenu && b.harga === h)) return toast('Baris harga ' + rp(h) + ' sudah ada.', 'info');
      const idx = draft.baris.map((b) => b.id).lastIndexOf(idMenu);
      draft.baris.splice(idx + 1, 0, { id: idMenu, harga: h, qty: {} }); simpanDraft(); gambar();
    };
    const simpan = async (btn, lanjut) => {
      const t = total();
      if (!t.cup) return toast('Isi jumlah cup / botol minimal satu menu. Bila tidak berjualan, tandai libur di Kalender.', 'warning');
      if (t.utama < 0) return toast('Rincian pembayaran melebihi total masuk.', 'warning');
      const items = []; draft.baris.forEach((b) => Object.keys(b.qty).forEach((j) => { if (num(b.qty[j]) > 0) items.push({ idMenu: b.id, jenis: j, qty: num(b.qty[j]), harga: b.harga }); }));
      const rincian = {}; metodeLain().forEach((m) => { if (num(draft.rincian[m])) rincian[m] = num(draft.rincian[m]); });
      const d = { tanggal, items, tips: num(draft.tips), rincian, catatan: draft.catatan, dibuatKlien: new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 19) };
      const r = await tulis('penjualan.simpan', d, { btn, teks: 'Menyimpan penjualan…', antre: 'Penjualan ' + tgl(tanggal, 'd MMM'), toast: false });
      if (!r.success) return;
      if (r.offline) { draft.pending = true; simpanDraft(); gambar(); return; }
      buangDraft();
      if (r.data && r.data.hari) { data = r.data.hari; Cache.set(Cache.key('hari', { tanggal }), data); if (tanggal === hariIni()) Store.set({ hariIni: data }); }
      draft = draftDariServer(data);
      toast(labelQty(t) + ' · ' + rp(t.masuk) + ' tersimpan.', 'success', 'Penjualan ' + tgl(tanggal, 'd MMM'));
      if (lanjut) { location.hash = '#/closing?t=' + tanggal; return; }
      gambar();
    };
    const muat = (force) => {
      data = Cache.get(Cache.key('hari', { tanggal })) ? Cache.get(Cache.key('hari', { tanggal })).d : (tanggal === hariIni() && Store.hariIni && Store.hariIni.tanggal === tanggal ? Store.hariIni : null);
      const lokal = muatDraftLokal();
      draft = lokal || (data ? draftDariServer(data) : null);
      if (data) gambar(); else { tbar(); isi.innerHTML = `<div class="grid g-main-l"><div class="skel h-200"></div><div class="skel h-200"></div></div>`; }
      pakai('hari', { tanggal }, (d, info) => {
        const awal = !data || !draft; data = d;
        if (!draft || (!draft.kotor && !draft.pending)) { draft = draftDariServer(d); if (awal || (info && info.cached)) gambar(); else gambarJaga(); }
        else if (awal) gambar(); else tbar();   // sedang mengisi: jangan bangun ulang form, cukup perbarui status tanggal
      }, { maxAge: force ? 0 : 15000, force, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    };
    /* ---- event ---- */
    TglKerja.pasang(el, tanggal, (v) => { tanggal = v; history.replaceState(null, '', '#/penjualan?t=' + v); muat(false); });
    el.addEventListener('click', async (e) => {
      if (e.target.closest('#jual-bar') && !e.target.closest('[data-act]')) { const r = $('#ringkas', el); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const p = e.target.closest('[data-plus]'), mi = e.target.closest('[data-min]');
      if (p || mi) { const i = +(p || mi).dataset[p ? 'plus' : 'min']; ubahQty(i, jenisPilih, num(draft.baris[i].qty[jenisPilih]) + (p ? 1 : -1)); const inp = $(`.qin[data-b="${i}"][data-j="${CSS.escape(jenisPilih)}"]`, el); if (inp) inp.value = draft.baris[i].qty[jenisPilih] || ''; segarBaris(i); return; }
      const th = e.target.closest('[data-tambah-harga]'); if (th) return tambahHarga(th.dataset.tambahHarga);
      const lt = e.target.closest('[data-lini]'); if (lt && lt.closest('#lini-tab')) { lini = lt.dataset.lini; sessionStorage.setItem('rp:liniJual', lini); kat = 'Semua'; gambarJaga(); return; }
      const k = e.target.closest('[data-kat]'); if (k) { kat = k.dataset.kat; $$('#kat .chip', el).forEach((x) => x.classList.toggle('on', x === k)); $('#area', el).innerHTML = view === 'sheet' ? sheetHTML() : kartuHTML(); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'simpan') simpan(a, false);
      if (a.dataset.act === 'simpan-lanjut') simpan(a, true);
      if (a.dataset.act === 'buang' && await konfirmasi({ title: 'Buang perubahan?', text: 'Isian yang belum disimpan di perangkat ini akan dihapus dan diganti data dari server.', ok: 'Buang', danger: true })) { buangDraft(); draft = draftDariServer(data); gambar(); }
      if (a.dataset.act === 'batal-libur') { const r = await tulis('libur.simpan', { tanggal, libur: false }, { btn: a, teks: 'Menghapus tanda libur…' }); if (r.success) muat(true); }
    });
    el.addEventListener('input', (e) => {
      const q2 = e.target.closest('.qin');
      if (q2) { q2.value = q2.value.replace(/[^\d]/g, '').slice(0, 4); ubahQty(+q2.dataset.b, q2.dataset.j, q2.value); segarBaris(+q2.dataset.b); return; }
      const hg = e.target.closest('[data-hg]'); if (hg) { const i = +hg.dataset.hg; draft.baris[i].harga = angkaRp(hg, 'Harga'); simpanDraft(); segarBaris(i); return; }
      if (e.target.id === 'j-tips') { draft.tips = angkaRp(e.target, 'Tips'); simpanDraft(); segarAngka(); }
      const met = e.target.closest('[data-met]'); if (met) { draft.rincian[met.dataset.met] = angkaRp(met, met.dataset.met); simpanDraft(); segarAngka(); }
      if (e.target.id === 'j-cat') { draft.catatan = e.target.value; simpanDraft(); }
    });
    el.addEventListener('change', (e) => {
      const hg = e.target.closest('[data-hg]'); if (!hg) return; const i = +hg.dataset.hg, b = draft.baris[i], m = menuBy()[b.id];
      if (m && !Store.sup() && (b.harga < m.hargaMin || b.harga > m.hargaMaks)) { b.harga = Math.max(m.hargaMin, Math.min(m.hargaMaks, b.harga)); hg.value = fmtNum(b.harga); toast('Harga ' + m.nama + ' dibatasi ' + rp(m.hargaMin) + ' – ' + rp(m.hargaMaks) + '.', 'info'); segarBaris(i); }
    });
    el.addEventListener('focusin', (e) => { if (e.target.classList && (e.target.classList.contains('qin') || e.target.matches('[data-hg], [data-met], #j-tips'))) setTimeout(() => { try { e.target.select(); } catch (x) { } }, 0); });
    el.addEventListener('keydown', (e) => {
      const inp = e.target.closest('.qin[data-r]'); if (!inp) return;
      const r = +inp.dataset.r, c = +inp.dataset.c;
      const ke = (rr, cc) => { const t = $(`.qin[data-r="${rr}"][data-c="${cc}"]`, el); if (t) { e.preventDefault(); t.focus(); } };
      if (e.key === 'Enter' || e.key === 'ArrowDown') ke(r + 1, c);
      else if (e.key === 'ArrowUp') ke(r - 1, c);
      else if (e.key === 'ArrowRight' && inp.selectionEnd === inp.value.length) ke(r, c + 1);
      else if (e.key === 'ArrowLeft' && inp.selectionStart === 0) ke(r, c - 1);
    });
    muat(false);
    const on = (ev) => { if (ev.type === 'boot' && ev.detail && ev.detail.opsiBerubah && draft && !draft.kotor && data) { draft = draftDariServer(data); gambarJaga(); } if (ev.type === 'net' && draft) segarAngka(); };
    const onQ = () => { if (draft && draft.pending && !Antrean.list().some((a) => a.action === 'penjualan.simpan' && a.data.tanggal === tanggal)) { buangDraft(); draft = null; muat(true); } };
    document.addEventListener('boot', on); document.addEventListener('net', on); document.addEventListener('antrean', onQ);
    return () => { document.removeEventListener('boot', on); document.removeEventListener('net', on); document.removeEventListener('antrean', onQ); };
  }
};

/* ============================== BIAYA OPERASIONAL ============================== */
Pages.biaya = {
  render(el, q = {}) {
    let tanggal = TglKerja.get(q), data = null, edit = null, liniPilih = LINI_SEDUH;
    const kats = () => (Store.opsi || {}).kategoriBiaya || [], cepat = () => (Store.opsi || {}).tombolCepat || [], plafon = () => (Store.opsi || {}).plafon || 0;
    const P = Pilih(el, { onChange: () => barPilih() });
    const barPilih = () => { const b = $('#bulk', el); if (b) b.innerHTML = bulkBarHTML(P.ids().length, `<button class="btn sm danger" data-bulk="batal">${ic('ban', 'sm')}Batalkan</button>`); };
    const bolehUbah = (b) => !!b && !b.batal && !b.pending && !data.terkunci && (Store.bolehDataLain() || (milikSaya(b) && Store.aturan.batalSendiri));
    const bolehCatat = () => !!data && TglKerja.bolehCatat(tanggal) && !data.terkunci;
    const pending = () => Antrean.list().filter((x) => x.action === 'biaya.simpan' && x.data.tanggal === tanggal).map((x) => ({ id: x.data.id, tanggal, kategori: x.data.kategori, keterangan: x.data.keterangan, nominal: num(x.data.nominal), lini: liniDari(x.data.lini), oleh: Store.me.nama, idUser: Store.me.id, pending: true, sync: x.galat ? 'gagal' : 'pending', galat: x.galat || '' }));
    const daftar = () => { const ada = new Set(((data || {}).biaya || []).map((b) => b.id)); return pending().filter((b) => !ada.has(b.id)).concat((data || {}).biaya || []); };
    el.innerHTML = `${kepala({ judul: 'Biaya operasional', desc: 'Pengeluaran harian lapak: listrik, galon, konsumsi, gaji, dll. Pilih masuk pembukuan Seduh Hangat (bawaan) atau Varian Ice (mis. es batu, stiker/segel botol).', acts: `<a class="btn" href="#/penjualan">${ic('cup', 'sm')}Catat penjualan</a><a class="btn" href="#/closing">${ic('lock', 'sm')}Preview & closing</a>${Store.sup() ? `<button class="btn" data-act="atur">${ic('settings', 'sm')}Atur kategori</button>` : ''}` })}<div id="tbar"></div><div id="isi" class="mt-12"></div>`;
    const isi = $('#isi', el);
    const gambar = (jaga) => {
      const lama = jaga && $('#nom', el) ? { kat: $('#kat', el).value, nom: $('#nom', el).value, ket: $('#ket', el).value, fokus: document.activeElement && document.activeElement.id } : null;
      if (jaga && $('[name=lini-biaya]:checked', el)) liniPilih = $('[name=lini-biaya]:checked', el).value;
      $('#tbar', el).innerHTML = TglKerja.bar(tanggal, { status: data ? badgeStatus(statusHari(data)) : '' });
      if (!data) { isi.innerHTML = '<div class="grid g-side"><div class="skel h-200"></div><div class="skel h-200"></div></div>'; return; }
      const list = daftar(), aktif = list.filter((b) => !b.batal), tot = aktif.reduce((a, b) => a + b.nominal, 0);
      const totL = (l) => aktif.filter((b) => liniDari(b.lini) === l).reduce((a, b) => a + b.nominal, 0);
      const pf = plafon(), sisa = pf ? pf - tot : 0, persen = pf ? Math.min(100, tot / pf * 100) : 0;
      isi.innerHTML = `<div class="stack">
        ${data.terkunci ? `<div class="closed-note">${ic('lock')}<div class="grow"><b>${data.tutupBuku ? 'Bulan ini sudah tutup buku.' : 'Tanggal ini sudah di-closing & dikunci.'}</b><div class="small" style="opacity:.85">Biaya tidak bisa dicatat, diubah, atau dibatalkan${Store.sup() && !data.tutupBuku ? ' kecuali kunci dibuka (dengan PIN)' : ' — hubungi Superadmin'}.</div></div>${Store.sup() && !data.tutupBuku ? `<a class="btn sm" href="#/closing?t=${tanggal}">${ic('unlock', 'sm')}Buka kunci</a>` : ''}</div>` : ''}
        ${catatanBatasHTML(tanggal)}
        <div class="grid g-side">
          <div class="card" id="form"></div>
          <div class="stack">
            <div class="card"><div class="row between top"><div><div class="small muted">Total biaya ${tgl(tanggal, 'd MMM yyyy')}</div><div class="row wrap gap-8 mt-4"><span class="kpi-val">${rp(tot)}</span>${pf ? `<span class="badge ${sisa < 0 ? 'danger' : persen > 80 ? 'warning' : 'success'}">${sisa < 0 ? 'Lewat ' + rp(-sisa) : 'Sisa plafon ' + rp(sisa)}</span>` : ''}</div><div class="small muted mt-4">${aktif.length} catatan · plafon harian ${pf ? rp(pf) : 'tanpa batas'}</div>
              <div class="row wrap gap-8 mt-8"><span class="badge seduh plain"><i class="lini-dot"></i>Seduh ${rp(totL(LINI_SEDUH))}</span><span class="badge ice plain"><i class="lini-dot ice"></i>Ice ${rp(totL(LINI_ICE))}</span></div></div></div>
              ${pf ? `<div class="meter mt-12 ${persen > 100 ? 'danger' : persen > 80 ? 'warning' : ''}"><i data-w="${persen}"></i></div>` : ''}</div>
            <div class="card"><div class="card-head"><div><h3>Catatan biaya</h3><div class="sub">${aktif.length} catatan</div></div><button class="btn sm" data-act="cetak">${ic('printer', 'sm')}PDF</button></div><div id="bulk"></div>
              ${list.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr>${P.th()}<th>Kategori & keterangan</th><th class="r">Nominal</th><th>Status</th><th></th></tr></thead><tbody>${list.map((b) => `<tr class="${b.batal ? 'batal' : ''} ${b.pending ? 'pending' : ''}">${P.td(b.id, bolehUbah(b))}<td class="main-cell"><div class="row gap-8"><span class="icon-box s">${ic(ikonBiaya(b.kategori), 'sm')}</span><div><div class="strong ${b.batal ? 'coret' : ''}">${esc(b.kategori)}</div><div class="small muted">${esc(b.keterangan || '—')} · ${esc(b.oleh || '')}</div><div class="mt-4">${badgeLini(b.lini, true)}</div>${b.batal ? `<div class="xs bad mt-4">Dibatalkan ${esc(b.dibatalkanOleh || '')}: ${esc(b.alasanBatal || '')}</div>` : ''}${b.galat ? `<div class="xs bad mt-4">${esc(b.galat)}</div>` : ''}</div></div></td><td data-l="Nominal" class="r"><b class="${b.batal ? 'coret' : ''}">${rp(b.nominal)}</b></td><td data-l="Status">${b.pending ? syncHTML(b.sync) : b.batal ? badgeStatus('BATAL') : syncHTML('ok')}</td><td class="r" data-l="">${bolehUbah(b) ? `<button class="btn ghost icon-only sm" data-edit="${esc(b.id)}" aria-label="Ubah">${ic('edit', 'sm')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : kosongHTML('Belum ada biaya pada tanggal ini.', 'receipt')}</div>
          </div>
        </div></div>`;
      animasiBatang(el); form(); P.segar(); barPilih();
      if (lama && $('#nom', el)) { $('#kat', el).value = lama.kat; $('#nom', el).value = lama.nom; $('#ket', el).value = lama.ket; if (lama.fokus && $('#' + lama.fokus, el)) $('#' + lama.fokus, el).focus({ preventScroll: true }); }
    };
    const form = () => {
      const f = $('#form', el), b = edit || {}, K = kats();
      const lp = edit ? liniDari(b.lini) : liniPilih;
      const katAwal = b.kategori || (K[0] || {}).nama;
      const mati = !bolehCatat() && !edit;
      f.innerHTML = `<div class="card-head"><div><h3>${edit ? 'Ubah biaya' : 'Catat biaya'}</h3><div class="sub">${edit ? '#' + esc(edit.id) : tgl(tanggal, 'EEEE, d MMM yyyy')}</div></div></div>
        <div class="col">
          ${cepat().length && !edit ? `<div class="field"><label>Isi cepat</label><div class="chips">${cepat().map((c, i) => `<button type="button" class="chip" data-cepat="${i}" ${mati ? 'disabled' : ''}>${esc(c.label)} <span class="n">${rp(c.nominal)}</span></button>`).join('')}</div></div>` : ''}
          <div class="field"><label>Masuk pembukuan</label><div class="pill-pilih" role="radiogroup" aria-label="Masuk pembukuan">${[LINI_SEDUH, LINI_ICE].map((l) => `<label><input type="radio" name="lini-biaya" value="${l}" ${l === lp ? 'checked' : ''} ${mati ? 'disabled' : ''}><span><i class="lini-dot ${l === LINI_ICE ? 'ice' : ''}"></i>${l}</span></label>`).join('')}</div><div class="xs muted mt-4">Listrik, galon, gaji staff, makan → Seduh Hangat. Biaya khusus Ice (es batu, stiker/segel botol) → Varian Ice.</div></div>
          <div class="field"><label>Kategori</label><select class="input" id="kat" ${mati ? 'disabled' : ''}>${K.map((k) => `<option value="${esc(k.nama)}" ${k.nama === katAwal ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></div>
          <div class="field"><label>Nominal <span class="hint" id="acuan"></span></label><div class="input-rp"><span>Rp</span><input class="input" id="nom" inputmode="numeric" placeholder="0" value="${b.nominal ? fmtNum(b.nominal) : ''}" ${mati ? 'disabled' : ''}></div></div>
          <div class="field"><label>Keterangan</label><textarea class="input" id="ket" placeholder="mis. isi ulang 4 galon air rebusan" ${mati ? 'disabled' : ''}>${esc(b.keterangan || '')}</textarea></div>
          <div class="row"><button class="btn" data-act="reset">${edit ? 'Batal ubah' : 'Kosongkan'}</button><button class="btn primary grow" data-act="simpan" ${mati ? 'disabled' : ''}>${ic('check', 'sm')}${edit ? 'Simpan perubahan' : 'Simpan biaya'}</button></div>
          <div class="sum-row mt-8"><span class="small muted">Nominal acuan</span></div>${K.map((k) => `<div class="sum-row"><span class="row gap-8 small">${ic(ikonBiaya(k.nama), 'sm')}${esc(k.nama)}</span><span class="v small">${rp(k.acuan)}</span></div>`).join('')}
        </div>`;
      const nom = $('#nom', f), kat = $('#kat', f);
      const acuan = () => { const k = K.find((x) => x.nama === kat.value); $('#acuan', f).textContent = k ? 'acuan ' + rp(k.acuan) : ''; };
      acuan(); kat.onchange = acuan;
      nom.addEventListener('input', () => angkaRp(nom, 'Nominal'));
      $$('[name=lini-biaya]', f).forEach((r) => r.onchange = () => { if (!edit) liniPilih = r.value; });
      $$('[data-cepat]', f).forEach((c) => c.onclick = () => { const x = cepat()[+c.dataset.cepat]; kat.value = x.kategori; nom.value = fmtNum(x.nominal); $('#ket', f).value = x.ket || ''; acuan(); $$('[data-cepat]', f).forEach((y) => y.classList.toggle('on', y === c)); });
    };
    const simpan = async (btn) => {
      const nomInp = $('#nom', el), nominal = angkaRp(nomInp, 'Nominal');
      if (nominal <= 0) { nomInp.classList.add('err'); return toast('Isi nominal biaya lebih dari 0.', 'warning'); }
      const lr = $('[name=lini-biaya]:checked', el);
      const d = { id: edit ? edit.id : 'EXP-' + tanggal.replace(/-/g, '') + '-' + uid(4), tanggal: edit ? edit.tanggal : tanggal, kategori: $('#kat', el).value, nominal, keterangan: $('#ket', el).value.trim(), lini: lr ? lr.value : LINI_SEDUH };
      const pf = plafon();
      if (pf && !Store.sup() && !Store.aturan.lewatiPlafon && daftar().filter((b) => b.id !== d.id && !b.batal).reduce((a, b) => a + b.nominal, 0) + nominal > pf) return toast('Melebihi plafon harian ' + rp(pf) + '. Minta Superadmin untuk mencatat.', 'error', 'Plafon terlampaui');
      const r = await tulis('biaya.simpan', d, { btn, teks: 'Menyimpan biaya…', antre: edit ? null : 'Biaya ' + d.kategori });
      if (r.success) { edit = null; if (!r.offline) await muat(true); else gambar(); }
    };
    const muat = (force) => new Promise((res) => {
      const c = Cache.get(Cache.key('hari', { tanggal })); data = c ? c.d : (tanggal === hariIni() && Store.hariIni && Store.hariIni.tanggal === tanggal ? Store.hariIni : null);
      gambar();
      pakai('hari', { tanggal }, (d) => { data = d; if (tanggal === hariIni()) Store.set({ hariIni: d }); if (!edit) gambar(true); }, { maxAge: force ? 0 : 15000, force, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } }).finally(res);
    });
    TglKerja.pasang(el, tanggal, (v) => { tanggal = v; edit = null; P.kosongkan(); history.replaceState(null, '', '#/biaya?t=' + v); muat(false); });
    el.addEventListener('click', async (e) => {
      if (e.target.closest('td.ck, th.ck')) return;
      const ed = e.target.closest('[data-edit]'); if (ed) { edit = daftar().find((b) => b.id === ed.dataset.edit); form(); $('#form', el).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      const a = e.target.closest('[data-act], [data-bulk]'); if (!a) return;
      if (a.dataset.bulk === 'batal-pilih') return P.kosongkan();
      if (a.dataset.bulk === 'batal') { const r = await batalkanData(P.ids().map((id) => ({ jenis: 'BIAYA', id })), { contoh: 'mis. biaya tercatat dua kali' }); if (r && r.success) { P.kosongkan(); muat(true); } return; }
      if (a.dataset.act === 'simpan') simpan(a);
      if (a.dataset.act === 'reset') { edit = null; form(); }
      if (a.dataset.act === 'atur') aturKategoriBiaya(() => { gambar(); });
      if (a.dataset.act === 'cetak') { const rows = daftar().filter((b) => !b.batal && !b.pending); const rs = rows.map((b) => Object.assign({}, b, { lini: liniDari(b.lini) })); unduhPDF('Biaya-' + tanggal, 'Biaya operasional ' + tgl(tanggal, 'd MMMM yyyy'), [{ k: 'lini', l: 'Pembukuan' }, { k: 'kategori', l: 'Kategori' }, { k: 'keterangan', l: 'Keterangan' }, { k: 'oleh', l: 'Dicatat oleh' }, { k: 'nominal', l: 'Nominal', t: 'rp' }], rs, [['Biaya Seduh Hangat', rp(rs.filter((b) => b.lini === LINI_SEDUH).reduce((x, b) => x + b.nominal, 0))], ['Biaya Varian Ice', rp(rs.filter((b) => b.lini === LINI_ICE).reduce((x, b) => x + b.nominal, 0))], ['Total biaya', rp(rs.reduce((x, b) => x + b.nominal, 0))]]); }
    });
    muat(false);
    const on = () => { if (!edit) gambar(true); }; document.addEventListener('antrean', on); document.addEventListener('boot', on);
    return () => { document.removeEventListener('antrean', on); document.removeEventListener('boot', on); };
  }
};
/* Superadmin: atur kategori biaya & tombol cepat langsung dari halaman biaya */
function aturKategoriBiaya(selesai) {
  let kb = JSON.parse(JSON.stringify((Store.opsi || {}).kategoriBiaya || [])), tc = JSON.parse(JSON.stringify((Store.opsi || {}).tombolCepat || []));
  const m = Modal.open({ title: 'Kategori biaya operasional', sub: 'Berlaku untuk semua pengguna. Nominal acuan hanya petunjuk di form.', size: 'lg', body: '<div id="kb-isi"></div>', foot: `<button class="btn" data-b>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}Simpan</button>` });
  const gb = () => {
    $('#kb-isi', m.el).innerHTML = `<div class="card-head"><h3>Kategori</h3><button class="btn sm" data-tk>${ic('plus', 'sm')}Kategori</button></div>${kb.map((x, i) => `<div class="row li" data-kb="${i}"><input class="input grow" data-f="nama" value="${esc(x.nama)}" placeholder="Nama kategori" aria-label="Nama kategori"><div class="input-rp" style="width:150px"><span>Rp</span><input class="input" data-f="acuan" inputmode="numeric" value="${x.acuan ? fmtNum(x.acuan) : ''}" placeholder="0" aria-label="Nominal acuan"></div><button class="btn ghost icon-only sm" data-hk="${i}" aria-label="Hapus">${ic('trash', 'sm')}</button></div>`).join('')}
      <div class="card-head mt-16"><div><h3>Tombol cepat</h3><div class="sub">Satu ketukan di form biaya</div></div><button class="btn sm" data-tt>${ic('plus', 'sm')}Tombol</button></div>${tc.map((x, i) => `<div class="row wrap li" data-tc="${i}"><input class="input" style="width:110px" data-f="label" value="${esc(x.label || '')}" placeholder="Label"><select class="input" style="width:200px" data-f="kategori">${kb.map((k) => `<option ${k.nama === x.kategori ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select><div class="input-rp" style="width:130px"><span>Rp</span><input class="input" data-f="nominal" inputmode="numeric" value="${x.nominal ? fmtNum(x.nominal) : ''}"></div><input class="input grow" data-f="ket" value="${esc(x.ket || '')}" placeholder="Keterangan otomatis"><button class="btn ghost icon-only sm" data-ht="${i}" aria-label="Hapus">${ic('trash', 'sm')}</button></div>`).join('')}`;
  };
  const baca = () => {
    $$('[data-kb]', m.el).forEach((r) => { const x = kb[+r.dataset.kb]; x.nama = $('[data-f=nama]', r).value.trim(); x.acuan = parseRp($('[data-f=acuan]', r).value); });
    $$('[data-tc]', m.el).forEach((r) => { const x = tc[+r.dataset.tc]; x.label = $('[data-f=label]', r).value.trim(); x.kategori = $('[data-f=kategori]', r).value; x.nominal = parseRp($('[data-f=nominal]', r).value); x.ket = $('[data-f=ket]', r).value.trim(); });
  };
  gb();
  m.el.addEventListener('input', (e) => { if (/acuan|nominal/.test(e.target.dataset.f || '')) angkaRp(e.target, 'Nominal'); });
  m.el.addEventListener('click', (e) => {
    if (e.target.closest('[data-tk]')) { baca(); kb.push({ nama: '', acuan: 0, ikon: 'truck' }); gb(); $$('[data-kb] [data-f=nama]', m.el).pop().focus(); }
    if (e.target.closest('[data-tt]')) { baca(); tc.push({ label: '', kategori: (kb[0] || {}).nama, nominal: 0, ket: '' }); gb(); }
    const hk = e.target.closest('[data-hk]'); if (hk) { baca(); kb.splice(+hk.dataset.hk, 1); gb(); }
    const ht = e.target.closest('[data-ht]'); if (ht) { baca(); tc.splice(+ht.dataset.ht, 1); gb(); }
  });
  $('[data-b]', m.el).onclick = () => m.close();
  $('[data-ok]', m.el).onclick = async (e) => {
    baca();
    const K = kb.filter((x) => x.nama); if (!K.length) return toast('Minimal satu kategori biaya.', 'warning');
    if (new Set(K.map((x) => x.nama.toLowerCase())).size !== K.length) return toast('Ada nama kategori yang sama.', 'warning');
    const r = await tulis('pengaturan.simpan', { nilai: { KATEGORI_BIAYA: K, TOMBOL_CEPAT_BIAYA: tc.filter((x) => x.label && x.nominal > 0) } }, { btn: e.currentTarget, teks: 'Menyimpan kategori…' });
    if (r.success) { await App.segarkanBoot(); m.close(); selesai && selesai(); }
  };
}

/* ============================== PREVIEW & CLOSING (2 buku kas, 1x klik) ============================== */
Pages.closing = {
  render(el, q) {
    let tanggal = TglKerja.get(q), d = null;
    el.innerHTML = `${kepala({ judul: 'Preview & closing', desc: 'Periksa buku Kas Seduh Hangat dan Kas Varian Ice, lalu tekan Closing & Kunci — kedua buku dikunci sekaligus. Setelah dikunci, data tanggal itu tidak bisa diubah.' })}<div id="tbar"></div><div id="isi" class="mt-12"></div>`;
    const isi = $('#isi', el);
    const tabelJual = (p, lini) => {
      const items = (p.items || []).filter((i) => liniDari(i.lini) === lini);
      if (!items.length) return '';
      const J = []; items.forEach((i) => { if (!J.includes(i.jenis)) J.push(i.jenis); });
      const vis = (Store.opsi.jenisPesanan || []); J.sort((a, b) => vis.indexOf(a) - vis.indexOf(b));
      const per = {}; items.forEach((i) => { const k = i.id + '|' + i.harga; const x = per[k] || (per[k] = { nama: i.nama, harga: i.harga, q: {}, cup: 0, sub: 0 }); x.q[i.jenis] = (x.q[i.jenis] || 0) + i.qty; x.cup += i.qty; x.sub += i.subtotal; });
      const rows = Object.values(per), sat = lini === LINI_ICE ? 'Botol' : 'Cup';
      const multi = J.length > 1 || (J.length === 1 && J[0]);
      return `<div class="lini-sec ${lini === LINI_ICE ? 'ice' : ''} mt-8"><div class="row gap-8 mb-8"><b class="small">${lini}</b><span class="xs muted">${rows.reduce((a, x) => a + x.cup, 0)} ${sat.toLowerCase()}</span></div><div class="table-wrap"><table class="tbl compact"><thead><tr><th>Menu</th><th class="r">Harga</th>${multi ? J.map((j) => `<th class="c">${esc(j || sat)}</th>`).join('') : ''}<th class="c">${sat}</th><th class="r">Subtotal</th></tr></thead><tbody>${rows.map((x) => `<tr><td>${esc(x.nama)}</td><td class="r tnum">${rp(x.harga)}</td>${multi ? J.map((j) => `<td class="c tnum">${x.q[j] || ''}</td>`).join('') : ''}<td class="c tnum strong">${x.cup}</td><td class="r tnum">${rp(x.sub)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td class="strong">Total</td><td></td>${multi ? J.map((j) => `<td class="c tnum strong">${rows.reduce((a, x) => a + (x.q[j] || 0), 0)}</td>`).join('') : ''}<td class="c tnum strong">${rows.reduce((a, x) => a + x.cup, 0)}</td><td class="r tnum strong">${rp(rows.reduce((a, x) => a + x.sub, 0))}</td></tr></tfoot></table></div></div>`;
    };
    /* Kartu buku kas per lini: Staff melihat hasil hari itu; peran berizin keuangan melihat saldo kas lengkap */
    const kartuKas = (k) => {
      const ice = k === 'I', lini = ice ? LINI_ICE : LINI_SEDUH, r = d.ringkas[k] || {}, kas = d.kas ? d.kas[k] : null, sat = ice ? 'botol' : 'cup';
      const baris = (l, v, cls, sub) => `<div class="kas-row ${cls || ''}"><span>${l}${sub ? `<div class="xs muted">${sub}</div>` : ''}</span><b>${v}</b></div>`;
      let isiK = baris('Terjual', fmtNum(r.qty || 0) + ' ' + sat) + baris('Penjualan menu', rp(r.omset || 0));
      if (!ice) isiK += baris('Tips', rp(r.tips || 0));
      isiK += baris('Biaya operasional', r.ops ? '−' + rp(r.ops) : rp(0), r.ops ? 'minus' : '');
      if (!kas) isiK += baris('<b>Hasil bersih</b>', rp(r.bersih || 0), 'total');
      else {
        const acara = ice ? d.kas.acaraI : d.kas.acaraS;
        isiK = baris('Saldo awal', rp(kas.saldoAwal)) + isiK;
        if (acara) isiK += baris('Pembayaran pesanan acara', '+' + rp(acara));
        isiK += baris('Belanja bahan ' + (ice ? 'Ice' : 'Seduh'), kas.bahan ? '−' + rp(kas.bahan) : rp(0));
        if (kas.alat) isiK += baris('Belanja alat dari kas ini', '−' + rp(kas.alat), '', 'Masuk aset, tidak mengurangi laba');
        if (kas.talangan) isiK += baris('Talangan dari Dana Aset', '+' + rp(kas.talangan), '', 'Menambah kas, bukan omset/laba');
        isiK += baris('<b>Saldo akhir ' + (ice ? 'Kas Ice' : 'Kas Seduh') + '</b>', rp(kas.saldoAkhir), 'total');
      }
      return `<div class="card kas-card ${ice ? 'ice' : ''}"><div class="kas-head"><span class="ico">${ic(ice ? 'drop' : 'cup', 'sm')}</span><div class="grow"><h3>Kas ${lini}</h3><div class="xs muted">${tgl(tanggal, 'EEEE, d MMM yyyy')}</div></div></div>${isiK}</div>`;
    };
    const gambar = () => {
      $('#tbar', el).innerHTML = TglKerja.bar(tanggal, { judul: 'Tanggal yang di-preview', status: d ? badgeStatus(statusHari(d)) : '' });
      if (!d) { isi.innerHTML = '<div class="kas-duo"><div class="skel h-200"></div><div class="skel h-200"></div></div>'; return; }
      const p = d.penjualan, r = d.ringkas, lock = d.terkunci;
      const pq = Antrean.list().filter((x) => (x.data.tanggal || hariIni()) === tanggal).length;
      const biaya = (d.biaya || []).filter((b) => !b.batal), kas = d.kas;
      const adaData = !!p || biaya.length > 0;
      const bisaKunci = !lock && adaData && !(d.belumClosing || []).length && !pq && !(d.libur && !biaya.length);
      const labelKunci = tanggal === hariIni() ? 'Closing & Kunci Hari Ini (1x Klik)' : 'Closing & Kunci ' + tgl(tanggal, 'd MMM') + ' (1x Klik)';
      isi.innerHTML = `<div class="stack">
        ${(d.belumClosing || []).length ? `<div class="notice">${ic('alert')}<div class="grow"><b>${d.belumClosing.length} tanggal sebelumnya belum di-closing.</b><div class="small">Closing harus berurutan dari tanggal paling lama.</div><div class="chips mt-8">${d.belumClosing.slice(0, 8).map((t) => `<a class="chip" href="#/closing?t=${t}">${tgl(t, 'EEE, d MMM')}</a>`).join('')}</div></div></div>` : ''}
        ${pq ? `<div class="notice danger">${ic('cloud')}<div class="grow"><b>${pq} data tanggal ini belum terkirim (Pending/Gagal).</b><div class="small">Kirim dulu sebelum closing agar angka lengkap.</div></div><button class="btn sm" data-act="sync">${ic('refresh', 'sm')}Lihat & kirim</button></div>` : ''}
        ${d.libur ? `<div class="notice">${ic('calendar')}<div class="grow"><b>Tanggal ini ditandai libur.</b><div class="small">${esc(d.libur.keterangan || '')}${biaya.length ? ' · Ada biaya tercatat, tanggal ini tetap bisa di-closing.' : ' · Tidak perlu di-closing.'}</div></div></div>` : ''}
        <div class="kas-duo">${kartuKas('S')}${kartuKas('I')}</div>
        <div class="grid g-main-l">
          <div class="stack">
            <div class="card"><div class="card-head"><div><h3>Hasil penjualan</h3><div class="sub">${p ? 'Dicatat ' + esc(p.oleh || '-') + (p.diubah ? ' · diperbarui ' + esc(relatif(p.diubah)) : '') : 'Belum ada penjualan'}</div></div>${!lock && !d.libur && TglKerja.bolehCatat(tanggal) ? `<a class="btn sm" href="#/penjualan?t=${tanggal}">${ic('edit', 'sm')}${p ? 'Ubah' : 'Catat'}</a>` : ''}</div>
              ${p ? tabelJual(p, LINI_SEDUH) + tabelJual(p, LINI_ICE) + `<div class="mt-12"><div class="sum-row"><span>Penjualan menu</span><span class="v">${rp(p.omset)}</span></div><div class="sum-row"><span>Tips <span class="xs muted">(Seduh Hangat)</span></span><span class="v">${rp(p.tips)}</span></div>${p.acaraLama ? `<div class="sum-row"><span>Omset acara (catatan lama)</span><span class="v">${rp(p.acaraLama)}</span></div>` : ''}<div class="sum-row hl-ok"><span>Total masuk penjualan</span><span class="v">${rp(p.masuk)}</span></div>${Object.keys(p.rincian || {}).length > 1 || (Store.opsi.metodeAktif !== false && Object.keys(p.rincian || {}).length) ? `<div class="small muted mt-8">Rincian pembayaran</div>${Object.keys(p.rincian).filter((k) => p.rincian[k]).map((k) => `<div class="sum-row"><span class="small">${esc(k)}</span><span class="v small">${rp(p.rincian[k])}</span></div>`).join('')}` : ''}${p.catatan ? `<p class="small muted mt-8">Catatan: ${esc(p.catatan)}</p>` : ''}</div>` : kosongHTML(d.libur ? 'Tanggal libur.' : 'Penjualan tanggal ini belum dicatat.', 'cup')}</div>
            <div class="card"><div class="card-head"><div><h3>Biaya operasional</h3><div class="sub">${biaya.length} catatan</div></div>${!lock && TglKerja.bolehCatat(tanggal) ? `<a class="btn sm" href="#/biaya?t=${tanggal}">${ic('plus', 'sm')}Biaya</a>` : ''}</div>
              ${biaya.length ? biaya.map((b) => `<div class="li"><span class="icon-box s">${ic(ikonBiaya(b.kategori), 'sm')}</span><div class="grow"><div class="t">${esc(b.kategori)} ${badgeLini(b.lini, true)}</div><div class="s truncate">${esc(b.keterangan || '—')}</div></div><b class="tnum">${rp(b.nominal)}</b></div>`).join('') + `<div class="sum-row mt-8"><span class="strong">Total biaya</span><span class="v">${rp(r.ops)}</span></div>` : kosongHTML('Tidak ada biaya.', 'receipt')}</div>
            ${kas && ((kas.belanjaList || []).length || (kas.bayarAcara || []).length) ? `<div class="card"><div class="card-head"><div><h3>Belanja & pesanan acara</h3><div class="sub">Ikut buku kas tanggal ini</div></div>${ic('shield', 'sm muted')}</div>
              ${(kas.belanjaList || []).map((n) => `<div class="li"><span class="icon-box s">${ic('bag', 'sm')}</span><div class="grow"><div class="t">${esc(n.id)} · ${esc(n.sumber || '')}</div><div class="s truncate">${esc(n.items.map((i) => i.nama).join(', '))}</div></div><div class="r"><b class="tnum">${rp(n.total)}</b><div class="xs muted">${[n.bahanS ? 'Seduh ' + rp(n.bahanS) : '', n.bahanI ? 'Ice ' + rp(n.bahanI) : '', n.alat ? 'Alat ' + rp(n.alat) : ''].filter(Boolean).join(' · ')}</div></div></div>`).join('')}
              ${(kas.bayarAcara || []).map((b) => `<div class="li"><span class="icon-box s">${ic('gift', 'sm')}</span><div class="grow"><div class="t">${esc(b.noKwitansi)} · ${esc(b.jenis)}</div><div class="s truncate">${esc(b.untuk || '')}</div></div><b class="tnum ok">+${rp(b.nominal)}</b></div>`).join('')}</div>` : ''}
          </div>
          <div class="stack">
            <div class="card"><h3>Ringkasan ${tgl(tanggal, 'd MMM yyyy')}</h3>
              <div class="mt-12"><div class="sum-row"><span>Cup Seduh Hangat</span><span class="v">${fmtNum(r.cupS || 0)} / ${d.target || 80}</span></div><div class="meter s mt-4 ${(r.cupS || 0) >= (d.target || 80) ? 'success' : ''}"><i data-w="${Math.min(100, (r.cupS || 0) / (d.target || 80) * 100)}"></i></div>
                ${r.botol ? `<div class="sum-row mt-8"><span>Botol Varian Ice</span><span class="v">${fmtNum(r.botol)}</span></div>` : ''}
                <div class="sum-row hl-ok mt-8"><span>Total masuk penjualan</span><span class="v">${rp(r.masuk)}</span></div><div class="sum-row hl-bad"><span>Biaya operasional</span><span class="v">−${rp(r.ops)}</span></div></div>
              <div class="big-total mt-12"><div><b>Hasil bersih gabungan</b><div class="xs muted">Seduh ${rp((r.S || {}).bersih || 0)} · Ice ${rp((r.I || {}).bersih || 0)}</div></div><span class="v">${rp(r.bersih)}</span></div>
              ${kas ? `<div class="saldo-akhir mt-12"><div class="small muted">Saldo kas gabungan</div><div class="v">${rp(kas.saldoAkhir)}</div></div>` : ''}</div>
            ${lock ? `<div class="notice success">${ic('lock')}<div class="grow"><b>${d.tutupBuku ? 'Bulan ini sudah tutup buku.' : 'Kedua buku sudah di-closing & dikunci.'}</b><div class="small">${d.closing ? 'Oleh ' + esc(d.closing.oleh || '-') + ' · ' + esc(tgl(d.closing.waktu, 'd MMM yyyy, HH:mm')) + ' ' + zona() : ''}</div></div></div>`
          : `<div class="notice">${ic('lock')}<div class="small"><b>Setelah closing:</b> penjualan, biaya, belanja & pembayaran acara tanggal ini terkunci di kedua buku. Perubahan hanya setelah Superadmin membuka kunci dengan PIN (tercatat di riwayat).</div></div>`}
            ${lock ? '' : `<button class="btn dark lg block" data-act="kunci" ${bisaKunci ? '' : 'disabled'}>${ic('lock', 'sm')}${labelKunci}</button>`}
            <button class="btn block" data-act="cetak" ${adaData ? '' : 'disabled'}>${ic('download', 'sm')}Unduh ringkasan (PDF)</button>
            ${lock && d.bolehKoreksi && !d.tutupBuku ? `<button class="btn danger block" data-act="buka">${ic('unlock', 'sm')}Buka kunci (PIN)</button>` : ''}
          </div>
        </div></div>`;
      animasiBatang(el);
    };
    const muat = (force) => { const c = Cache.get(Cache.key('closing.status', { tanggal })); d = c ? c.d : null; gambar(); return pakai('closing.status', { tanggal }, (x) => { d = x; gambar(); }, { maxAge: force ? 0 : 10000, force, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } }); };
    TglKerja.pasang(el, tanggal, (v) => { tanggal = v; history.replaceState(null, '', '#/closing?t=' + v); muat(false); });
    el.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-act]'); if (!a || !d) return;
      if (a.dataset.act === 'sync') bukaStatusSinkron();
      if (a.dataset.act === 'kunci') {
        if (Antrean.list().length) { toast('Kirim dulu data Pending/Gagal sebelum closing.', 'warning'); return bukaStatusSinkron(); }
        const r0 = d.ringkas, S = r0.S || {}, I = r0.I || {};
        if (!(await konfirmasi({ title: 'Closing & kunci ' + tgl(tanggal, 'd MMMM yyyy') + '?', text: `<b>Seduh Hangat:</b> ${fmtNum(S.qty || 0)} cup · masuk ${rp(S.masuk || 0)} · biaya ${rp(S.ops || 0)}<br><b>Varian Ice:</b> ${fmtNum(I.qty || 0)} botol · masuk ${rp(I.masuk || 0)} · biaya ${rp(I.ops || 0)}<br>Kedua buku kas dikunci sekaligus dan tidak bisa diubah lagi.`, ok: 'Closing & kunci', ikon: 'lock' }))) return;
        const r = await tulis('closing.kunci', { tanggal }, { btn: a, teks: 'Mengunci kedua buku kas…' });
        if (r.success) { Cache.basi(); App.segarkanBoot(); if (tanggal === hariIni()) App.muatHariIni(); muat(true); }
        else if (r.code === 'SUDAH') muat(true);
      }
      if (a.dataset.act === 'buka') {
        const alasan = await mintaTeks({ title: 'Buka kunci ' + tgl(tanggal, 'd MMM yyyy'), label: 'Alasan (tercatat di riwayat)', placeholder: 'mis. ada penjualan yang terlewat', min: 5, area: true, ok: 'Lanjut', catatan: 'Membuka kunci selalu meminta PIN Anda. Setelah diperbaiki, lakukan closing ulang.' });
        if (!alasan) return;
        const r = await tulis('closing.buka', { tanggal, alasan }, { btn: a, teks: 'Membuka kunci…', pinSelalu: true, pinSub: 'Membuka kunci tanggal yang sudah di-closing wajib PIN.' });
        if (r.success) { Cache.basi(); muat(true); }
      }
      if (a.dataset.act === 'cetak') {
        const p = d.penjualan || { items: [], omset: 0, tips: 0, masuk: 0 }, kol = [{ k: 'l', l: 'Uraian' }, { k: 'v', l: 'Nilai', t: 'rp' }], bagian = [];
        [LINI_SEDUH, LINI_ICE].forEach((l) => {
          const k = l === LINI_ICE ? 'I' : 'S', rows = [];
          const it = p.items.filter((i) => liniDari(i.lini) === l);
          if (it.length) { rows.push({ _judul: 'Penjualan menu' }); it.forEach((i) => rows.push({ l: i.nama + (i.jenis ? ' · ' + i.jenis : '') + ' (' + i.qty + ' × ' + rp(i.harga) + ')', v: i.subtotal })); }
          if (l === LINI_SEDUH && p.tips) rows.push({ l: 'Tips', v: p.tips });
          const by = (d.biaya || []).filter((b) => !b.batal && liniDari(b.lini) === l);
          if (by.length) { rows.push({ _judul: 'Biaya operasional' }); by.forEach((b) => rows.push({ l: b.kategori + (b.keterangan ? ' — ' + b.keterangan : ''), v: -b.nominal })); }
          const ring = [['Hasil bersih ' + l, rp((d.ringkas[k] || {}).bersih || 0)]];
          if (d.kas) ring.push(['Saldo awal Kas ' + (k === 'I' ? 'Ice' : 'Seduh'), rp(d.kas[k].saldoAwal)], ['Saldo akhir Kas ' + (k === 'I' ? 'Ice' : 'Seduh'), rp(d.kas[k].saldoAkhir)]);
          bagian.push({ judul: l, sub: k === 'I' ? fmtNum(d.ringkas.botol || 0) + ' botol' : fmtNum(d.ringkas.cupS || 0) + ' cup', warna: k === 'I' ? 'ice' : 'emas', kolom: kol, baris: rows, ringkasan: ring });
        });
        const rg = [['Hasil bersih gabungan', rp(d.ringkas.bersih)]];
        if (d.kas) rg.push(['Saldo akhir gabungan', rp(d.kas.saldoAkhir)]);
        rg.push(['Status', d.terkunci ? 'Dikunci' : 'Belum dikunci']);
        const semua = bagian.reduce((a, b) => a.concat(b.baris.filter((r) => !r._judul)), []);
        unduhPDF('Ringkasan-' + tanggal, 'Ringkasan penjualan ' + tgl(tanggal, 'EEEE, d MMMM yyyy'), kol, semua, rg, { bagian });
      }
    });
    muat(false);
    const on = () => muat(true); document.addEventListener('antrean', on);
    return () => document.removeEventListener('antrean', on);
  }
};

/* ============================== KALENDER JUALAN & LIBUR ============================== */
Pages.kalender = {
  render(el, q) {
    let bulan = /^\d{4}-\d{2}/.test(q.t || '') ? q.t.slice(0, 7) : (q.b || hariIni().slice(0, 7)), data = null;
    el.innerHTML = `${kepala({ judul: 'Kalender jualan', desc: 'Pantau hari jualan dan hari libur setiap bulan. Ketuk tanggal untuk menandai libur (wajib keterangan) atau membuka catatannya.', acts: `<button class="btn" data-act="pdf">${ic('download', 'sm')}Unduh bulan ini</button>` })}<div id="isi"></div>`;
    const isi = $('#isi', el);
    const namaB = (b) => BULAN[+b.slice(5, 7) - 1] + ' ' + b.slice(0, 4);
    const gambar = () => {
      const kepalaBulan = `<div class="row between mb-12"><button class="btn sm" data-bl="-1">${ic('chev-l', 'sm')}${namaB(addDays(bulan + '-01', -1).slice(0, 7))}</button><h2>${namaB(bulan)}</h2><button class="btn sm" data-bl="1" ${bulan >= hariIni().slice(0, 7) ? 'disabled' : ''}>${namaB(addDays(bulan + '-28', 5).slice(0, 7))}${ic('chev-r', 'sm')}</button></div>`;
      if (!data) { isi.innerHTML = `<div class="card">${kepalaBulan}<div class="skel h-200"></div></div>`; return; }
      const s = data.ringkas, awal = (dowOf(bulan + '-01') + 6) % 7;
      const sel = data.hari.map((h) => {
        const n = +h.tanggal.slice(8, 10), ini = h.tanggal === hariIni();
        const isiSel = h.status === 'jualan' ? `<div class="kc-v">${h.cup} <small>cup</small></div><div class="kc-s">${rpK(h.penjualan)}</div>` : h.status === 'libur' ? `<div class="kc-s">Libur</div><div class="kc-k">${esc(h.keterangan)}</div>` : h.status === 'kosong' ? '<div class="kc-s">Belum dicatat</div>' : '';
        return `<button class="kc ${h.status} ${ini ? 'ini' : ''}" data-hari="${h.tanggal}" ${h.status === 'mendatang' || h.status === 'sebelum' ? 'disabled' : ''}><div class="row between"><b>${n}</b>${h.closing === 'Terkunci' ? ic('lock', 'sm') : ''}</div>${isiSel}</button>`;
      }).join('');
      isi.innerHTML = `<div class="grid g-main">
        <div class="card">${kepalaBulan}
          <div class="kal"><div class="kh">Sen</div><div class="kh">Sel</div><div class="kh">Rab</div><div class="kh">Kam</div><div class="kh">Jum</div><div class="kh">Sab</div><div class="kh">Min</div>${'<div class="kc kosongan"></div>'.repeat(awal)}${sel}</div>
          <div class="legend-row xs muted mt-12"><span><i style="background:var(--c-success)"></i>Jualan</span><span><i style="background:var(--c-muted)"></i>Libur</span><span><i style="background:var(--c-warning)"></i>Belum dicatat</span><span>${ic('lock', 'sm')} sudah dikunci</span></div></div>
        <div class="stack">
          <div class="card"><h3>Ringkasan ${namaB(bulan)}</h3><div class="grid g-3 mt-12" style="gap:8px">${[['Hari jualan', s.jualan, 'ok'], ['Hari libur', s.libur, ''], ['Belum dicatat', s.kosong, 'warn']].map((x) => `<div class="inset center"><div class="kpi-val ${x[2]}" style="font-size:26px">${x[1]}</div><div class="xs muted">${x[0]}</div></div>`).join('')}</div>
            <div class="sum-row mt-12"><span>Total cup</span><span class="v">${fmtNum(s.cup)}</span></div><div class="sum-row"><span>Penjualan (menu + tips)</span><span class="v">${rp(s.penjualan)}</span></div><div class="sum-row"><span>Rata-rata per hari jualan</span><span class="v">${s.jualan ? fmtNum(s.cup / s.jualan, 1) + ' cup' : '—'}</span></div></div>
          <div class="card"><div class="card-head"><h3>Daftar hari libur</h3><span class="badge plain">${data.daftarLibur.length}</span></div>${data.daftarLibur.length ? data.daftarLibur.map((l) => `<div class="li"><span class="icon-box s">${ic('calendar', 'sm')}</span><div class="grow"><div class="t">${tgl(l.tanggal, 'EEEE, d MMM')}</div><div class="s">${esc(l.keterangan)} · ${esc(l.oleh)}</div></div>${Store.punya('kalender') ? `<button class="btn xs ghost" data-hari="${l.tanggal}">Ubah</button>` : ''}</div>`).join('') : kosongHTML('Tidak ada hari libur.', 'calendar')}</div>
        </div></div>`;
    };
    const muat = () => { const c = Cache.get(Cache.key('kalender', { bulan })); data = c ? c.d : null; gambar(); pakai('kalender', { bulan }, (d) => { data = d; gambar(); }, { maxAge: 15000, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } }); };
    const bukaHari = (t) => {
      const h = data.hari.find((x) => x.tanggal === t) || {};
      const boleh = Store.punya('kalender');
      const m = Modal.open({ title: tgl(t, 'EEEE, d MMMM yyyy'), sub: h.status === 'jualan' ? h.cup + ' cup · ' + rp(h.penjualan) + (h.closing === 'Terkunci' ? ' · dikunci' : '') : h.status === 'libur' ? 'Ditandai libur oleh ' + esc(h.oleh) : 'Belum ada penjualan', size: 'sm',
        body: h.status === 'jualan' ? `<div class="col gap-8">${Store.punya('penjualan') ? `<a class="btn block" href="#/penjualan?t=${t}">${ic('cup', 'sm')}Buka catatan penjualan</a>` : ''}${Store.punya('closing') ? `<a class="btn block" href="#/closing?t=${t}">${ic('eye', 'sm')}Preview & closing</a>` : ''}</div>`
          : `${boleh ? `<div class="field"><label>Keterangan libur <span class="hint">wajib</span></label><textarea class="input" id="lb-ket" placeholder="mis. hujan deras seharian, pemilik sakit, libur hari raya">${esc(h.keterangan || '')}</textarea></div>` : ''}${h.status !== 'libur' && Store.punya('penjualan') ? `<a class="btn block mt-12" href="#/penjualan?t=${t}">${ic('cup', 'sm')}Ternyata jualan — catat penjualan</a>` : ''}`,
        foot: h.status === 'jualan' || !boleh ? '<button class="btn" data-x2>Tutup</button>' : `${h.status === 'libur' ? `<button class="btn danger" data-hapus>${ic('trash', 'sm')}Hapus tanda libur</button>` : ''}<span class="grow"></span><button class="btn" data-x2>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}${h.status === 'libur' ? 'Simpan keterangan' : 'Tandai libur'}</button>` });
      $$('[data-x2]', m.el).forEach((b) => b.onclick = () => m.close());
      $$('a', m.el).forEach((a) => a.addEventListener('click', () => m.close()));
      const ok = $('[data-ok]', m.el); if (ok) ok.onclick = async () => { const ket = $('#lb-ket', m.el).value.trim(); if (ket.length < 3) { $('#lb-ket', m.el).classList.add('err'); return toast('Tuliskan keterangan libur (minimal 3 karakter).', 'warning'); } const r = await tulis('libur.simpan', { tanggal: t, libur: true, keterangan: ket }, { btn: ok, teks: 'Menyimpan…' }); if (r.success) { m.close(); Cache.basi(); muat(); App.segarkanBoot(); } };
      const hp = $('[data-hapus]', m.el); if (hp) hp.onclick = async () => { const r = await tulis('libur.simpan', { tanggal: t, libur: false }, { btn: hp, teks: 'Menghapus…' }); if (r.success) { m.close(); Cache.basi(); muat(); App.segarkanBoot(); } };
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bl]'); if (b) { bulan = addDays(bulan + '-15', +b.dataset.bl * 30).slice(0, 7); if (bulan > hariIni().slice(0, 7)) bulan = hariIni().slice(0, 7); history.replaceState(null, '', '#/kalender?b=' + bulan); muat(); return; }
      const h = e.target.closest('[data-hari]'); if (h && data) { bukaHari(h.dataset.hari); return; }
      const a = e.target.closest('[data-act]'); if (a && a.dataset.act === 'pdf' && data) {
        const lbl = { jualan: 'Jualan', libur: 'Libur', kosong: 'Belum dicatat', mendatang: '-', sebelum: '-' };
        unduhPDF('Kalender-' + bulan, 'Kalender jualan ' + namaB(bulan), [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'st', l: 'Status' }, { k: 'cup', l: 'Cup', t: 'num' }, { k: 'penjualan', l: 'Penjualan', t: 'rp' }, { k: 'biaya', l: 'Biaya', t: 'rp' }, { k: 'keterangan', l: 'Keterangan' }], data.hari.filter((x) => x.status !== 'mendatang').map((x) => Object.assign({}, x, { st: lbl[x.status] + (x.closing === 'Terkunci' ? ' (dikunci)' : '') })), [['Hari jualan', String(data.ringkas.jualan)], ['Hari libur', String(data.ringkas.libur)], ['Belum dicatat', String(data.ringkas.kosong)], ['Total cup', fmtNum(data.ringkas.cup)]]);
      }
    });
    muat();
    if (q.t && /^\d{4}-\d{2}-\d{2}$/.test(q.t)) { const t = q.t; const tunggu = () => { if (data) bukaHari(t); else setTimeout(tunggu, 150); }; setTimeout(tunggu, 100); }
  }
};
