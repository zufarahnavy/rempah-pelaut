/* =====================================================================
   Halaman keuangan (Superadmin / Admin berizin keuangan):
   Dashboard, Analitik penjualan, Rekap kas & laba-rugi bulanan, Laporan & unduh
   ===================================================================== */
'use strict';
const ikonBuku = { PENJUALAN: ['cup', 'success'], BIAYA: ['receipt', 'danger'], BELANJA: ['bag', 'danger'], ACARA: ['gift', 'info'] };
const LABEL_BUKU = { PENJUALAN: 'Penjualan harian', BIAYA: 'Biaya operasional', BELANJA: 'Belanja', ACARA: 'Pembayaran acara' };
ICONS.wallet = '<path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6"/><path d="M16 14h.01"/>';

/* ============================== DASHBOARD KEUANGAN ============================== */
Pages.dashboard = {
  render(el) {
    let tab = 'Semua', cari = '', hal = 1, rentang = '30';
    const gambar = (d) => {
      if (!d) { el.innerHTML = `<div class="stack"><div class="skel h-120"></div><div class="grid g-4 kpis">${'<div class="skel h-120"></div>'.repeat(4)}</div><div class="skel h-200"></div></div>`; return; }
      const k = d.kpi, app = Store.app || {}, t = hariIni(), namaBln = BULAN[+t.slice(5, 7) - 1];
      const bln = (d.tren || []).filter((x) => x.t >= awalBulan());
      let ak = 0, akC = 0, akL = 0; const sMasuk = bln.map((x) => (ak += x.masuk)), sCup = bln.map((x) => (akC += x.cup)), sLaba = bln.map((x) => (akL += x.masuk - x.ops - x.belanja));
      const t14 = (d.tren || []).slice(-14), sSaldo = []; let sal = k.saldo; for (let i = t14.length - 1; i >= 0; i--) { sSaldo.unshift(sal); sal -= (t14[i].masuk - t14[i].ops - t14[i].belanja - (k.alatKurangiSaldo ? t14[i].alat : 0)); }
      const kal = d.kalender || {}, ac = d.acara || { mendatang: [] };
      el.innerHTML = `<div class="stack anim">
        <div class="card hello">
          <div><h1>${sapaan()}, ${esc(Store.me.nama)}</h1>
            <p class="muted mt-4">${tgl(t, 'EEEE, d MMMM yyyy')} · ${esc(app.lapak || '')} · ${esc(app.lokasiSingkat || '')}</p></div>
          <div class="status-box"><span class="icon-box s ${d.kemarin && d.kemarin.status === 'Terkunci' ? 'success' : 'warning'}">${ic(d.kemarin && d.kemarin.status === 'Terkunci' ? 'lock' : 'cup', 'sm')}</span><div><div class="small muted">Kemarin</div><b>${d.kemarin && d.kemarin.status === 'Terkunci' ? 'Sudah dikunci' : d.kemarin && d.kemarin.cup ? 'Dicatat, belum dikunci' : 'Belum dicatat'}</b><div class="xs muted">${d.kemarin && d.kemarin.cup ? d.kemarin.cup + ' cup' : '—'}</div></div></div>
        </div>
        ${d.belumClosing && d.belumClosing.length ? `<div class="notice">${ic('alert')}<div class="grow"><b>${d.belumClosing.length} tanggal belum di-closing</b><div class="small">${d.belumClosing.slice(0, 6).map((x) => tgl(x, 'd MMM')).join(', ')} — saldo kas belum final.</div></div><a class="btn sm" href="#/closing?t=${d.belumClosing[0]}">${ic('lock', 'sm')}Preview & closing</a></div>` : ''}
        <div class="grid g-4 kpis">
          ${kpiHTML({ label: 'Pemasukan ' + namaBln, ikon: 'cash', cls: 'accent', val: rp(k.masukBulan), foot: deltaHTML(pct(k.masukBulan, k.masukBulanLalu)) + ' vs bulan lalu', spark: sMasuk })}
          ${kpiHTML({ label: 'Cup terjual ' + namaBln, ikon: 'cup', val: fmtNum(k.cupBulan) + ' <small>cup</small>', foot: deltaHTML(pct(k.cupBulan, k.cupBulanLalu)) + ' · ' + (k.hariJualanBulan || 0) + ' hari jualan', spark: sCup })}
          ${kpiHTML({ label: 'Saldo kas', ikon: 'wallet', val: rp(k.saldo), foot: `Belum termasuk penjualan yang belum dicatat`, spark: sSaldo })}
          ${kpiHTML({ label: 'Laba kas ' + namaBln, ikon: 'trend-up', hero: true, val: rp(k.labaBulan), foot: deltaHTML(pct(k.labaBulan, k.labaBulanLalu)) + ' vs bulan lalu', spark: sLaba })}
        </div>
        <div class="grid g-main">
          <div class="stack">
            <div class="card">
              <div class="card-head"><div><h2>Pembukuan 7 hari terakhir</h2><div class="sub">Penjualan, biaya, belanja, dan pembayaran acara</div></div><div class="search" style="min-width:220px">${ic('search')}<input class="input" id="cari" placeholder="Cari ID / keterangan…" value="${esc(cari)}"></div></div>
              <div class="chips scroll mb-12" id="tabs"></div>
              <div id="buku"></div>
            </div>
            <div class="grid g-2">
              <div class="card"><div class="card-head"><div><h3>${namaBln} ${t.slice(0, 4)}</h3><div class="sub">Hari jualan & libur</div></div><a class="link-btn small" href="#/kalender">Kalender ${ic('chev-r', 'sm')}</a></div>
                <div class="donut-wrap"><div id="donut-kal"></div>${legendaDonat([{ name: 'Jualan', value: kal.jualan || 0, color: 'var(--c-success)' }, { name: 'Libur', value: kal.libur || 0, color: 'var(--c-muted)' }, { name: 'Belum dicatat', value: kal.kosong || 0, color: 'var(--c-warning)' }], (v) => v + ' hari')}</div></div>
              <div class="card"><div class="card-head"><h3>Aktivitas terbaru</h3></div>
                <div class="timeline">${d.aktivitas.map((a) => `<div class="ev ${/CLOSING|SIMPAN|BAYAR/.test(a.aksi) ? 'ok' : /HAPUS|BUKA|BATAL/.test(a.aksi) ? 'bad' : ''}"><div class="row between"><b class="small">${esc(labelAksi(a.aksi))}</b><span class="xs muted">${esc(relatif(a.waktu))}</span></div><div class="xs muted">${esc(a.nama)} • ${esc(a.detail).slice(0, 110)}</div></div>`).join('') || kosongHTML('Belum ada aktivitas', 'history')}</div></div>
            </div>
          </div>
          <div class="stack">
            <div class="card"><div class="card-head"><div><h3>Tren pemasukan</h3><div class="sub" id="tren-sub"></div></div><div id="rg"></div></div><div class="kpi-val" id="tren-tot" style="font-size:26px"></div><div class="small mt-4" id="tren-delta"></div><div id="tren" class="mt-12"></div></div>
            <div class="card"><div class="card-head"><h3>Pesanan acara</h3><a class="link-btn small" href="#/acara">Semua ${ic('chev-r', 'sm')}</a></div>
              <div class="row between small"><span class="muted">Sisa tagihan (piutang)</span><b class="tnum">${rp(ac.piutang || 0)}</b></div><div class="row between small mt-4"><span class="muted">Diterima ${namaBln}</span><b class="tnum">${rp(ac.bulanIni || 0)}</b></div>
              <div class="mt-8">${(ac.mendatang || []).length ? ac.mendatang.map((a) => `<a class="li" href="#/acara?id=${esc(a.id)}"><span class="icon-box s">${ic('gift', 'sm')}</span><div class="grow"><div class="t">${esc(a.customer)}</div><div class="s">${esc(a.namaAcara)} · ${tgl(a.tanggalAcara, 'd MMM')}</div></div>${badgeStatus(a.status)}</a>`).join('') : kosongHTML('Belum ada acara mendatang.', 'gift')}</div></div>
            <div class="card"><div class="card-head"><h3>Menu terlaris</h3><a class="link-btn small" href="#/analitik">Semua ${ic('chev-r', 'sm')}</a></div>${hbarHTML(d.menuTop.slice(0, 5).map((m, i) => ({ name: m.nama, value: m.qty, foto: m.foto, sub: fmtNum(m.pct, 0) + '%', color: SERI[i % 5] })), { fmt: (v) => v + ' cup' })}<div class="xs muted mt-12">30 hari terakhir</div></div>
            <div class="card"><h3>Aksi cepat</h3><div class="col mt-12 gap-8">
              <a class="qa" href="#/belanja"><span class="icon-box s">${ic('bag', 'sm')}</span><div><div class="t">Catat belanja bahan & alat</div><div class="s">Nota pasar atau toko</div></div>${ic('chev-r', 'sm chev')}</a>
              <a class="qa" href="#/acara?baru=1"><span class="icon-box s">${ic('gift', 'sm')}</span><div><div class="t">Pesanan acara baru</div><div class="s">Invoice & kwitansi</div></div>${ic('chev-r', 'sm chev')}</a>
              <a class="qa" href="#/rekap"><span class="icon-box s">${ic('book', 'sm')}</span><div><div class="t">Rekap kas & laba-rugi</div><div class="s">Per hari & per bulan</div></div>${ic('chev-r', 'sm chev')}</a>
              <a class="qa" href="#/laporan"><span class="icon-box s">${ic('file', 'sm')}</span><div><div class="t">Laporan & unduh</div><div class="s">Pratinjau lalu unduh Excel/PDF</div></div>${ic('chev-r', 'sm chev')}</a></div></div>
            <div class="card"><div class="row"><span class="icon-box s">${ic('database', 'sm')}</span><div class="grow"><b>Database Google Sheets</b><div class="xs muted">Aset tercatat ${rp(d.aset.total)} (${d.aset.item} item)</div></div><button class="btn sm" data-act="sheet">${ic('ext', 'sm')}Buka</button></div></div>
          </div>
        </div></div>`;
      animasiBatang(el);
      grafikDonat($('#donut-kal', el), { items: [{ name: 'Jualan', value: kal.jualan || 0, color: 'var(--c-success)' }, { name: 'Libur', value: kal.libur || 0, color: 'var(--c-muted)' }, { name: 'Belum dicatat', value: kal.kosong || 0, color: 'var(--c-warning)' }], center: { v: kal.jualan || 0, l: 'hari jualan' }, size: 150, fmt: (v) => v + ' hari' });
      $('#rg', el).innerHTML = segHTML([{ v: '7', l: '7 hari' }, { v: '30', l: '30 hari' }], rentang);
      pasangSeg($('#rg .seg', el), (v) => { rentang = v; tren(d); });
      tren(d); buku(d);
      $('#cari', el).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); hal = 1; buku(d); }, 200));
    };
    const tren = (d) => {
      const data = rentang === '7' ? d.tren.slice(-7) : d.tren;
      const tot = data.reduce((a, x) => a + x.masuk, 0), lalu = rentang === '7' ? d.kpi.mingguLalu : null;
      $('#tren-tot', el).textContent = rp(tot);
      $('#tren-sub', el).textContent = rentang === '7' ? '7 hari terakhir' : '30 hari terakhir';
      $('#tren-delta', el).innerHTML = lalu !== null ? deltaHTML(pct(tot, lalu)) + ' <span class="muted xs">vs 7 hari sebelumnya</span>' : '<span class="muted xs">Rata-rata ' + rp(tot / data.length) + ' / hari</span>';
      grafikGaris($('#tren', el), { labels: data.map((x) => x.t), series: [{ name: 'Pemasukan', values: data.map((x) => x.masuk) }], height: 170, fmtX: (t) => rentang === '7' ? HARI[dowOf(t)].slice(0, 3) : tgl(t, 'd/M'), tipX: (t) => tgl(t, 'EEEE, d MMM'), endLabel: false, tipExtra: (i) => `<div class="r"><span>Cup</span><b>${data[i].cup}</b></div>` });
    };
    const buku = (d) => {
      const f = { Semua: () => true, Penjualan: (b) => b.jenis === 'PENJUALAN', Biaya: (b) => b.jenis === 'BIAYA', Belanja: (b) => b.jenis === 'BELANJA', Acara: (b) => b.jenis === 'ACARA' };
      $('#tabs', el).innerHTML = Object.keys(f).map((k) => `<button class="chip ${k === tab ? 'on' : ''}" data-tab="${k}">${k} <span class="n">(${d.buku.filter(f[k]).length})</span></button>`).join('');
      const rows = d.buku.filter(f[tab]).filter((b) => !cari || (b.id + ' ' + b.ket + ' ' + b.sub + ' ' + b.jenis).toLowerCase().includes(cari));
      const per = 7, page = rows.slice((hal - 1) * per, hal * per);
      $('#buku', el).innerHTML = rows.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr><th>ID / Nota</th><th>Tanggal</th><th>Keterangan</th><th class="c">Volume</th><th class="r">Nominal</th><th class="c">Status</th></tr></thead><tbody class="fade-swap">${page.map((b) => { const ik = ikonBuku[b.jenis] || ['receipt', '']; return `<tr><td data-l="ID" class="main-cell"><div class="row gap-8"><span class="icon-box s ${ik[1]}">${ic(ik[0], 'sm')}</span><div><b class="id" style="color:var(--c-text)">#${esc(b.id)}</b><div class="xs muted">${LABEL_BUKU[b.jenis] || b.jenis}</div></div></div></td><td data-l="Tanggal"><b>${tgl(b.tanggal, 'EEE, d MMM')}</b></td><td data-l="Keterangan"><div style="max-width:280px;white-space:normal" class="small strong">${esc(b.ket)}</div><div class="xs muted">${esc(b.sub)}</div></td><td data-l="Volume" class="c">${esc(b.volume)}</td><td data-l="Nominal" class="r"><b class="${b.nominal < 0 ? 'bad' : ''}">${b.nominal < 0 ? '- ' : ''}${rp(Math.abs(b.nominal))}</b></td><td data-l="Status" class="c">${badgeStatus(b.status)}</td></tr>`; }).join('')}</tbody></table></div>${pagerHTML(rows.length, hal, per, 'catatan')}` : kosongHTML('Tidak ada catatan yang cocok.', 'book');
    };
    el.onclick = async (e) => {
      const tb = e.target.closest('[data-tab]'); const d = Store.dashboard;
      if (tb && d) { tab = tb.dataset.tab; hal = 1; buku(d); return; }
      const pg = e.target.closest('[data-pg]'); if (pg && d) { hal = +pg.dataset.pg; buku(d); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'sheet') { const r = await API.call('sistem.status', {}); if (r.success) window.open(r.data.spreadsheetUrl, '_blank'); else toast(r.message, 'error'); }
    };
    gambar(Store.dashboard);
    pakai('dashboard', {}, (d) => { Store.dashboard = d; gambar(d); }, { maxAge: 30000 });
    const on = () => gambar(Store.dashboard); document.addEventListener('boot', on);
    return () => document.removeEventListener('boot', on);
  }
};
function labelAksi(a) {
  return ({ LOGIN: 'Masuk', LOGIN_GAGAL: 'Login gagal', LOGIN_GOOGLE_DITOLAK: 'Login Google ditolak', UBAH_CARA_MASUK: 'Cara masuk diubah', TAMBAH_PENGGUNA: 'Pengguna ditambahkan', UBAH_PENGGUNA: 'Pengguna diubah', RESET_PIN: 'PIN diatur Superadmin', GANTI_PIN: 'PIN diganti', PIN_TERKUNCI: 'PIN terkunci',
    UNGGAH_FOTO: 'Foto diunggah', AKTIFKAN_MENU: 'Menu diaktifkan', NONAKTIF_MENU: 'Menu dinonaktifkan', UBAH_MENU: 'Menu diperbarui', TAMBAH_MENU: 'Menu ditambahkan', HAPUS_MENU: 'Menu dihapus', UBAH_KATEGORI_MENU: 'Kategori menu diubah',
    SIMPAN_PENJUALAN: 'Penjualan harian dicatat', UBAH_PENJUALAN: 'Penjualan harian diperbarui', BATAL_PENJUALAN: 'Penjualan dibatalkan', SIMPAN_BIAYA: 'Biaya dicatat', UBAH_BIAYA: 'Biaya diubah', BATAL_BIAYA: 'Biaya dibatalkan',
    DAILY_CLOSING: 'Closing & kunci penjualan', BUKA_KUNCI_CLOSING: 'Kunci closing dibuka', KOREKSI_HARI_TERKUNCI: 'Koreksi tanggal terkunci', HITUNG_ULANG_REKAP: 'Rekap kas dihitung ulang',
    SIMPAN_BELANJA: 'Nota belanja dicatat', UBAH_BELANJA: 'Nota belanja diubah', BATAL_BELANJA: 'Nota belanja dibatalkan', TAMBAH_ASET: 'Aset ditambahkan', UBAH_ASET: 'Aset diperbarui', HAPUS_ASET: 'Aset dihapus', PULIHKAN_ASET: 'Aset dipulihkan',
    TANDAI_LIBUR: 'Hari libur ditandai', BATAL_LIBUR: 'Tanda libur dihapus', SIMPAN_ACARA: 'Pesanan acara dicatat', UBAH_ACARA: 'Pesanan acara diubah', BATAL_ACARA: 'Pesanan acara dibatalkan', BAYAR_ACARA: 'Pembayaran acara', BATAL_BAYAR: 'Pembayaran acara dibatalkan',
    TAMBAH_PAKET: 'Paket acara ditambahkan', UBAH_PAKET: 'Paket acara diubah', UBAH_PENGATURAN: 'Pengaturan diubah', SETUP_DEMO: 'Database disiapkan', IMPORT_RUN: 'Import data', MULAI_DATA_RIIL: 'Mulai data riil' }[a] || String(a).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()));
}

/* ============================== ANALITIK PENJUALAN ============================== */
Pages.analitik = {
  render(el, q) {
    let preset = q.p || '30', tampil = 'harian', dari = q.dari, sampai = q.sampai;
    const param = () => preset === 'kustom' && dari && sampai ? { dari, sampai } : Param.analitik(preset);
    el.innerHTML = `${kepala({ judul: 'Analitik penjualan', desc: 'Tren pemasukan, menu terlaris, cara bayar, hari jualan & libur, dan laba-rugi kas.', acts: `<div id="preset"></div><div class="row gap-8 hidden" id="kustom"><input type="date" class="input" id="d1" style="max-width:160px"><input type="date" class="input" id="d2" style="max-width:160px"><button class="btn primary sm" id="terap">Terapkan</button></div>` })}<div id="isi"></div>`;
    $('#preset', el).innerHTML = segHTML([{ v: '7', l: '7 hari' }, { v: '30', l: '30 hari' }, { v: '90', l: '90 hari' }, { v: 'bulan', l: 'Bulan ini' }, { v: 'kustom', l: 'Pilih tanggal' }], preset);
    pasangSeg($('#preset .seg', el), (v) => { preset = v; $('#kustom', el).classList.toggle('hidden', v !== 'kustom'); if (v !== 'kustom') muat(); });
    $('#d1', el).value = Param.analitik('30').dari; $('#d2', el).value = hariIni(); $('#d2', el).max = hariIni();
    $('#terap', el).onclick = () => { dari = $('#d1', el).value; sampai = $('#d2', el).value; if (!dari || !sampai || dari > sampai) return toast('Rentang tanggal tidak valid.', 'warning'); muat(); };
    const isi = $('#isi', el);
    const gambar = (d) => {
      const s = d.ringkas, p = d.ringkasPrev;
      const kartu = (lbl, ikon, cls, val, a, b, kebalik, sub, deret) => kpiHTML({ label: lbl, ikon, cls, val, foot: `${deltaHTML(pct(a, b), kebalik)}<span>${sub || 'vs ' + d.periode.hari + ' hari sebelumnya'}</span>`, spark: deret });
      const H = d.harian || [];
      isi.innerHTML = `<div class="stack anim">
        <div class="row wrap gap-8 small muted">${ic('calendar', 'sm')}Periode <b style="color:var(--c-text)">${tgl(d.periode.dari, 'd MMM yyyy')} – ${tgl(d.periode.sampai, 'd MMM yyyy')}</b> (${d.periode.hari} hari: ${s.hariAktif} jualan, ${s.hariLibur} libur) dibanding ${tgl(d.prev.dari, 'd MMM')} – ${tgl(d.prev.sampai, 'd MMM yyyy')}</div>
        <div class="grid g-4 kpis">
          ${kartu('Total pemasukan', 'cash', 'accent', rp(s.masuk), s.masuk, p.masuk, false, '', H.map((h) => h.masuk))}
          ${kartu('Cup terjual', 'cup', '', fmtNum(s.cup) + ' <small>cup</small>', s.cup, p.cup, false, fmtNum(s.avgCupHari, 1) + ' cup/hari jualan', H.map((h) => h.cup))}
          ${kartu('Laba kas', 'trend-up', '', rp(s.laba), s.laba, p.laba, false, 'margin ' + fmtNum(s.margin, 1) + '%', H.map((h) => h.laba))}
          ${kartu('Rata-rata per hari jualan', 'calendar', '', rp(s.avgHari), s.avgHari, p.avgHari, false, s.hariAktif + ' hari jualan', H.filter((h) => h.cup).map((h) => h.penjualan))}
        </div>
        <div class="grid g-main">
          <div class="card"><div class="card-head"><div><h2>Tren pemasukan</h2><div class="sub">Garis putus-putus: periode sebelumnya (tampilan harian)</div></div><div id="tg"></div></div><div id="g-tren"></div><div class="legend mt-8" id="lg-tren"></div></div>
          <div class="card"><div class="card-head"><div><h3>Catatan periode ini</h3><div class="sub">Disusun otomatis dari data</div></div><span class="icon-box s">${ic('bulb', 'sm')}</span></div>${d.insight.map((x, i) => `<div class="insight" style="animation-delay:${i * 60}ms"><span class="icon-box s ${x.ikon === 'down' ? 'danger' : x.ikon === 'up' ? 'success' : ''}">${ic({ up: 'trend-up', down: 'trend-down', calendar: 'calendar', star: 'star', trend: 'sparkle', target: 'target' }[x.ikon] || 'info', 'sm')}</span><div class="small">${esc(x.teks)}</div></div>`).join('') || kosongHTML('Belum cukup data', 'bulb')}</div>
        </div>
        <div class="grid g-2">
          <div class="card"><div class="card-head"><div><h3>Laba-rugi kas</h3><div class="sub">Pemasukan − biaya operasional − belanja bahan</div></div></div>
            ${[['Total pemasukan', s.masuk, 'var(--c-success)', 'Penjualan ' + rpK(s.omset) + ' • acara ' + rpK(s.acara) + ' • tips ' + rpK(s.tips)], ['Biaya operasional', -s.ops, 'var(--c-danger)', fmtNum(s.masuk ? s.ops / s.masuk * 100 : 0, 1) + '% dari pemasukan'], ['Belanja bahan', -s.belanja, 'var(--c-warning)', fmtNum(s.masuk ? s.belanja / s.masuk * 100 : 0, 1) + '% dari pemasukan']].map((r) => `<div class="mt-12"><div class="row between small"><span class="strong">${r[0]}</span><b class="tnum ${r[1] < 0 ? 'bad' : 'ok'}">${r[1] < 0 ? '-' : ''}${rp(Math.abs(r[1]))}</b></div><div class="meter mt-4"><i data-w="${s.masuk ? Math.abs(r[1]) / s.masuk * 100 : 0}" style="background:${r[2]}"></i></div><div class="xs muted mt-4">${r[3]}</div></div>`).join('')}
            <div class="big-total mt-16"><div><b>Laba kas periode</b><div class="xs muted">Margin ${fmtNum(s.margin, 1)}%${s.alat ? ' · belanja alat ' + rp(s.alat) + ' masuk aset' : ''}</div></div><span class="v">${rp(s.laba)}</span></div>
          </div>
          <div class="card"><div class="card-head"><div><h3>Laba kas harian</h3><div class="sub">Kolom di bawah garis nol = rugi kas (biasanya hari gajian / belanja besar)</div></div></div><div id="g-laba"></div><div class="legend-row xs muted"><span><i style="background:var(--s1)"></i>Laba</span><span><i style="background:var(--c-danger)"></i>Rugi kas</span></div></div>
        </div>
        <div class="grid g-2">
          <div class="card"><div class="card-head"><div><h3>Menu terlaris</h3><div class="sub">Peringkat & perubahan dibanding periode sebelumnya</div></div><div id="mtab"></div></div><div id="menu-list"></div></div>
          <div class="stack">
            <div class="card"><div class="card-head"><h3>Porsi kategori</h3><span class="badge plain">omset</span></div><div class="donut-wrap"><div id="d-kat"></div>${legendaDonat(d.kategori.map((k, i) => ({ name: k.nama, value: k.omset, color: SERI[i] })), rpK)}</div></div>
            ${d.metode.length || d.jenis.length ? `<div class="card">${d.metode.length ? `<h3>Cara bayar</h3><div class="mt-12">${segbarHTML(d.metode.map((m, i) => ({ name: m.nama, value: m.total, color: SERI[i] })), rpK)}</div>` : ''}${d.jenis.length ? `<h3 class="${d.metode.length ? 'mt-20' : ''}">Jenis pesanan</h3><div class="mt-12">${segbarHTML(d.jenis.map((m, i) => ({ name: m.nama, value: m.cup, color: SERI[(i + 1) % 5] })), (v) => fmtNum(v) + ' cup')}</div>` : ''}</div>` : ''}
          </div>
        </div>
        <div class="grid g-3">
          <div class="card"><div class="card-head"><div><h3>Rata-rata penjualan per hari</h3><div class="sub">Hari jualan dalam periode</div></div></div><div id="g-dow"></div></div>
          <div class="card"><h3>Biaya per kategori</h3><div class="mt-12">${d.biayaKategori.length ? hbarHTML(d.biayaKategori.map((b) => ({ name: b.nama, value: b.total, color: 'var(--c-danger)' })), { fmt: rpK }) : kosongHTML('Tidak ada biaya', 'receipt')}</div></div>
          <div class="card"><h3>Pencapaian target cup</h3><div class="center mt-16"><div class="kpi-val" style="font-size:42px">${s.hariAktif ? Math.round(s.hariTarget / s.hariAktif * 100) : 0}%</div><div class="muted small">${s.hariTarget} dari ${s.hariAktif} hari jualan mencapai ${d.target} cup</div></div><div class="meter mt-16 success"><i data-w="${s.hariAktif ? s.hariTarget / s.hariAktif * 100 : 0}"></i></div><div class="row between mt-16 small"><span class="muted">Hari libur</span><b>${s.hariLibur}</b></div><div class="row between small mt-4"><span class="muted">Belanja bahan terbesar</span><b class="truncate" style="max-width:55%">${esc((d.belanjaBahan[0] || {}).nama || '—')}</b></div></div>
        </div>
        <div class="card"><div class="card-head"><div><h3>Data harian</h3><div class="sub">Angka yang sama dengan grafik di atas</div></div><button class="btn sm" data-act="pdf">${ic('eye', 'sm')}Pratinjau & unduh</button></div><div class="table-wrap" style="max-height:360px"><table class="tbl cards"><thead><tr><th>Tanggal</th><th class="r">Cup</th><th class="r">Penjualan</th><th class="r">Acara</th><th class="r">Biaya</th><th class="r">Belanja bahan</th><th class="r">Laba kas</th></tr></thead><tbody>${d.harian.slice().reverse().map((h) => `<tr class="${h.libur ? 'redup' : ''}"><td data-l="Tanggal" class="main-cell"><b>${tgl(h.t, 'EEE, d MMM yyyy')}</b>${h.libur ? ' <span class="badge plain">Libur</span>' : ''}</td><td data-l="Cup" class="r">${h.cup}</td><td data-l="Penjualan" class="r">${rp(h.penjualan)}</td><td data-l="Acara" class="r">${h.acara ? rp(h.acara) : '—'}</td><td data-l="Biaya" class="r bad">${rp(h.ops)}</td><td data-l="Belanja" class="r bad">${rp(h.belanja)}</td><td data-l="Laba" class="r"><b class="${h.laba < 0 ? 'bad' : 'ok'}">${rp(h.laba)}</b></td></tr>`).join('')}</tbody></table></div></div>
      </div>`;
      animasiBatang(isi);
      $('#tg', isi).innerHTML = segHTML([{ v: 'harian', l: 'Harian' }, { v: 'mingguan', l: 'Mingguan' }, { v: 'bulanan', l: 'Bulanan' }], tampil);
      pasangSeg($('#tg .seg', isi), (v) => { tampil = v; trenG(d); });
      trenG(d);
      grafikKolom($('#g-laba', isi), { labels: d.harian.map((h) => h.t), values: d.harian.map((h) => h.laba), nama: 'Laba kas', fmtX: (t) => tgl(t, 'd/M'), tipX: (t) => tgl(t, 'EEEE, d MMM'), height: 230, colorFn: (v) => v < 0 ? 'var(--c-danger)' : 'var(--s1)', fmtTip: rpTanda, tipExtra: (i) => `<div class="r"><span>Pemasukan</span><b>${rp(d.harian[i].masuk)}</b></div><div class="r"><span>Biaya + belanja</span><b>${rp(d.harian[i].ops + d.harian[i].belanja)}</b></div>` });
      grafikDonat($('#d-kat', isi), { items: d.kategori.map((k, i) => ({ name: k.nama, value: k.omset, color: SERI[i] })), center: { v: fmtNum(s.cup), l: 'cup' }, size: 160, fmt: rp });
      const urutHari = [1, 2, 3, 4, 5, 6, 0];
      grafikKolom($('#g-dow', isi), { labels: urutHari.map((i) => d.hariMinggu[i].hari.slice(0, 3)), values: urutHari.map((i) => d.hariMinggu[i].rata), nama: 'Rata-rata penjualan', height: 200, color: 'var(--s2)', tipX: (l, i) => d.hariMinggu[urutHari[i]].hari + ' (' + d.hariMinggu[urutHari[i]].n + ' hari)' });
      let urutMenu = 'qty';
      const mtab = $('#mtab', isi); mtab.innerHTML = segHTML([{ v: 'qty', l: 'Cup' }, { v: 'omset', l: 'Omset' }], 'qty');
      const daftarMenu = () => { const L = d.menu.slice().sort((a, b) => b[urutMenu] - a[urutMenu]).slice(0, 10); $('#menu-list', isi).innerHTML = hbarHTML(L.map((m, i) => { const g = m.prev ? Math.round((m.qty - m.prev) / m.prev * 100) : null; return { name: m.nama, value: m[urutMenu], foto: m.foto, color: i < 3 ? 'var(--s1)' : 'color-mix(in srgb, var(--s1) 55%, var(--c-card))', badge: g === null ? '' : `<span class="delta ${g >= 0 ? 'up' : 'down'}" style="font-size:10.5px">${g >= 0 ? '▲' : '▼'}${Math.abs(g)}%</span>` }; }), { fmt: urutMenu === 'qty' ? (v) => v + ' cup' : rpK }); animasiBatang($('#menu-list', isi)); };
      pasangSeg($('.seg', mtab), (v) => { urutMenu = v; daftarMenu(); }); daftarMenu();
      isi.onclick = (e) => { const a = e.target.closest('[data-act]'); if (!a) return; const kol = [{ k: 't', l: 'Tanggal', t: 'tgl' }, { k: 'cup', l: 'Cup', t: 'num' }, { k: 'penjualan', l: 'Penjualan', t: 'rp' }, { k: 'acara', l: 'Acara', t: 'rp' }, { k: 'ops', l: 'Biaya Operasional', t: 'rp' }, { k: 'belanja', l: 'Belanja Bahan', t: 'rp' }, { k: 'laba', l: 'Laba Kas', t: 'rp' }]; const ring = [['Total pemasukan', rp(s.masuk)], ['Biaya operasional', rp(s.ops)], ['Belanja bahan', rp(s.belanja)], ['Laba kas', rp(s.laba)], ['Margin', fmtNum(s.margin, 1) + '%'], ['Hari jualan / libur', s.hariAktif + ' / ' + s.hariLibur]]; const nm = 'Analitik-' + d.periode.dari + '_' + d.periode.sampai; unduhPDF(nm, 'Analitik harian ' + tgl(d.periode.dari) + ' – ' + tgl(d.periode.sampai), kol, d.harian, ring); };
    };
    const trenG = (d) => {
      const g = $('#g-tren', isi);
      if (tampil === 'harian') {
        grafikGaris(g, { labels: d.harian.map((h) => h.t), series: [{ name: 'Pemasukan', values: d.harian.map((h) => h.masuk) }].concat(d.harianPrev ? [{ name: 'Periode sebelumnya', values: d.harianPrev.map((h) => h.masuk), dash: true, color: 'var(--c-muted)', area: false }] : []), height: 260, fmtX: (t) => tgl(t, 'd/M'), tipX: (t) => tgl(t, 'EEEE, d MMM yyyy'), tipExtra: (i) => `<div class="r"><span>Cup</span><b>${d.harian[i].cup}</b></div>${d.harian[i].libur ? '<div class="r"><span>Libur</span><b>✓</b></div>' : ''}` });
        $('#lg-tren', isi).innerHTML = d.harianPrev ? `<span><i class="sw ln2" style="background:var(--s1)"></i>Periode ini</span><span><i class="sw ln2" style="background:var(--c-muted)"></i>Periode sebelumnya</span>` : '';
      } else {
        const L = tampil === 'mingguan' ? d.mingguan : d.bulanan;
        grafikKolom(g, { labels: L.map((x) => x.label), values: L.map((x) => x.masuk), nama: 'Pemasukan', height: 260, fmtX: (l) => tampil === 'mingguan' ? tgl(l, 'd/M') : BULAN[+l.slice(5) - 1].slice(0, 3), tipX: (l) => tampil === 'mingguan' ? 'Minggu mulai ' + tgl(l, 'd MMM') : BULAN[+l.slice(5) - 1] + ' ' + l.slice(0, 4), tipExtra: (i) => `<div class="r"><span>Cup</span><b>${fmtNum(L[i].cup)}</b></div><div class="r"><span>Laba kas</span><b>${rp(L[i].laba)}</b></div>` });
        $('#lg-tren', isi).innerHTML = '';
      }
    };
    const muat = () => {
      const pr = param();
      isi.innerHTML = Cache.get(Cache.key('analitik', pr)) ? '' : `<div class="stack"><div class="grid g-4 kpis">${'<div class="skel h-120"></div>'.repeat(4)}</div><div class="skel h-200"></div><div class="grid g-2"><div class="skel h-200"></div><div class="skel h-200"></div></div></div>`;
      pakai('analitik', pr, (d) => {
        const prevKey = Cache.get(Cache.key('analitik', { dari: d.prev.dari, sampai: d.prev.sampai }));
        if (prevKey) d.harianPrev = prevKey.d.harian;
        gambar(d);
        if (!prevKey && d.periode.hari <= 92) API.batch('analitik', { dari: d.prev.dari, sampai: d.prev.sampai }).then((r) => { if (r.success) { Cache.set(Cache.key('analitik', { dari: d.prev.dari, sampai: d.prev.sampai }), r.data); d.harianPrev = r.data.harian; if (tampil === 'harian' && $('#g-tren', isi)) trenG(d); } });
      }, { maxAge: 60000, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    };
    muat();
  }
};

/* ============================== REKAP KAS & LABA-RUGI ============================== */
Pages.rekap = {
  render(el, q) {
    let pr = Param.rekap(), tab = 'Semua', cari = '', hal = 1, label = 'bulan ini', tahun = q.tahun || hariIni().slice(0, 4), lr = null;
    el.innerHTML = `${kepala({ judul: 'Rekap kas & laba-rugi', desc: 'Laba-rugi per bulan dan buku kas per hari. Saldo = saldo kemarin + hasil bersih (penjualan, tips, acara − biaya) − belanja bahan' + '.', acts: `<div id="rg"></div><button class="btn" data-act="pdf">${ic('eye', 'sm')}Pratinjau & unduh</button>` })}
      <div class="card mb-16" id="lr"></div><div id="isi"></div>`;
    $('#rg', el).innerHTML = segHTML([{ v: 'bulan', l: BULAN[+hariIni().slice(5, 7) - 1] }, { v: '7', l: '7 hari' }, { v: '30', l: '30 hari' }, { v: 'lalu', l: 'Bulan lalu' }], 'bulan');
    pasangSeg($('#rg .seg', el), (v) => { const t = hariIni(); if (v === 'bulan') { pr = Param.rekap(); label = 'bulan ini'; } else if (v === 'lalu') { const akhir = addDays(awalBulan(t), -1); pr = { dari: awalBulan(akhir), sampai: akhir }; label = BULAN[+akhir.slice(5, 7) - 1]; } else { pr = { dari: addDays(t, -(+v - 1)), sampai: t }; label = v + ' hari'; } hal = 1; muat(); });
    const isi = $('#isi', el), lrEl = $('#lr', el);
    let data = null;
    /* ---- laba-rugi bulanan ---- */
    const gambarLR = () => {
      const th = +hariIni().slice(0, 4);
      lrEl.innerHTML = `<div class="card-head"><div><h2>Laba-rugi bulanan ${tahun}</h2><div class="sub">Pemasukan (penjualan + tips + acara) − biaya operasional − belanja bahan. Belanja alat masuk aset.</div></div><div class="row gap-8"><select class="input" id="lr-th" style="min-height:34px">${[th, th - 1, th - 2].map((y) => `<option ${String(y) === String(tahun) ? 'selected' : ''}>${y}</option>`).join('')}</select><button class="btn sm" data-act="lr-pdf">${ic('download', 'sm')}PDF</button><button class="btn sm" data-act="lr-xls">${ic('download', 'sm')}Excel</button></div></div>
        ${!lr ? '<div class="skel h-200"></div>' : `<div class="grid g-main-l"><div class="table-wrap"><table class="tbl compact lr"><thead><tr><th>Bulan</th><th class="r">Hari jualan</th><th class="r">Libur</th><th class="r">Pemasukan</th><th class="r">Biaya</th><th class="r">Belanja bahan</th><th class="r">Laba</th><th class="r">Alat (aset)</th></tr></thead><tbody>${lr.bulan.filter((m) => m.adaData || m.bulan <= hariIni().slice(0, 7)).map((m) => `<tr class="${m.adaData ? '' : 'redup'}"><td><b>${BULAN[+m.bulan.slice(5) - 1]}</b></td><td class="r">${m.hariJualan}</td><td class="r">${m.hariLibur}</td><td class="r tnum">${rp(m.masuk)}</td><td class="r tnum bad">${rp(m.ops)}</td><td class="r tnum bad">${rp(m.belanja)}</td><td class="r tnum"><b class="${m.laba < 0 ? 'bad' : 'ok'}">${rp(m.laba)}</b><div class="xs muted">${fmtNum(m.margin, 1)}%</div></td><td class="r tnum muted">${m.alat ? rp(m.alat) : '—'}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td class="strong">Total ${lr.tahun}</td><td class="r strong">${lr.total.hariJualan}</td><td class="r strong">${lr.total.hariLibur}</td><td class="r strong tnum">${rp(lr.total.masuk)}</td><td class="r strong tnum">${rp(lr.total.ops)}</td><td class="r strong tnum">${rp(lr.total.belanja)}</td><td class="r strong tnum">${rp(lr.total.laba)}</td><td class="r tnum">${rp(lr.total.alat)}</td></tr></tfoot></table></div>
          <div><div id="g-lr"></div><div class="legend-row xs muted"><span><i style="background:var(--s1)"></i>Laba</span><span><i style="background:var(--c-danger)"></i>Rugi</span></div></div></div>`}`;
      $('#lr-th', lrEl).onchange = (e) => { tahun = e.target.value; lr = null; gambarLR(); muatLR(); };
      if (lr) { const B = lr.bulan.filter((m) => m.bulan <= hariIni().slice(0, 7) || m.adaData); grafikKolom($('#g-lr', lrEl), { labels: B.map((m) => m.bulan), values: B.map((m) => m.laba), nama: 'Laba', height: 220, fmtX: (l) => BULAN[+l.slice(5) - 1].slice(0, 3), tipX: (l) => BULAN[+l.slice(5) - 1] + ' ' + l.slice(0, 4), colorFn: (v) => v < 0 ? 'var(--c-danger)' : 'var(--s1)', fmtTip: rp, tipExtra: (i) => `<div class="r"><span>Pemasukan</span><b>${rp(B[i].masuk)}</b></div><div class="r"><span>Hari jualan</span><b>${B[i].hariJualan}</b></div>` }); }
    };
    const muatLR = () => pakai('labarugi', { tahun }, (d) => { lr = d; gambarLR(); }, { maxAge: 30000 });
    const gambar = (d) => {
      data = d; const s = d.ringkas;
      const ur = (d.rows || []).slice().sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1)).slice(-31);
      const sp = { bersih: ur.map((r) => r.bersih), belanja: ur.map((r) => r.belanja), laba: ur.map((r) => r.bersih - r.belanja), saldo: ur.map((r) => r.saldoAkhir) };
      isi.innerHTML = `<div class="stack anim">
        <div class="grid g-4 kpis">
          ${kpiHTML({ label: 'Hasil bersih · ' + esc(label), ikon: 'cash', cls: 'accent', val: rp(s.bersih), foot: `Masuk ${rpK(s.masuk)} · biaya ${rpK(s.ops)}`, spark: sp.bersih })}
          ${kpiHTML({ label: 'Belanja bahan', ikon: 'bag', val: rp(s.belanja), foot: `${fmtNum(s.masuk ? s.belanja / s.masuk * 100 : 0, 1)}% dari pemasukan${s.alat ? ' · alat ' + rpK(s.alat) : ''}`, spark: sp.belanja, sparkWarna: 'var(--s3)' })}
          ${kpiHTML({ label: 'Laba kas', ikon: 'trend-up', val: rp(s.laba), foot: `Margin ${fmtNum(s.margin, 1)}% · ${s.hari} hari jualan`, spark: sp.laba })}
          ${kpiHTML({ label: 'Saldo kas sekarang', ikon: 'wallet', hero: true, val: rp(d.saldoSekarang), foot: 'Termasuk data hari ini', spark: sp.saldo })}
        </div>
        ${d.belumClosing && d.belumClosing.length ? `<div class="notice">${ic('alert')}<div class="grow"><b>${d.belumClosing.length} tanggal belum di-closing</b> — ${d.belumClosing.slice(0, 6).map((t) => `<a href="#/closing?t=${t}">${tgl(t, 'd MMM')}</a>`).join(', ')}</div></div>` : ''}
        <div class="card">
          <div class="card-head"><div><h2>Buku kas harian</h2><div class="sub">Klik Penjualan / Biaya untuk mengoreksi tanggal tersebut</div></div><div class="search" style="min-width:200px">${ic('search')}<input class="input" id="cari" placeholder="Cari tanggal / catatan…" value="${esc(cari)}"></div></div>
          <div class="chips scroll mb-12" id="tabs"></div><div id="tbl"></div>
        </div>
        <div class="grid g-3">
          <div class="card"><div class="card-head"><h3>Laba-rugi kas</h3></div><p class="xs muted">${esc(label)} · tanpa penyusutan alat</p>
            ${[['Total masuk', s.masuk, 'var(--c-success)', 'Penjualan, tips & pembayaran acara'], ['Biaya operasional', -s.ops, 'var(--c-danger)', 'Listrik, galon, gaji, konsumsi'], ['Belanja bahan', -s.belanja, 'var(--c-warning)', 'Rempah, madu, kemasan & gas']].map((r) => `<div class="inset mt-12"><div class="row between small"><span class="strong">${r[0]}</span><b class="${r[1] < 0 ? 'bad' : 'ok'}">${r[1] < 0 ? '-' : ''}${rp(Math.abs(r[1]))}</b></div><div class="meter s mt-8"><i data-w="${s.masuk ? Math.abs(r[1]) / s.masuk * 100 : 0}" style="background:${r[2]}"></i></div><div class="xs muted mt-4">${r[3]}</div></div>`).join('')}
            <div class="big-total mt-12"><div><b>Laba kas</b><div class="xs muted">Margin ${fmtNum(s.margin, 1)}%</div></div><span class="v">${rp(s.laba)}</span></div></div>
          <div class="card"><h3>Sumber pemasukan</h3><div class="donut-wrap mt-12"><div id="d-src"></div>${legendaDonat([{ name: 'Penjualan harian', value: s.omset }, { name: 'Pesanan acara', value: s.acara }, { name: 'Tips', value: s.tips }], rpK)}</div>
            ${Store.sup() ? `<div class="col mt-16 gap-8"><button class="btn block" data-act="hitung">${ic('refresh', 'sm')}Hitung ulang rantai saldo</button></div>` : ''}</div>
          <div class="card"><b>Cara mengoreksi tanggal yang sudah dikunci</b><ol class="small muted" style="margin:8px 0 0;padding-left:18px"><li>Klik <b>Penjualan</b> atau <b>Biaya</b> pada baris tanggalnya.</li><li>Tekan <b>Koreksi</b>, ubah data, tulis alasan saat diminta.</li><li>Tanggal tetap terkunci. Saldo tanggal itu dan sesudahnya dihitung ulang otomatis.</li></ol>
            <p class="xs muted mt-8">${d.alatKurangiSaldo ? 'Belanja alat mengurangi saldo kas tetapi tidak mengurangi laba.' : 'Belanja alat tidak mengurangi saldo kas maupun laba.'}</p></div>
        </div></div>`;
      animasiBatang(isi);
      grafikDonat($('#d-src', isi), { items: [{ name: 'Penjualan harian', value: s.omset }, { name: 'Pesanan acara', value: s.acara }, { name: 'Tips', value: s.tips }], center: { v: fmtNum(s.masuk ? s.omset / s.masuk * 100 : 0) + '%', l: 'penjualan' }, size: 150, fmt: rp });
      tabel();
      $('#cari', isi).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); hal = 1; tabel(); }, 200));
    };
    const tabel = () => {
      const d = data, f = { Semua: () => true, 'Sudah dikunci': (r) => r.status === 'Terkunci', 'Belum / dibuka': (r) => r.status === 'Terbuka' || r.status === 'Dibuka', 'Ada catatan': (r) => !!r.catatan };
      $('#tabs', isi).innerHTML = Object.keys(f).map((k) => `<button class="chip ${k === tab ? 'on' : ''}" data-tab="${k}">${k} <span class="n">(${d.rows.filter(f[k]).length})</span></button>`).join('');
      const rows = d.rows.filter(f[tab]).filter((r) => !cari || (r.tanggal + ' ' + tgl(r.tanggal, 'd MMMM yyyy EEEE') + ' ' + r.catatan + ' ' + r.oleh).toLowerCase().includes(cari));
      const per = 10, page = rows.slice((hal - 1) * per, hal * per);
      $('#tbl', isi).innerHTML = rows.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr><th>Tanggal</th><th class="r">Hasil bersih</th><th class="r">Belanja</th><th class="r">Saldo akhir</th><th></th></tr></thead><tbody>${page.map((r) => `<tr><td data-l="Tanggal" class="main-cell"><b>${tgl(r.tanggal, 'EEE, d MMM yyyy')}</b> ${badgeStatus(r.status)}${r.tanggal === hariIni() ? ' <span class="badge gold plain">Hari ini</span>' : ''}<div class="id">${r.cup} cup${r.oleh ? ' · dikunci ' + esc(r.oleh) : ''}</div>${r.catatan ? `<div class="xs muted" style="max-width:300px;white-space:normal">${esc(r.catatan).slice(0, 110)}</div>` : ''}</td><td data-l="Hasil bersih" class="r nowrap"><b class="${r.bersih < 0 ? 'bad' : 'ok'}">${rpTanda(r.bersih)}</b><div class="xs muted">masuk ${rpK(r.masuk)}${r.acara ? ' (acara ' + rpK(r.acara) + ')' : ''} · biaya ${rpK(r.ops)}</div></td><td data-l="Belanja" class="r nowrap ${r.belanja || r.alat ? 'bad' : 'muted'}">${r.belanja ? '−' + rp(r.belanja) : '—'}${r.alat ? `<div class="xs muted">alat ${rp(r.alat)}</div>` : ''}</td><td data-l="Saldo akhir" class="r nowrap"><b>${rp(r.saldoAkhir)}</b><div class="xs muted">awal ${rp(r.saldoAwal)}</div></td><td data-l="" class="r"><div class="row gap-4" style="justify-content:flex-end;flex-wrap:wrap"><a class="btn xs" href="#/penjualan?t=${r.tanggal}">Penjualan</a><a class="btn xs" href="#/biaya?t=${r.tanggal}">Biaya</a>${r.status === 'Terkunci' ? `<button class="btn xs ghost icon-only" data-buka="${r.tanggal}" title="Buka kunci" aria-label="Buka kunci">${ic('unlock', 'sm')}</button>` : r.status === 'Tanpa closing' ? '' : `<a class="btn xs dark" href="#/closing?t=${r.tanggal}">Closing</a>`}</div></td></tr>`).join('')}</tbody></table></div>${pagerHTML(rows.length, hal, per, 'hari')}` : kosongHTML('Tidak ada data pada rentang ini.', 'book');
    };
    const muat = () => { isi.innerHTML = Cache.get(Cache.key('rekap.list', pr)) ? '' : '<div class="stack"><div class="grid g-4 kpis">' + '<div class="skel h-120"></div>'.repeat(4) + '</div><div class="skel h-200"></div></div>'; pakai('rekap.list', pr, gambar, { maxAge: 30000, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } }); };
    el.onclick = async (e) => {
      const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; hal = 1; tabel(); return; }
      const pg = e.target.closest('[data-pg]'); if (pg) { hal = +pg.dataset.pg; tabel(); return; }
      const bk = e.target.closest('[data-buka]');
      if (bk) { const alasan = await mintaTeks({ title: 'Buka kunci ' + tgl(bk.dataset.buka, 'd MMMM yyyy'), label: 'Alasan (tercatat di riwayat)', placeholder: 'mis. ada penjualan yang terlewat', min: 5, ok: 'Buka kunci', area: true, catatan: 'Untuk koreksi biasa tidak perlu membuka kunci: buka Penjualan/Biaya tanggal itu lalu tekan Koreksi.' }); if (alasan && (await tulis('closing.buka', { tanggal: bk.dataset.buka, alasan }, { teks: 'Membuka kunci…' })).success) { muat(); App.muatHariIni(); } return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const LRK = [{ k: 'nama', l: 'Bulan' }, { k: 'hariJualan', l: 'Hari Jualan', t: 'num' }, { k: 'hariLibur', l: 'Hari Libur', t: 'num' }, { k: 'omset', l: 'Penjualan', t: 'rp' }, { k: 'tips', l: 'Tips', t: 'rp' }, { k: 'acara', l: 'Acara', t: 'rp' }, { k: 'masuk', l: 'Total Pemasukan', t: 'rp' }, { k: 'ops', l: 'Biaya Operasional', t: 'rp' }, { k: 'belanja', l: 'Belanja Bahan', t: 'rp' }, { k: 'laba', l: 'Laba', t: 'rp' }, { k: 'alat', l: 'Belanja Alat (Aset)', t: 'rp' }];
      if ((a.dataset.act === 'lr-pdf' || a.dataset.act === 'lr-xls') && lr) { const rows = lr.bulan.map((m) => Object.assign({ nama: BULAN[+m.bulan.slice(5) - 1] + ' ' + m.bulan.slice(0, 4) }, m)); const ring = [['Total pemasukan', rp(lr.total.masuk)], ['Total biaya operasional', rp(lr.total.ops)], ['Total belanja bahan', rp(lr.total.belanja)], ['Laba ' + lr.tahun, rp(lr.total.laba) + ' (margin ' + lr.total.margin + '%)']]; if (a.dataset.act === 'lr-xls') unduhExcel('Laba-Rugi-' + lr.tahun, 'Laba-Rugi Bulanan ' + lr.tahun, LRK, rows, ring); else unduhPDF('Laba-Rugi-' + lr.tahun, 'Laba-rugi bulanan ' + lr.tahun, LRK, rows, ring, { landscape: true }); return; }
      if (!data) return;
      const kol = [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'saldoAwal', l: 'Saldo Awal', t: 'rp' }, { k: 'masuk', l: 'Total Masuk', t: 'rp' }, { k: 'ops', l: 'Biaya', t: 'rp' }, { k: 'bersih', l: 'Hasil Bersih', t: 'rp' }, { k: 'belanja', l: 'Belanja Bahan', t: 'rp' }, { k: 'alat', l: 'Belanja Alat', t: 'rp' }, { k: 'saldoAkhir', l: 'Saldo Akhir', t: 'rp' }, { k: 'cup', l: 'Cup', t: 'num' }, { k: 'status', l: 'Status' }];
      const ring = [['Total pemasukan', rp(data.ringkas.masuk)], ['Biaya operasional', rp(data.ringkas.ops)], ['Belanja bahan', rp(data.ringkas.belanja)], ['Laba kas', rp(data.ringkas.laba) + ' (margin ' + data.ringkas.margin + '%)']];
      const nm = 'Rekap-Kas-' + pr.dari + '_' + pr.sampai, jd = 'Rekap kas harian ' + tgl(pr.dari) + ' – ' + tgl(pr.sampai);
      const rows = data.rows.slice().sort((a2, b) => a2.tanggal < b.tanggal ? -1 : 1);
      if (a.dataset.act === 'pdf') unduhPDF(nm, jd, kol, rows, ring, { landscape: true });
      if (a.dataset.act === 'hitung' && await konfirmasi({ title: 'Hitung ulang rantai saldo?', text: 'Semua baris rekap dihitung ulang dari data transaksi. Gunakan setelah impor data atau koreksi massal.', ok: 'Hitung ulang' })) { if ((await tulis('rekap.hitungUlang', {}, { teks: 'Menghitung ulang rekap kas…' })).success) { muat(); muatLR(); } }
    };
    gambarLR(); muatLR(); muat();
  }
};

/* ============================== LAPORAN & UNDUH ============================== */
const LAPORAN = {
  penjualan: { l: 'Penjualan harian', ikon: 'cup', a: 'penjualan.list', izin: ['penjualan', 'laporan'], kol: [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'cup', l: 'Cup', t: 'num' }, { k: 'omset', l: 'Penjualan Menu', t: 'rp' }, { k: 'tips', l: 'Tips', t: 'rp' }, { k: 'masuk', l: 'Total Masuk', t: 'rp' }, { k: 'metodeTeks', l: 'Pembayaran' }, { k: 'oleh', l: 'Dicatat' }, { k: 'kunci', l: 'Status' }], ubah: (d) => d.rows.map((r) => Object.assign({}, r, { metodeTeks: Object.keys(r.rincian || {}).filter((k) => r.rincian[k]).map((k) => k + ' ' + rpK(r.rincian[k])).join(', ') || r.metode, kunci: r.terkunci ? 'Dikunci' : 'Terbuka' })), cari: (r) => r.tanggal + ' ' + r.oleh + ' ' + r.catatan, sum: (rows) => [['Hari', fmtNum(rows.length)], ['Total cup', fmtNum(rows.reduce((a, r) => a + r.cup, 0))], ['Total masuk', rp(rows.reduce((a, r) => a + r.masuk, 0))]] },
  detail: { l: 'Detail menu terjual', ikon: 'list', a: 'penjualan.list', izin: ['penjualan', 'laporan'], ubah: (d) => [].concat(...d.rows.map((t) => t.items.map((i) => ({ tanggal: t.tanggal, nama: i.nama, kategori: i.kategori, jenis: i.jenis, qty: i.qty, harga: i.harga, subtotal: i.subtotal })))), kol: [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'nama', l: 'Menu' }, { k: 'kategori', l: 'Kategori' }, { k: 'jenis', l: 'Jenis' }, { k: 'qty', l: 'Cup', t: 'num' }, { k: 'harga', l: 'Harga', t: 'rp' }, { k: 'subtotal', l: 'Subtotal', t: 'rp' }], cari: (r) => r.nama + ' ' + r.kategori + ' ' + r.jenis, sum: (rows) => [['Total cup', fmtNum(rows.reduce((a, r) => a + r.qty, 0))], ['Total penjualan', rp(rows.reduce((a, r) => a + r.subtotal, 0))]] },
  biaya: { l: 'Biaya operasional', ikon: 'receipt', a: 'biaya.list', izin: ['biaya', 'laporan'], kol: [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'kategori', l: 'Kategori' }, { k: 'keterangan', l: 'Keterangan' }, { k: 'oleh', l: 'Dicatat' }, { k: 'nominal', l: 'Nominal', t: 'rp' }], cari: (r) => r.kategori + ' ' + r.keterangan + ' ' + r.oleh, sum: (rows) => [['Total biaya', rp(rows.reduce((a, r) => a + r.nominal, 0))]] },
  belanja: { l: 'Belanja bahan & alat', ikon: 'bag', a: 'belanja.list', izin: ['belanja', 'laporan'], ubah: (d) => [].concat(...d.rows.map((n) => n.items.map((i) => ({ tanggal: n.tanggal, nota: n.id, sumber: n.sumber, jenis: i.jenis, nama: i.nama, qty: i.qty, satuan: i.satuan, harga: i.harga, total: i.total })))), kol: [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'nota', l: 'No. Nota' }, { k: 'sumber', l: 'Tempat' }, { k: 'jenis', l: 'Jenis' }, { k: 'nama', l: 'Barang' }, { k: 'qty', l: 'Qty', t: 'num' }, { k: 'satuan', l: 'Satuan' }, { k: 'harga', l: 'Harga', t: 'rp' }, { k: 'total', l: 'Total', t: 'rp' }], cari: (r) => r.nota + ' ' + r.nama + ' ' + r.sumber + ' ' + r.jenis, sum: (rows) => [['Belanja bahan', rp(rows.filter((r) => r.jenis !== 'Alat').reduce((a, r) => a + r.total, 0))], ['Belanja alat', rp(rows.filter((r) => r.jenis === 'Alat').reduce((a, r) => a + r.total, 0))]] },
  acara: { l: 'Pesanan acara', ikon: 'gift', a: 'acara.list', izin: ['acara', 'laporan'], tanpaTanggal: true, ubah: (d) => d.rows, kol: [{ k: 'noInvoice', l: 'No. Invoice' }, { k: 'tanggalAcara', l: 'Tgl Acara', t: 'tgl' }, { k: 'customer', l: 'Customer' }, { k: 'namaAcara', l: 'Acara' }, { k: 'total', l: 'Total', t: 'rp' }, { k: 'dibayar', l: 'Dibayar', t: 'rp' }, { k: 'sisa', l: 'Sisa', t: 'rp' }, { k: 'status', l: 'Status' }], cari: (r) => r.noInvoice + ' ' + r.customer + ' ' + r.namaAcara + ' ' + r.lokasi, sum: (rows) => [['Nilai pesanan', rp(rows.reduce((a, r) => a + r.total, 0))], ['Sudah dibayar', rp(rows.reduce((a, r) => a + r.dibayar, 0))], ['Sisa tagihan', rp(rows.reduce((a, r) => a + r.sisa, 0))]] },
  bayar: { l: 'Pembayaran acara (kwitansi)', ikon: 'cash', a: 'acara.list', izin: ['acara', 'laporan'], tanpaTanggal: true, ubah: (d) => [].concat(...d.rows.map((a) => a.bayar.filter((b) => !b.batal).map((b) => Object.assign({ customer: a.customer, acara: a.namaAcara }, b)))).sort((x, y) => (x.tanggal < y.tanggal ? 1 : -1)), kol: [{ k: 'noKwitansi', l: 'No. Kwitansi' }, { k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'customer', l: 'Diterima dari' }, { k: 'acara', l: 'Acara' }, { k: 'jenis', l: 'Jenis' }, { k: 'metode', l: 'Metode' }, { k: 'nominal', l: 'Nominal', t: 'rp' }], cari: (r) => r.noKwitansi + ' ' + r.customer + ' ' + r.acara, sum: (rows) => [['Total diterima', rp(rows.reduce((a, r) => a + r.nominal, 0))]] },
  libur: { l: 'Hari libur', ikon: 'calendar', a: 'libur.list', izin: ['kalender', 'laporan'], kol: [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'keterangan', l: 'Keterangan' }, { k: 'oleh', l: 'Ditandai oleh' }], cari: (r) => r.tanggal + ' ' + r.keterangan + ' ' + r.oleh, sum: (rows) => [['Jumlah hari libur', String(rows.length)]] },
  rekap: { l: 'Rekap kas harian', ikon: 'book', a: 'rekap.list', izin: ['rekap'], kol: [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'saldoAwal', l: 'Saldo Awal', t: 'rp' }, { k: 'masuk', l: 'Masuk', t: 'rp' }, { k: 'ops', l: 'Biaya', t: 'rp' }, { k: 'bersih', l: 'Hasil Bersih', t: 'rp' }, { k: 'belanja', l: 'Belanja Bahan', t: 'rp' }, { k: 'alat', l: 'Alat', t: 'rp' }, { k: 'saldoAkhir', l: 'Saldo Akhir', t: 'rp' }, { k: 'status', l: 'Status' }], cari: (r) => r.tanggal + ' ' + r.status + ' ' + r.catatan, sum: (rows) => [['Hari', rows.length], ['Total masuk', rp(rows.reduce((a, r) => a + r.masuk, 0))]] },
  aset: { l: 'Aset inventaris', ikon: 'stall', a: 'aset.list', izin: ['aset', 'laporan'], tanpaTanggal: true, kol: [{ k: 'id', l: 'ID' }, { k: 'nama', l: 'Barang' }, { k: 'kategori', l: 'Kategori' }, { k: 'tanggal', l: 'Tgl Beli', t: 'tgl' }, { k: 'qty', l: 'Qty', t: 'num' }, { k: 'satuan', l: 'Satuan' }, { k: 'harga', l: 'Harga Beli', t: 'rp' }, { k: 'nilai', l: 'Nilai', t: 'rp' }, { k: 'kondisi', l: 'Kondisi' }, { k: 'lokasi', l: 'Lokasi' }], cari: (r) => r.nama + ' ' + r.kategori + ' ' + r.kondisi + ' ' + r.lokasi, sum: (rows) => [['Total nilai aset', rp(rows.reduce((a, r) => a + r.nilai, 0))]] }
};
Pages.laporan = {
  render(el) {
    let jenis = 'penjualan', pr = Param.bulan30(), cari = '', hal = 1, rows = [];
    const boleh = Object.keys(LAPORAN).filter((k) => LAPORAN[k].izin.some((p) => Store.punya(p)));
    el.innerHTML = `${kepala({ judul: 'Laporan & unduh', desc: 'Pilih jenis data dan rentang tanggal, periksa pratinjaunya, lalu unduh sebagai Excel atau PDF. Laba-rugi bulanan ada di halaman Rekap kas & laba-rugi.' })}
      <div class="stack anim">
        <div class="card"><div class="chips" id="jenis">${boleh.map((k) => `<button class="chip ${k === jenis ? 'on' : ''}" data-j="${k}">${ic(LAPORAN[k].ikon, 'sm')}${LAPORAN[k].l}</button>`).join('')}</div>
          <div class="row wrap mt-16 gap-8" id="filter"><div class="field"><label>Dari</label><input type="date" class="input" id="d1" value="${pr.dari}" max="${hariIni()}"></div><div class="field"><label>Sampai</label><input type="date" class="input" id="d2" value="${pr.sampai}" max="${hariIni()}"></div><div class="field"><label>&nbsp;</label><div class="chips"><button class="chip" data-r="7">7 hari</button><button class="chip" data-r="30">30 hari</button><button class="chip" data-r="bulan">Bulan ini</button><button class="chip" data-r="90">90 hari</button></div></div><div class="grow"></div><div class="field" style="min-width:240px"><label>Pencarian</label><div class="search">${ic('search')}<input class="input" id="cari" placeholder="Kata kunci…"></div></div></div></div>
        <div class="card"><div class="card-head"><div><h2 id="judul"></h2><div class="sub" id="sub"></div></div><button class="btn primary" data-act="pdf">${ic('eye', 'sm')}Pratinjau & unduh</button></div><div id="tbl"></div><div id="sum" class="mt-12"></div></div>
      </div>`;
    const L = () => LAPORAN[jenis];
    const tabel = () => {
      const f = rows.filter((r) => !cari || L().cari(r).toLowerCase().includes(cari));
      const per = 15, page = f.slice((hal - 1) * per, hal * per);
      $('#judul', el).textContent = L().l;
      $('#sub', el).textContent = L().tanpaTanggal ? fmtNum(f.length) + ' baris • semua data' : fmtNum(f.length) + ' baris • ' + tgl(pr.dari) + ' – ' + tgl(pr.sampai);
      $('#tbl', el).innerHTML = f.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr>${L().kol.map((k) => `<th class="${k.t === 'rp' || k.t === 'num' ? 'r' : ''}">${k.l}</th>`).join('')}</tr></thead><tbody class="fade-swap">${page.map((r) => `<tr>${L().kol.map((k, i) => { const v = r[k.k]; return `<td data-l="${k.l}" class="${k.t === 'rp' || k.t === 'num' ? 'r' : ''} ${i === 0 ? 'main-cell' : ''}">${k.t === 'rp' ? rp(v) : k.t === 'num' ? fmtDec(v) : k.t === 'tgl' ? tgl(v, 'd MMM yyyy') : /status|kondisi|kunci|jenis/.test(k.k) && v ? badgeStatus(v) : esc(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>${pagerHTML(f.length, hal, per, 'baris')}` : kosongHTML('Tidak ada data untuk filter ini.', 'file');
      const s = L().sum ? L().sum(f) : [];
      $('#sum', el).innerHTML = s.length ? `<div class="row wrap gap-8">${s.map((x) => `<span class="badge gold plain">${esc(x[0])}: <b>${esc(x[1])}</b></span>`).join('')}</div>` : '';
    };
    const muat = () => {
      $('#filter', el).style.display = L().tanpaTanggal ? 'none' : '';
      $('#tbl', el).innerHTML = '<div class="skel h-200"></div>';
      const data = L().tanpaTanggal ? {} : pr;
      pakai(L().a, data, (d) => { rows = L().ubah ? L().ubah(d) : d.rows; hal = 1; tabel(); }, { maxAge: 30000, onError: (m) => { $('#tbl', el).innerHTML = kosongHTML(m, 'alert'); } });
    };
    el.onclick = (e) => {
      const j = e.target.closest('[data-j]'); if (j) { jenis = j.dataset.j; $$('#jenis .chip', el).forEach((x) => x.classList.toggle('on', x === j)); muat(); return; }
      const r = e.target.closest('[data-r]'); if (r) { pr = r.dataset.r === 'bulan' ? Param.rekap() : { dari: addDays(hariIni(), -(+r.dataset.r - 1)), sampai: hariIni() }; $('#d1', el).value = pr.dari; $('#d2', el).value = pr.sampai; muat(); return; }
      const pg = e.target.closest('[data-pg]'); if (pg) { hal = +pg.dataset.pg; tabel(); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const f = rows.filter((x) => !cari || L().cari(x).toLowerCase().includes(cari));
      const nm = 'Laporan-' + jenis + (L().tanpaTanggal ? '-' + hariIni() : '-' + pr.dari + '_' + pr.sampai), jd = L().l + (L().tanpaTanggal ? ' per ' + tgl(hariIni()) : ' ' + tgl(pr.dari) + ' – ' + tgl(pr.sampai));
      if (a.dataset.act === 'pdf') unduhPDF(nm, jd, L().kol, f, L().sum ? L().sum(f) : [], { landscape: L().kol.length > 6 });
    };
    ['d1', 'd2'].forEach((id) => $('#' + id, el).addEventListener('change', () => { const a = $('#d1', el).value, b = $('#d2', el).value; if (a && b && a <= b) { pr = { dari: a, sampai: b }; muat(); } }));
    $('#cari', el).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); hal = 1; tabel(); }, 200));
    if (!boleh.includes(jenis)) jenis = boleh[0];
    muat();
  }
};
